package com.aurelius.portal;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

import com.google.gson.Gson;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public final class AuthServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Gson GSON = new Gson();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String action = request.getPathInfo();
        if ("/session".equals(action)) {
            sessionProfile(request, response);
            return;
        }
        if ("/logout".equals(action)) {
            response.setHeader("Allow", "POST");
            response.sendError(HttpServletResponse.SC_METHOD_NOT_ALLOWED, "Logout requires a POST request.");
            return;
        }
        if (!"/login".equals(action) && !"/register".equals(action)
                && !"/setup-admin".equals(action) && !"/recover-admin".equals(action)) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        if ("/setup-admin".equals(action)) {
            if (AuthService.getInstance().administratorExists()) {
                response.sendError(HttpServletResponse.SC_NOT_FOUND);
                return;
            }
            showAdministratorSetup(request, response);
            return;
        }
        if (isAuthenticated(request)) {
            response.sendRedirect(request.getContextPath() + "/");
            return;
        }

        HttpSession session = request.getSession(true);
        request.setAttribute("csrfToken", csrfToken(session));
        if ("/recover-admin".equals(action)) {
            request.getRequestDispatcher("/WEB-INF/jsp/admin-recovery.jsp").forward(request, response);
            return;
        }
        request.setAttribute("adminSetupAvailable", !AuthService.getInstance().administratorExists());
        if ("/register".equals(action)) {
            request.getRequestDispatcher("/WEB-INF/jsp/register.jsp").forward(request, response);
            return;
        }
        if ("1".equals(request.getParameter("registered"))) {
            request.setAttribute("notice", "Account created. Sign in with your new credentials.");
        } else if ("1".equals(request.getParameter("loggedOut"))) {
            request.setAttribute("notice", "You have been signed out.");
        } else if ("1".equals(request.getParameter("passwordReset"))) {
            request.setAttribute("notice", "Administrator password reset. Sign in with your new password.");
        }
        request.getRequestDispatcher("/WEB-INF/jsp/login.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding(StandardCharsets.UTF_8.name());
        String action = request.getPathInfo();
        if ("/login".equals(action)) {
            login(request, response);
        } else if ("/register".equals(action)) {
            register(request, response);
        } else if ("/setup-admin".equals(action)) {
            setupAdministrator(request, response);
        } else if ("/recover-admin".equals(action)) {
            recoverAdministrator(request, response);
        } else if ("/logout".equals(action)) {
            logout(request, response);
        } else {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
        }
    }

    static String csrfToken(HttpSession session) {
        Object existing = session.getAttribute("csrfToken");
        if (existing instanceof String token) {
            return token;
        }
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        session.setAttribute("csrfToken", token);
        return token;
    }

    static boolean isAuthenticated(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && session.getAttribute("userEmail") instanceof String;
    }

    static boolean isAdministrator(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && "admin".equals(session.getAttribute("userRole"));
    }

    static boolean canViewStudentRecords(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return false;
        }
        Object role = session.getAttribute("userRole");
        return "admin".equals(role) || "faculty".equals(role);
    }

    static boolean hasValidCsrfToken(HttpSession session, String provided) {
        if (session == null || provided == null) {
            return false;
        }
        Object expected = session.getAttribute("csrfToken");
        if (!(expected instanceof String token)) {
            return false;
        }
        return MessageDigest.isEqual(
                token.getBytes(StandardCharsets.UTF_8),
                provided.getBytes(StandardCharsets.UTF_8));
    }

    private void login(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!validCsrf(request)) {
            showLoginError(request, response, "Your session expired. Refresh the page and try again.");
            return;
        }
        String email = request.getParameter("email");
        char[] password = request.getParameter("password") == null
                ? new char[0] : request.getParameter("password").toCharArray();
        try {
            if (!AuthService.getInstance().validateCredentials(email, password)) {
                showLoginError(request, response, "Email or password is incorrect.");
                return;
            }
            User user = AuthService.getInstance().findUser(email);
            if (user == null) {
                showLoginError(request, response, "Email or password is incorrect.");
                return;
            }
            establishAuthenticatedSession(request, user);
            response.sendRedirect(request.getContextPath() + "/");
        } catch (IllegalStateException exception) {
            getServletContext().log("Authentication service error during login.", exception);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Unable to process login right now.");
        } finally {
            java.util.Arrays.fill(password, '\0');
        }
    }

    private void setupAdministrator(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!validCsrf(request)) {
            showAdministratorSetupError(
                    request, response, "Your session expired. Refresh the page and try again.",
                    HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        String passwordValue = request.getParameter("password");
        String confirmValue = request.getParameter("confirmPassword");
        char[] password = passwordValue == null ? new char[0] : passwordValue.toCharArray();
        try {
            if (passwordValue == null || !passwordValue.equals(confirmValue)) {
                showAdministratorSetupError(
                        request, response, "Passwords do not match.", HttpServletResponse.SC_BAD_REQUEST);
                return;
            }
            User administrator = AuthService.getInstance().registerInitialAdministrator(
                    request.getParameter("setupCode"),
                    request.getParameter("email"),
                    request.getParameter("name"),
                    "Administration",
                    password);
            establishAuthenticatedSession(request, administrator);
            response.sendRedirect(request.getContextPath() + "/");
        } catch (IllegalArgumentException exception) {
            showAdministratorSetupError(
                    request, response, exception.getMessage(), HttpServletResponse.SC_BAD_REQUEST);
        } catch (IllegalStateException exception) {
            getServletContext().log("Unable to create the administrator account.", exception);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Unable to save the administrator account right now.");
        } finally {
            java.util.Arrays.fill(password, '\0');
        }
    }

    private void recoverAdministrator(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!validCsrf(request)) {
            showAdministratorRecoveryError(
                    request, response, "Your session expired. Refresh the page and try again.",
                    HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        String passwordValue = request.getParameter("password");
        String confirmValue = request.getParameter("confirmPassword");
        char[] password = passwordValue == null ? new char[0] : passwordValue.toCharArray();
        try {
            if (passwordValue == null || !passwordValue.equals(confirmValue)) {
                showAdministratorRecoveryError(
                        request, response, "Passwords do not match.", HttpServletResponse.SC_BAD_REQUEST);
                return;
            }
            AuthService.getInstance().resetAdministratorPassword(
                    request.getParameter("recoveryCode"),
                    request.getParameter("email"),
                    password);
            response.sendRedirect(request.getContextPath() + "/auth/login?passwordReset=1");
        } catch (IllegalArgumentException exception) {
            showAdministratorRecoveryError(
                    request, response, exception.getMessage(), HttpServletResponse.SC_BAD_REQUEST);
        } catch (IllegalStateException exception) {
            getServletContext().log("Unable to reset the administrator password.", exception);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Unable to save the password reset right now.");
        } finally {
            java.util.Arrays.fill(password, '\0');
        }
    }

    private void establishAuthenticatedSession(HttpServletRequest request, User user) {
        request.changeSessionId();
        HttpSession session = request.getSession(false);
        session.setAttribute("userEmail", user.getEmail());
        session.setAttribute("userName", user.getName());
        session.setAttribute("userRole", user.getRole());
        session.setAttribute("userDepartment", user.getDepartment());
        session.setAttribute("username", user.getUsername());
        csrfToken(session);
    }

    private void showAdministratorSetup(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setAttribute("csrfToken", csrfToken(request.getSession(true)));
        request.getRequestDispatcher("/WEB-INF/jsp/admin-setup.jsp").forward(request, response);
    }

    private void showAdministratorSetupError(
            HttpServletRequest request, HttpServletResponse response, String message, int status)
            throws ServletException, IOException {
        request.setAttribute("error", message);
        request.setAttribute("csrfToken", csrfToken(request.getSession(true)));
        response.setStatus(status);
        request.getRequestDispatcher("/WEB-INF/jsp/admin-setup.jsp").forward(request, response);
    }

    private void showAdministratorRecoveryError(
            HttpServletRequest request, HttpServletResponse response, String message, int status)
            throws ServletException, IOException {
        request.setAttribute("error", message);
        request.setAttribute("csrfToken", csrfToken(request.getSession(true)));
        response.setStatus(status);
        request.getRequestDispatcher("/WEB-INF/jsp/admin-recovery.jsp").forward(request, response);
    }

    private void register(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!validCsrf(request)) {
            showRegisterError(request, response, "Your session expired. Refresh the page and try again.");
            return;
        }
        String passwordValue = request.getParameter("password");
        String confirmValue = request.getParameter("confirmPassword");
        char[] password = passwordValue == null ? new char[0] : passwordValue.toCharArray();
        try {
            if (passwordValue == null || !passwordValue.equals(confirmValue)) {
                showRegisterError(request, response, "Passwords do not match.");
                return;
            }
            AuthService.getInstance().register(
                    request.getParameter("email"),
                    request.getParameter("name"),
                    request.getParameter("role"),
                    request.getParameter("department"),
                    password);
            response.sendRedirect(request.getContextPath() + "/auth/login?registered=1");
        } catch (IllegalArgumentException exception) {
            showRegisterError(request, response, exception.getMessage());
        } catch (IllegalStateException exception) {
            getServletContext().log("Unable to create account.", exception);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Unable to save your account right now.");
        } finally {
            java.util.Arrays.fill(password, '\0');
        }
    }

    private void sessionProfile(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        if (session == null || !(session.getAttribute("userEmail") instanceof String)) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write(GSON.toJson(java.util.Map.of(
                    "success", false, "message", "Authentication is required.")));
            return;
        }
        User user = AuthService.getInstance().findUser((String) session.getAttribute("userEmail"));
        if (user == null) {
            session.invalidate();
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write(GSON.toJson(java.util.Map.of(
                    "success", false, "message", "The account is no longer available.")));
            return;
        }
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(GSON.toJson(java.util.Map.of(
                "success", true,
                "user", user.toSessionProfile(),
                "csrfToken", csrfToken(session))));
    }

    private void logout(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!validCsrf(request)) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Invalid session token.");
            return;
        }
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        response.sendRedirect(request.getContextPath() + "/auth/login?loggedOut=1");
    }

    private boolean validCsrf(HttpServletRequest request) {
        return hasValidCsrfToken(request.getSession(false), request.getParameter("csrfToken"));
    }

    private void showLoginError(HttpServletRequest request, HttpServletResponse response, String message)
            throws ServletException, IOException {
        request.setAttribute("error", message);
        request.setAttribute("csrfToken", csrfToken(request.getSession(true)));
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        request.getRequestDispatcher("/WEB-INF/jsp/login.jsp").forward(request, response);
    }

    private void showRegisterError(HttpServletRequest request, HttpServletResponse response, String message)
            throws ServletException, IOException {
        request.setAttribute("error", message);
        request.setAttribute("csrfToken", csrfToken(request.getSession(true)));
        response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
        request.getRequestDispatcher("/WEB-INF/jsp/register.jsp").forward(request, response);
    }
}
