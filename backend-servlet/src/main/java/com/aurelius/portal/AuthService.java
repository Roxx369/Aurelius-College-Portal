package com.aurelius.portal;

import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonParseException;
import com.google.gson.reflect.TypeToken;

final class AuthService implements UserOperations {
    private static final int SALT_LENGTH = 16;
    private static final int HASH_LENGTH = 32;
    private static final int PBKDF2_ITERATIONS = 210_000;
    private static final long ADMIN_RECOVERY_CODE_LIFETIME_MILLIS = 30 * 60 * 1000L;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final java.lang.reflect.Type USER_LIST_TYPE = new TypeToken<List<User>>() { }.getType();
    private static final byte[] DUMMY_SALT = new byte[SALT_LENGTH];
    private static final byte[] DUMMY_HASH;
    private static volatile AuthService instance;

    static {
        SECURE_RANDOM.nextBytes(DUMMY_SALT);
        try {
            DUMMY_HASH = hashPassword("not-a-real-account".toCharArray(), DUMMY_SALT);
        } catch (GeneralSecurityException exception) {
            throw new ExceptionInInitializerError(exception);
        }
    }

    private final Path storageFile;
    private final Map<String, User> users = new ConcurrentHashMap<>();
    private String adminSetupCode;
    private String adminRecoveryCode;
    private long adminRecoveryCodeExpiresAt;

    private AuthService(Path storageFile) throws IOException {
        this.storageFile = storageFile;
        loadUsers();
        if (administratorExists()) {
            adminRecoveryCode = generateOneTimeCode();
            adminRecoveryCodeExpiresAt = System.currentTimeMillis() + ADMIN_RECOVERY_CODE_LIFETIME_MILLIS;
        } else {
            adminSetupCode = generateOneTimeCode();
        }
    }

    static synchronized String initialize(Path storageFile) throws IOException {
        instance = new AuthService(storageFile);
        return instance.adminSetupCode;
    }

    static UserOperations getInstance() {
        AuthService service = instance;
        if (service == null) {
            throw new IllegalStateException("Authentication service has not been initialized.");
        }
        return service;
    }

    static String administratorRecoveryCode() {
        AuthService service = instance;
        return service == null ? null : service.adminRecoveryCode;
    }

    @Override
    public synchronized User register(String username, String name, String role, String department, char[] password) {
        return createUser(username, name, role, department, password, false);
    }

    @Override
    public synchronized boolean administratorExists() {
        return users.values().stream().anyMatch(user -> "admin".equals(user.getRole()));
    }

    @Override
    public synchronized User registerInitialAdministrator(
            String setupCode, String username, String name, String department, char[] password) {
        if (administratorExists()
                || adminSetupCode == null
                || setupCode == null
                || !MessageDigest.isEqual(
                        adminSetupCode.getBytes(StandardCharsets.UTF_8),
                        setupCode.getBytes(StandardCharsets.UTF_8))) {
            throw new IllegalArgumentException(
                    "Administrator setup is unavailable or the one-time setup code is incorrect.");
        }
        User administrator = createUser(username, name, "admin", department, password, true);
        adminSetupCode = null;
        return administrator;
    }

    @Override
    public synchronized User resetAdministratorPassword(String recoveryCode, String username, char[] password) {
        if (password == null || password.length < 8 || password.length > 128) {
            throw new IllegalArgumentException("Password must be between 8 and 128 characters.");
        }
        String normalizedEmail = normalizeEmail(username);
        User administrator = users.get(normalizedEmail);
        if (!isValidAdministratorRecovery(recoveryCode)
                || administrator == null
                || !"admin".equals(administrator.getRole())) {
            throw new IllegalArgumentException(
                    "Recovery verification failed. Check the email and current server-console code.");
        }

        byte[] salt = new byte[SALT_LENGTH];
        SECURE_RANDOM.nextBytes(salt);
        try {
            User updatedAdministrator = new User(
                    administrator.getUsername(),
                    administrator.getName(),
                    administrator.getRole(),
                    administrator.getDepartment(),
                    Base64.getEncoder().encodeToString(salt),
                    Base64.getEncoder().encodeToString(hashPassword(password, salt)));
            users.put(normalizedEmail, updatedAdministrator);
            try {
                saveUsers();
            } catch (IOException exception) {
                users.put(normalizedEmail, administrator);
                throw new IllegalStateException("Could not save the password reset. Please try again.", exception);
            }
            adminRecoveryCode = null;
            adminRecoveryCodeExpiresAt = 0;
            return updatedAdministrator;
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("Secure password hashing is unavailable.", exception);
        }
    }

    private boolean isValidAdministratorRecovery(String recoveryCode) {
        if (adminRecoveryCode == null
                || System.currentTimeMillis() > adminRecoveryCodeExpiresAt
                || recoveryCode == null
                || recoveryCode.length() > 64) {
            return false;
        }
        return MessageDigest.isEqual(
                adminRecoveryCode.getBytes(StandardCharsets.UTF_8),
                recoveryCode.getBytes(StandardCharsets.UTF_8));
    }

