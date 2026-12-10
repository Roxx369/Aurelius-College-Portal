package com.aurelius.portal;

import java.util.LinkedHashMap;
import java.util.Map;

public final class User {
    private String username;
    private String email;
    private String name;
    private String role;
    private String department;
    private String salt;
    private String passwordHash;

    private User() {
    }

    User(String username, String name, String role, String department, String salt, String passwordHash) {
        this.username = username;
        this.email = username;
        this.name = name;
        this.role = role;
        this.department = department;
        this.salt = salt;
        this.passwordHash = passwordHash;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getName() {
        return name;
    }

    public String getRole() {
        return role;
    }

    public String getDepartment() {
        return department;
    }

    String getSalt() {
        return salt;
    }

    String getPasswordHash() {
        return passwordHash;
    }

    void setUsernameIfMissing() {
        if (username == null || username.isBlank()) {
            username = email;
        }
        if (email == null || email.isBlank()) {
            email = username;
        }
    }

    Map<String, Object> toSessionProfile() {
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("username", username);
        profile.put("email", email);
        profile.put("name", name);
        profile.put("role", role);
        profile.put("department", department);
        return profile;
    }
}
