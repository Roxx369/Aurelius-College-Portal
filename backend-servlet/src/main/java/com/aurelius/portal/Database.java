package com.aurelius.portal;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.reflect.TypeToken;

final class Database {
    private static final Gson GSON = new GsonBuilder().create();
    private static final java.lang.reflect.Type MAP_TYPE = new TypeToken<Map<String, Object>>() { }.getType();
    private static String jdbcUrl;

    private Database() {
    }

    static synchronized void initialize(Path databaseFile) throws IOException {
        try {
            Class.forName("org.sqlite.JDBC");
            Path absolutePath = databaseFile.toAbsolutePath().normalize();
            Path parent = absolutePath.getParent();
            if (parent != null) {
                Files.createDirectories(parent);
            }
            jdbcUrl = "jdbc:sqlite:" + absolutePath;
            try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
                statement.execute("PRAGMA journal_mode=WAL");
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS portal_users (
                            username TEXT PRIMARY KEY COLLATE NOCASE,
                            email TEXT NOT NULL,
                            name TEXT NOT NULL,
                            role TEXT NOT NULL,
                            department TEXT NOT NULL,
                            salt TEXT NOT NULL,
                            password_hash TEXT NOT NULL
                        )
                        """);
                statement.execute("""
                        CREATE UNIQUE INDEX IF NOT EXISTS one_portal_administrator
                        ON portal_users(role) WHERE role = 'admin'
                        """);
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS portal_students (
                            student_id TEXT PRIMARY KEY,
                            name TEXT NOT NULL,
                            initials TEXT NOT NULL,
                            department TEXT NOT NULL,
                            year TEXT NOT NULL,
                            gpa TEXT NOT NULL,
                            attendance INTEGER NOT NULL,
                            status TEXT NOT NULL,
                            display_order INTEGER NOT NULL
                        )
                        """);
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS portal_announcements (
                            id INTEGER PRIMARY KEY,
                            title TEXT NOT NULL,
                            priority TEXT NOT NULL,
                            category TEXT NOT NULL,
                            date TEXT NOT NULL,
                            author TEXT NOT NULL,
                            content TEXT NOT NULL,
                            display_order INTEGER NOT NULL
                        )
                        """);
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS portal_state (
                            id INTEGER PRIMARY KEY CHECK (id = 1),
                            state_json TEXT NOT NULL
                        )
                        """);
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS portal_user_state (
                            username TEXT PRIMARY KEY COLLATE NOCASE
                                REFERENCES portal_users(username) ON DELETE CASCADE,
                            state_json TEXT NOT NULL
                        )
                        """);
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS portal_metadata (
                            key TEXT PRIMARY KEY,
                            value TEXT NOT NULL
                        )
                        """);
            }
        } catch (ClassNotFoundException | SQLException exception) {
            throw new IOException("Could not initialize the SQLite portal database.", exception);
        }
    }

    static synchronized boolean hasPortalData() throws IOException {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement(
                        "SELECT value FROM portal_metadata WHERE key = 'portal-data-initialized'");
                ResultSet result = statement.executeQuery()) {
            return result.next();
        } catch (SQLException exception) {
            throw databaseError("Could not inspect portal records.", exception);
        }
    }

    static synchronized void savePortalData(
            List<Map<String, Object>> students,
            List<Map<String, Object>> announcements,
            int nextAnnouncementId) throws IOException {
        try (Connection connection = openConnection()) {
            connection.setAutoCommit(false);
            try {
                try (Statement statement = connection.createStatement()) {
                    statement.executeUpdate("DELETE FROM portal_students");
                    statement.executeUpdate("DELETE FROM portal_announcements");
                }
                try (PreparedStatement statement = connection.prepareStatement("""
                        INSERT INTO portal_students
                            (student_id, name, initials, department, year, gpa, attendance, status, display_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """)) {
                    for (int index = 0; index < students.size(); index++) {
                        Map<String, Object> student = students.get(index);
                        statement.setString(1, value(student, "studentId"));
                        statement.setString(2, value(student, "name"));
                        statement.setString(3, value(student, "initials"));
                        statement.setString(4, value(student, "department"));
                        statement.setString(5, value(student, "year"));
                        statement.setString(6, value(student, "gpa"));
                        statement.setInt(7, integerValue(student.get("attendance")));
                        statement.setString(8, value(student, "status"));
                        statement.setInt(9, index);
                        statement.addBatch();
                    }
                    statement.executeBatch();
                }
                try (PreparedStatement statement = connection.prepareStatement("""
                        INSERT INTO portal_announcements
                            (id, title, priority, category, date, author, content, display_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """)) {
                    for (int index = 0; index < announcements.size(); index++) {
                        Map<String, Object> announcement = announcements.get(index);
                        statement.setInt(1, integerValue(announcement.get("id")));
                        statement.setString(2, value(announcement, "title"));
                        statement.setString(3, value(announcement, "priority"));
                        statement.setString(4, value(announcement, "category"));
                        statement.setString(5, value(announcement, "date"));
                        statement.setString(6, value(announcement, "author"));
                        statement.setString(7, value(announcement, "content"));
                        statement.setInt(8, index);
                        statement.addBatch();
                    }
                    statement.executeBatch();
                }
                try (PreparedStatement statement = connection.prepareStatement("""
                        INSERT INTO portal_metadata (key, value) VALUES ('portal-data-initialized', ?)
                        ON CONFLICT(key) DO UPDATE SET value = excluded.value
                        """)) {
                    statement.setString(1, Integer.toString(nextAnnouncementId));
                    statement.executeUpdate();
                }
                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                rollback(connection, exception);
                throw exception;
            }
        } catch (SQLException exception) {
            throw databaseError("Could not save portal records.", exception);
        }
    }

    static synchronized List<Map<String, Object>> loadStudents() throws IOException {
        List<Map<String, Object>> records = new ArrayList<>();
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement("""
                        SELECT student_id, name, initials, department, year, gpa, attendance, status
                        FROM portal_students ORDER BY display_order, student_id
                        """);
                ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                Map<String, Object> student = new LinkedHashMap<>();
                student.put("studentId", result.getString("student_id"));
                student.put("name", result.getString("name"));
                student.put("initials", result.getString("initials"));
                student.put("department", result.getString("department"));
                student.put("year", result.getString("year"));
                student.put("gpa", result.getString("gpa"));
                student.put("attendance", result.getInt("attendance"));
                student.put("status", result.getString("status"));
                records.add(student);
            }
            return records;
        } catch (SQLException exception) {
            throw databaseError("Could not load students from SQLite.", exception);
        }
    }

    static synchronized List<Map<String, Object>> loadAnnouncements() throws IOException {
        List<Map<String, Object>> records = new ArrayList<>();
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement("""
                        SELECT id, title, priority, category, date, author, content
                        FROM portal_announcements ORDER BY display_order, id
                        """);
                ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                Map<String, Object> announcement = new LinkedHashMap<>();
                announcement.put("id", result.getInt("id"));
                announcement.put("title", result.getString("title"));
                announcement.put("priority", result.getString("priority"));
                announcement.put("category", result.getString("category"));
                announcement.put("date", result.getString("date"));
                announcement.put("author", result.getString("author"));
                announcement.put("content", result.getString("content"));
                records.add(announcement);
            }
            return records;
        } catch (SQLException exception) {
            throw databaseError("Could not load announcements from SQLite.", exception);
        }
    }

    static synchronized int nextAnnouncementId() throws IOException {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement(
                        "SELECT value FROM portal_metadata WHERE key = 'portal-data-initialized'");
                ResultSet result = statement.executeQuery()) {
            if (!result.next()) {
                return 1;
            }
            try {
                return Math.max(1, Integer.parseInt(result.getString(1)));
            } catch (NumberFormatException exception) {
                throw new IOException("The SQLite portal metadata contains an invalid announcement ID.", exception);
            }
        } catch (SQLException exception) {
            throw databaseError("Could not read portal metadata.", exception);
        }
    }

    static synchronized Map<String, Object> loadPortalState() throws IOException {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement(
                        "SELECT state_json FROM portal_state WHERE id = 1");
                ResultSet result = statement.executeQuery()) {
            return result.next() ? GSON.fromJson(result.getString(1), MAP_TYPE) : null;
        } catch (SQLException | RuntimeException exception) {
            throw databaseError("Could not load portal state from SQLite.", exception);
        }
    }

    static synchronized void savePortalState(Map<String, Object> state) throws IOException {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement("""
                        INSERT INTO portal_state (id, state_json) VALUES (1, ?)
                        ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json
                        """)) {
            statement.setString(1, GSON.toJson(state));
            statement.executeUpdate();
        } catch (SQLException | RuntimeException exception) {
            throw databaseError("Could not save portal state to SQLite.", exception);
        }
    }

    static synchronized Map<String, Object> loadUserState(String username) throws IOException {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement(
                        "SELECT state_json FROM portal_user_state WHERE username = ?")) {
            statement.setString(1, username);
            try (ResultSet result = statement.executeQuery()) {
                return result.next() ? GSON.fromJson(result.getString(1), MAP_TYPE) : null;
            }
        } catch (SQLException | RuntimeException exception) {
            throw databaseError("Could not load user portal state from SQLite.", exception);
        }
    }

    static synchronized void saveUserState(String username, Map<String, Object> state) throws IOException {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement("""
                        INSERT INTO portal_user_state (username, state_json) VALUES (?, ?)
                        ON CONFLICT(username) DO UPDATE SET state_json = excluded.state_json
                        """)) {
            statement.setString(1, username);
            statement.setString(2, GSON.toJson(state));
            statement.executeUpdate();
        } catch (SQLException | RuntimeException exception) {
            throw databaseError("Could not save user portal state to SQLite.", exception);
        }
    }

    static synchronized boolean hasUsers() throws IOException {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement("SELECT 1 FROM portal_users LIMIT 1");
                ResultSet result = statement.executeQuery()) {
            return result.next();
        } catch (SQLException exception) {
            throw databaseError("Could not inspect portal accounts.", exception);
        }
    }

    static synchronized List<User> loadUsers() throws IOException {
        List<User> users = new ArrayList<>();
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement("""
                        SELECT username, name, role, department, salt, password_hash
                        FROM portal_users ORDER BY username
                        """);
                ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                users.add(new User(
                        result.getString("username"),
                        result.getString("name"),
                        result.getString("role"),
                        result.getString("department"),
                        result.getString("salt"),
                        result.getString("password_hash")));
            }
            return users;
        } catch (SQLException exception) {
            throw databaseError("Could not load portal accounts from SQLite.", exception);
        }
    }

    static synchronized void saveUsers(List<User> users) throws IOException {
        try (Connection connection = openConnection()) {
            connection.setAutoCommit(false);
            try {
                try (Statement statement = connection.createStatement()) {
                    statement.executeUpdate("DELETE FROM portal_users");
                }
                try (PreparedStatement statement = connection.prepareStatement("""
                        INSERT INTO portal_users (username, email, name, role, department, salt, password_hash)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """)) {
                    for (User user : users) {
                        statement.setString(1, user.getUsername());
                        statement.setString(2, user.getEmail());
                        statement.setString(3, user.getName());
                        statement.setString(4, user.getRole());
                        statement.setString(5, user.getDepartment());
                        statement.setString(6, user.getSalt());
                        statement.setString(7, user.getPasswordHash());
                        statement.addBatch();
                    }
                    statement.executeBatch();
                }
                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                rollback(connection, exception);
                throw exception;
            }
        } catch (SQLException exception) {
            throw databaseError("Could not save portal accounts to SQLite.", exception);
        }
    }

    private static Connection openConnection() throws SQLException {
        if (jdbcUrl == null) {
            throw new SQLException("The SQLite database has not been initialized.");
        }
        Connection connection = DriverManager.getConnection(jdbcUrl);
        try (Statement statement = connection.createStatement()) {
            statement.execute("PRAGMA busy_timeout=5000");
            statement.execute("PRAGMA foreign_keys=ON");
        }
        return connection;
    }

    private static void rollback(Connection connection, Exception original) {
        try {
            connection.rollback();
        } catch (SQLException rollbackException) {
            original.addSuppressed(rollbackException);
        }
    }

    private static String value(Map<String, Object> record, String key) {
        Object value = record.get(key);
        return value == null ? "" : value.toString();
    }

    private static int integerValue(Object value) {
        if (value instanceof Number number) {
            return number.intValue();
        }
        return value == null ? 0 : Integer.parseInt(value.toString());
    }

    private static IOException databaseError(String message, Exception cause) {
        return new IOException(message, cause);
    }
}