    private User createUser(
            String username, String name, String role, String department, char[] password, boolean administratorSetup) {
        String normalizedEmail = normalizeEmail(username);
        String normalizedName = name == null ? "" : name.trim();
        String normalizedRole = role == null ? "" : role.trim().toLowerCase(Locale.ROOT);
        if (!EMAIL_PATTERN.matcher(normalizedEmail).matches() || normalizedEmail.length() > 254) {
            throw new IllegalArgumentException("Enter a valid email address.");
        }
        if (normalizedName.length() < 2 || normalizedName.length() > 80) {
            throw new IllegalArgumentException("Name must be between 2 and 80 characters.");
        }
        if (!normalizedRole.equals("student")
                && !normalizedRole.equals("faculty")
                && !(administratorSetup && normalizedRole.equals("admin"))) {
            throw new IllegalArgumentException("Choose Student or Faculty as your account role.");
        }
        if (password == null || password.length < 8 || password.length > 128) {
            throw new IllegalArgumentException("Password must be between 8 and 128 characters.");
        }
        if (users.containsKey(normalizedEmail)) {
            throw new IllegalArgumentException("An account with that email already exists.");
        }
        String normalizedDepartment = department == null || department.isBlank()
                ? "Computer Science" : department.trim();
        if (normalizedDepartment.length() > 80) {
            throw new IllegalArgumentException("Department must be 80 characters or fewer.");
        }

        byte[] salt = new byte[SALT_LENGTH];
        SECURE_RANDOM.nextBytes(salt);
        try {
            User user = new User(
                    normalizedEmail,
                    normalizedName,
                    normalizedRole,
                    normalizedDepartment,
                    Base64.getEncoder().encodeToString(salt),
                    Base64.getEncoder().encodeToString(hashPassword(password, salt)));
            users.put(normalizedEmail, user);
            try {
                saveUsers();
            } catch (IOException exception) {
                users.remove(normalizedEmail);
                throw new IllegalStateException("Could not save the new account. Please try again.", exception);
            }
            return user;
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("Secure password hashing is unavailable.", exception);
        }
    }

    @Override
    public boolean validateCredentials(String username, char[] password) {
        String normalizedEmail = normalizeEmail(username);
        User user = users.get(normalizedEmail);
        byte[] salt = user == null ? DUMMY_SALT : decode(user.getSalt());
        byte[] expectedHash = user == null ? DUMMY_HASH : decode(user.getPasswordHash());
        try {
            byte[] actualHash = hashPassword(password == null ? new char[0] : password, salt);
            boolean passwordMatches = MessageDigest.isEqual(expectedHash, actualHash);
            return user != null && passwordMatches;
        } catch (GeneralSecurityException | IllegalArgumentException exception) {
            throw new IllegalStateException("Unable to verify account credentials.", exception);
        }
    }

    @Override
    public User findUser(String username) {
        return users.get(normalizeEmail(username));
    }

    private void loadUsers() throws IOException {
        boolean databaseHasUsers = Database.hasUsers();
        List<User> savedUsers;
        if (databaseHasUsers) {
            savedUsers = Database.loadUsers();
        } else if (Files.exists(storageFile)) {
            try (Reader reader = Files.newBufferedReader(storageFile, StandardCharsets.UTF_8)) {
                savedUsers = GSON.fromJson(reader, USER_LIST_TYPE);
            } catch (JsonParseException exception) {
                throw new IOException("Could not read the account store at " + storageFile, exception);
            }
        } else {
            return;
        }

        try {
            if (savedUsers == null) {
                return;
            }
            for (User user : savedUsers) {
                if (user == null) {
                    throw new IOException("The account store contains an invalid account record.");
                }
                user.setUsernameIfMissing();
                if (user.getUsername() == null || user.getName() == null || user.getRole() == null
                        || user.getSalt() == null || user.getPasswordHash() == null
                        || !EMAIL_PATTERN.matcher(user.getUsername()).matches()
                        || (!user.getRole().equals("student")
                                && !user.getRole().equals("faculty")
                                && !user.getRole().equals("admin"))
                        || (user.getRole().equals("admin") && administratorExists())) {
                    throw new IOException("The account store contains an invalid account record.");
                }
                decode(user.getSalt());
                decode(user.getPasswordHash());
                users.put(normalizeEmail(user.getUsername()), user);
            }
            if (!databaseHasUsers && !savedUsers.isEmpty()) {
                Database.saveUsers(savedUsers);
            }
        } catch (IllegalArgumentException exception) {
            throw new IOException("Could not read the account store at " + storageFile, exception);
        }
    }

    private void saveUsers() throws IOException {
        Database.saveUsers(new ArrayList<>(users.values()));
    }

    private static byte[] hashPassword(char[] password, byte[] salt) throws GeneralSecurityException {
        PBEKeySpec spec = new PBEKeySpec(password, salt, PBKDF2_ITERATIONS, HASH_LENGTH * 8);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } finally {
            spec.clearPassword();
        }
    }

    private static String generateOneTimeCode() {
        byte[] codeBytes = new byte[32];
        SECURE_RANDOM.nextBytes(codeBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(codeBytes);
    }

    private static byte[] decode(String encoded) {
        byte[] decoded = Base64.getDecoder().decode(encoded);
        if (decoded.length != SALT_LENGTH && decoded.length != HASH_LENGTH) {
            throw new IllegalArgumentException("Invalid password hash data.");
        }
        return decoded;
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

}
