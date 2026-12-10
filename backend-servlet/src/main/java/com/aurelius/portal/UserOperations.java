package com.aurelius.portal;

public interface UserOperations {
    User register(String username, String name, String role, String department, char[] password);

    boolean validateCredentials(String username, char[] password);

    User findUser(String username);

    boolean administratorExists();

    User registerInitialAdministrator(
            String setupCode, String username, String name, String department, char[] password);

    User resetAdministratorPassword(String recoveryCode, String username, char[] password);
}
