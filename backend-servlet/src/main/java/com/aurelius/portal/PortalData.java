package com.aurelius.portal;

import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonParseException;

final class PortalData {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final AtomicInteger ANNOUNCEMENT_IDS = new AtomicInteger(5);
    private static final List<Map<String, Object>> STUDENTS = new ArrayList<>(List.of(
            student("STU001", "Arjun Patel", "Computer Science", "3rd Year", "3.87", 94, "active"),
            student("STU002", "Maria Santos", "Engineering", "2nd Year", "3.62", 88, "active"),
            student("STU003", "James Oduya", "Business", "4th Year", "3.41", 79, "active"),
            student("STU004", "Yuki Tanaka", "Sciences", "1st Year", "3.95", 97, "active"),
            student("STU005", "Fatima Al-Hassan", "Medicine", "3rd Year", "3.78", 92, "active"),
            student("STU006", "Lucas Bernardi", "Humanities", "2nd Year", "3.15", 71, "warning"),
            student("STU007", "Priya Krishnan", "Computer Science", "4th Year", "3.92", 96, "active"),
            student("STU008", "Omar Abdullah", "Engineering", "1st Year", "2.87", 65, "at-risk")
    ));
    private static final List<Map<String, Object>> COURSES = List.of(
            map("code", "CS401", "title", "Advanced Algorithms", "credits", "3 cr", "instructor", "Dr. Sarah Chen", "enrolled", 42, "schedule", "Mon/Wed 9:00–10:30", "department", "Computer Science", "badgeClass", "badge-dept-cs"),
            map("code", "ENG301", "title", "Structural Engineering", "credits", "4 cr", "instructor", "Prof. James Okafor", "enrolled", 38, "schedule", "Tue/Thu 11:00–12:30", "department", "Engineering", "badgeClass", "badge-dept-eng"),
            map("code", "BUS201", "title", "Corporate Finance", "credits", "3 cr", "instructor", "Dr. Priya Sharma", "enrolled", 65, "schedule", "Mon/Wed/Fri 2:00–3:00", "department", "Business", "badgeClass", "badge-dept-bus"),
            map("code", "PHY201", "title", "Quantum Mechanics", "credits", "4 cr", "instructor", "Prof. David Kim", "enrolled", 29, "schedule", "Tue/Thu 9:00–10:30", "department", "Sciences", "badgeClass", "badge-dept-sci"),
            map("code", "HUM101", "title", "World Literature", "credits", "3 cr", "instructor", "Dr. Elena Vasquez", "enrolled", 55, "schedule", "Mon/Wed 3:00–4:30", "department", "Humanities", "badgeClass", "badge-dept-hum"),
            map("code", "MED401", "title", "Clinical Pharmacology", "credits", "4 cr", "instructor", "Prof. Robert Walsh", "enrolled", 31, "schedule", "Wed/Fri 8:00–9:30", "department", "Medicine", "badgeClass", "badge-dept-med")
    );
    private static final List<Map<String, Object>> ANNOUNCEMENTS = new ArrayList<>(List.of(
            announcement(1, "Mid-Semester Examination Schedule Published", "high", "Examinations", "Aug 12, 2026", "Academic Office", "The examination committee has finalized the mid-semester schedule. All students are advised to check their timetables on the student portal and prepare accordingly."),
            announcement(2, "Library Hours Extended During Finals Week", "medium", "Facilities", "Aug 11, 2026", "Library Services", "The central library will remain open 24 hours during finals week (Aug 18–22). Additional study rooms will be available for group sessions via the library portal."),
            announcement(3, "Annual Research Symposium — Call for Papers", "medium", "Events", "Aug 10, 2026", "Research Office", "The 14th Annual Research Symposium will be held September 15, 2026. Faculty and graduate students are invited to submit abstracts by August 25."),
            announcement(4, "Scholarship Applications Open for Spring 2027", "high", "Financial", "Aug 8, 2026", "Financial Aid", "Merit-based and need-based scholarships for Spring 2027 are now accepting applications. Apply through the financial aid portal before September 1, 2026.")
    ));

    private PortalData() {
    }

    static synchronized void initialize(Path path) throws IOException {
        if (Database.hasPortalData()) {
            STUDENTS.clear();
            STUDENTS.addAll(Database.loadStudents());
            ANNOUNCEMENTS.clear();
            ANNOUNCEMENTS.addAll(Database.loadAnnouncements());
            ANNOUNCEMENT_IDS.set(Database.nextAnnouncementId());
            return;
        }

        Path legacyFile = path.toAbsolutePath().normalize();
        if (Files.exists(legacyFile)) {
            try (Reader reader = Files.newBufferedReader(legacyFile, StandardCharsets.UTF_8)) {
                StoredData saved = GSON.fromJson(reader, StoredData.class);
                if (saved == null || saved.students == null || saved.announcements == null) {
                    throw new IOException("The legacy portal data file must contain student and announcement arrays.");
                }
                validateRecords(saved.students, "studentId", "student");
                validateRecords(saved.announcements, "id", "announcement");
                STUDENTS.clear();
                STUDENTS.addAll(saved.students.stream()
                        .map(LinkedHashMap::new).map(row -> (Map<String, Object>) row).toList());
                ANNOUNCEMENTS.clear();
                ANNOUNCEMENTS.addAll(saved.announcements.stream()
                        .map(LinkedHashMap::new).map(row -> (Map<String, Object>) row).toList());
                int minimumNextId = ANNOUNCEMENTS.stream()
                        .mapToInt(row -> numberOr(row.get("id"), 0))
                        .max()
                        .orElse(0) + 1;
                ANNOUNCEMENT_IDS.set(Math.max(minimumNextId, saved.nextAnnouncementId));
            } catch (JsonParseException | IllegalArgumentException exception) {
                throw new IOException("Could not read legacy portal data from " + legacyFile, exception);
            }
        }
        persist();
    }

    private static void validateRecords(List<Map<String, Object>> records, String idField, String recordName)
            throws IOException {
        for (Map<String, Object> record : records) {
            if (record == null || record.get(idField) == null) {
                throw new IOException("The portal data file contains an invalid " + recordName + " record.");
            }
            String id = record.get(idField).toString().trim();
            if (id.isEmpty()) {
                throw new IOException("The portal data file contains an empty " + recordName + " identifier.");
            }
        }
    }

    private static void persist() throws IOException {
        Database.savePortalData(copyRecords(STUDENTS), copyRecords(ANNOUNCEMENTS), ANNOUNCEMENT_IDS.get());
    }

    private static List<Map<String, Object>> copyRecords(List<Map<String, Object>> records) {
        return records.stream()
                .map(LinkedHashMap::new)
                .map(record -> (Map<String, Object>) record)
                .toList();
    }

    private static void persistOrThrow() {
        try {
            persist();
        } catch (IOException exception) {
            throw new DataStoreException("Could not persist portal data. The change was not saved.", exception);
        }
    }

    static final class DataStoreException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        DataStoreException(String message, IOException cause) {
            super(message, cause);
        }
    }

    private static final class StoredData {
        private List<Map<String, Object>> students;
        private List<Map<String, Object>> announcements;
        private int nextAnnouncementId;
    }

    static synchronized Map<String, Object> portalState(String username) throws IOException {
        Map<String, Object> response = new LinkedHashMap<>();
        Map<String, Object> state = Database.loadPortalState();
        response.put("initialized", state != null);
        if (state != null) {
            response.put("state", state);
        }
        if (username != null && !username.isBlank()) {
            Map<String, Object> userState = Database.loadUserState(username);
            if (userState != null) {
                response.put("userState", userState);
            }
        }
        return response;
    }

    static synchronized void savePortalState(Map<String, Object> state) throws IOException {
        Map<String, Object> persisted = new LinkedHashMap<>();
        for (String key : List.of(
                "meta", "studentPortal", "facultyPortal", "studentDetailedAttendance",
                "dashboardKPIs", "enrollmentTrend", "gradeDistribution",
                "departmentAttendance", "courses", "attendanceOverview",
                "notifications", "schedule")) {
            if (state.containsKey(key)) {
                persisted.put(key, state.get(key));
            }
        }
        try {
            Database.savePortalState(persisted);
        } catch (IOException exception) {
            throw new DataStoreException("Could not persist portal state. The change was not saved.", exception);
        }
    }

    static synchronized void saveUserState(String username, Map<String, Object> state) {
        Map<String, Object> persisted = new LinkedHashMap<>();
        if (state.get("notifications") instanceof List<?> notifications) {
            persisted.put("notifications", notifications);
        }
        if (state.get("meta") instanceof Map<?, ?> meta && meta.get("unreadNotifications") != null) {
            persisted.put("meta", Map.of("unreadNotifications", meta.get("unreadNotifications")));
        }
        try {
            Database.saveUserState(username, persisted);
        } catch (IOException exception) {
            throw new DataStoreException("Could not persist user portal state. The change was not saved.", exception);
        }
    }

    static synchronized List<Map<String, Object>> students(String department, String query) {
        String normalizedQuery = query == null ? "" : query.toLowerCase(Locale.ROOT);
        return STUDENTS.stream()
                .filter(student -> department == null || department.isBlank()
                        || department.equalsIgnoreCase("All")
                        || department.equals(student.get("department")))
                .filter(student -> normalizedQuery.isEmpty()
                        || ((String) student.get("name")).toLowerCase(Locale.ROOT).contains(normalizedQuery)
                        || ((String) student.get("studentId")).toLowerCase(Locale.ROOT).contains(normalizedQuery))
                .map(LinkedHashMap::new)
                .map(copy -> (Map<String, Object>) copy)
                .toList();
    }

    static synchronized Map<String, Object> student(String id) {
        return STUDENTS.stream()
                .filter(student -> id.equals(student.get("studentId")))
                .findFirst()
                .map(LinkedHashMap::new)
                .map(copy -> (Map<String, Object>) copy)
                .orElse(null);
    }

    static synchronized Map<String, Object> addStudent(Map<String, Object> input) {
        String name = text(input.get("name"));
        if (name.isBlank()) {
            throw new IllegalArgumentException("Student name is required.");
        }
        String id = text(input.get("studentId"));
        if (id.isBlank()) {
            int nextId = STUDENTS.size() + 1;
            while (studentIdExists("STU" + String.format("%03d", nextId))) {
                nextId++;
            }
            id = "STU" + String.format("%03d", nextId);
        }
        String studentId = id;
        if (STUDENTS.stream().anyMatch(student -> studentId.equals(student.get("studentId")))) {
            throw new IllegalArgumentException("A student with that ID already exists.");
        }
        Map<String, Object> created = student(studentId, name,
                textOr(input.get("department"), "Computer Science"),
                textOr(input.get("year"), "1st Year"),
                textOr(input.get("gpa"), "3.50"),
                numberOr(input.get("attendance"), 90),
                textOr(input.get("status"), "active"));
        STUDENTS.add(0, created);
        try {
            persistOrThrow();
        } catch (DataStoreException exception) {
            STUDENTS.remove(created);
            throw exception;
        }
        return new LinkedHashMap<>(created);
    }

    static List<Map<String, Object>> courses() {
        return COURSES.stream().map(LinkedHashMap::new)
                .map(copy -> (Map<String, Object>) copy).toList();
    }

    static synchronized Map<String, Object> updateStudent(String id, Map<String, Object> updates) {
        for (Map<String, Object> student : STUDENTS) {
            if (id.equals(student.get("studentId"))) {
                Map<String, Object> previous = new LinkedHashMap<>(student);
                if (updates.containsKey("name")) {
                    String name = text(updates.get("name"));
                    if (name.isBlank()) {
                        throw new IllegalArgumentException("Student name cannot be blank.");
                    }
                    student.put("name", name);
                    student.put("initials", initials(name));
                }
                for (String key : List.of("department", "year", "gpa", "status")) {
                    if (updates.containsKey(key)) {
                        student.put(key, updates.get(key));
                    }
                }
                if (updates.containsKey("attendance")) {
                    student.put("attendance", numberOr(updates.get("attendance"), 0));
                }
                try {
                    persistOrThrow();
                } catch (DataStoreException exception) {
                    student.clear();
                    student.putAll(previous);
                    throw exception;
                }
                return new LinkedHashMap<>(student);
            }
        }
        return null;
    }

    static synchronized boolean deleteStudent(String id) {
        for (int index = 0; index < STUDENTS.size(); index++) {
            Map<String, Object> student = STUDENTS.get(index);
            if (id.equals(student.get("studentId"))) {
                STUDENTS.remove(index);
                try {
                    persistOrThrow();
                } catch (DataStoreException exception) {
                    STUDENTS.add(index, student);
                    throw exception;
                }
                return true;
            }
        }
        return false;
    }

    static synchronized List<Map<String, Object>> announcements() {
        return ANNOUNCEMENTS.stream().map(LinkedHashMap::new)
                .map(copy -> (Map<String, Object>) copy).toList();
    }

    static synchronized Map<String, Object> addAnnouncement(Map<String, Object> input) {
        String title = text(input.get("title"));
        if (title.isBlank()) {
            throw new IllegalArgumentException("Announcement title is required.");
        }
        int previousNextId = ANNOUNCEMENT_IDS.get();
        Map<String, Object> created = announcement(
                ANNOUNCEMENT_IDS.getAndIncrement(),
                title,
                textOr(input.get("priority"), "medium"),
                textOr(input.get("category"), "Events"),
                textOr(input.get("date"), "Aug 14, 2026"),
                textOr(input.get("author"), "Academic Office"),
                textOr(input.get("content"), ""));
        ANNOUNCEMENTS.add(0, created);
        try {
            persistOrThrow();
        } catch (DataStoreException exception) {
            ANNOUNCEMENTS.remove(created);
            ANNOUNCEMENT_IDS.set(previousNextId);
            throw exception;
        }
        return new LinkedHashMap<>(created);
    }

    static synchronized Map<String, Object> updateAnnouncement(String id, Map<String, Object> updates) {
        for (Map<String, Object> announcement : ANNOUNCEMENTS) {
            if (id.equals(Integer.toString(numberOr(announcement.get("id"), -1)))) {
                Map<String, Object> previous = new LinkedHashMap<>(announcement);
                if (updates.containsKey("title")) {
                    String title = text(updates.get("title"));
                    if (title.isBlank()) {
                        throw new IllegalArgumentException("Announcement title cannot be blank.");
                    }
                    announcement.put("title", title);
                }
                for (String key : List.of("priority", "category", "date", "author", "content")) {
                    if (updates.containsKey(key)) {
                        announcement.put(key, text(updates.get(key)));
                    }
                }
                try {
                    persistOrThrow();
                } catch (DataStoreException exception) {
                    announcement.clear();
                    announcement.putAll(previous);
                    throw exception;
                }
                return new LinkedHashMap<>(announcement);
            }
        }
        return null;
    }

    static synchronized boolean deleteAnnouncement(String id) {
        for (int index = 0; index < ANNOUNCEMENTS.size(); index++) {
            Map<String, Object> announcement = ANNOUNCEMENTS.get(index);
            if (id.equals(Integer.toString(numberOr(announcement.get("id"), -1)))) {
                ANNOUNCEMENTS.remove(index);
                try {
                    persistOrThrow();
                } catch (DataStoreException exception) {
                    ANNOUNCEMENTS.add(index, announcement);
                    throw exception;
                }
                return true;
            }
        }
        return false;
    }

    static synchronized Map<String, Object> dashboard() {
        Map<String, Object> data = map(
                "meta", map("institution", "Aurelius College", "portalName", "Aurelius College Portal",
                        "role", "Administrator", "currentDate", "Aug 14, 2026", "adminInitials", "AD",
                        "unreadNotifications", 5),
                "kpis", List.of(
                        map("id", "students", "label", "Total Students", "value", "1,247", "raw", 1247, "trend", "+4.2%", "trendType", "positive", "icon", "users", "theme", "blue"),
                        map("id", "courses", "label", "Active Courses", "value", "342", "raw", 342, "trend", "+2.4%", "trendType", "positive", "icon", "book", "theme", "gold"),
                        map("id", "faculty", "label", "Faculty Members", "value", "87", "raw", 87, "trend", "+1", "trendType", "positive", "icon", "user-check", "theme", "teal"),
                        map("id", "attendance", "label", "Avg. Attendance", "value", "89.4%", "raw", 89.4, "trend", "+1.2%", "trendType", "positive", "icon", "percent", "theme", "purple")),
                "enrollmentTrend", List.of(
                        map("month", "Aug", "value", 1050), map("month", "Sep", "value", 1080),
                        map("month", "Oct", "value", 1060), map("month", "Nov", "value", 1100),
                        map("month", "Dec", "value", 1090), map("month", "Jan", "value", 1130)),
                "gradeDistribution", List.of(
                        map("grade", "A", "count", 312, "color", "#34d399", "pct", 25.0),
                        map("grade", "B", "count", 489, "color", "#60a5fa", "pct", 39.2),
                        map("grade", "C", "count", 276, "color", "#fb923c", "pct", 22.1),
                        map("grade", "D", "count", 127, "color", "#ef4444", "pct", 10.2),
                        map("grade", "F", "count", 43, "color", "#f43f5e", "pct", 3.5)),
                "departmentAttendance", List.of(
                        map("dept", "Comp. Sci.", "rate", 92, "label", "Comp. Sci."),
                        map("dept", "Engineering", "rate", 86, "label", "Engineering"),
                        map("dept", "Business", "rate", 78, "label", "Business"),
                        map("dept", "Sciences", "rate", 89, "label", "Sciences"),
                        map("dept", "Humanities", "rate", 76, "label", "Humanities"),
                        map("dept", "Medicine", "rate", 95, "label", "Medicine")),
                "recentAnnouncements", announcements().stream().limit(3).toList());
        return data;
    }

    static synchronized String assistantAnswer(String studentId, String question) {
        Map<String, Object> student = student(studentId);
        if (student == null) {
            return null;
        }
        String normalized = question.toLowerCase(Locale.ROOT);
        if (normalized.contains("attendance")) {
            return student.get("name") + ", your recorded attendance is "
                    + student.get("attendance") + "%. Keep attending classes to maintain your standing.";
        }
        if (normalized.contains("gpa") || normalized.contains("grade") || normalized.contains("mark")) {
            return student.get("name") + ", your current GPA is " + student.get("gpa")
                    + ". Check Grades & Transcript for course-by-course results.";
        }
        if (normalized.contains("course") || normalized.contains("class") || normalized.contains("schedule")) {
            return "Your course schedule is available in the Enrolled Courses and Class Schedule sections of the portal.";
        }
        if (normalized.contains("deadline") || normalized.contains("due") || normalized.contains("assignment")) {
            return "Upcoming deadlines are listed on your student overview. Check the course entry for the latest due date.";
        }
        return "I can help with attendance, GPA, grades, courses, schedules, and deadlines. Please ask about one of these topics.";
    }

    private static Map<String, Object> student(String id, String name, String department,
            String year, String gpa, int attendance, String status) {
        return map("studentId", id, "name", name, "initials", initials(name), "department", department,
                "year", year, "gpa", gpa, "attendance", attendance, "status", status);
    }

    private static Map<String, Object> announcement(int id, String title, String priority,
            String category, String date, String author, String content) {
        return map("id", id, "title", title, "priority", priority, "category", category,
                "date", date, "author", author, "content", content);
    }

    private static Map<String, Object> map(Object... pairs) {
        Map<String, Object> values = new LinkedHashMap<>();
        for (int index = 0; index < pairs.length; index += 2) {
            values.put((String) pairs[index], pairs[index + 1]);
        }
        return values;
    }

    private static String initials(String name) {
        return List.of(name.trim().split("\\s+")).stream()
                .filter(part -> !part.isBlank())
                .map(part -> part.substring(0, 1))
                .limit(2)
                .reduce("", String::concat)
                .toUpperCase(Locale.ROOT);
    }

    private static boolean studentIdExists(String id) {
        return STUDENTS.stream().anyMatch(student -> id.equals(student.get("studentId")));
    }

    private static String text(Object value) {
        return value == null ? "" : value.toString().trim();
    }

    private static String textOr(Object value, String fallback) {
        String text = text(value);
        return text.isBlank() ? fallback : text;
    }

    private static int numberOr(Object value, int fallback) {
        if (value instanceof Number number) {
            return number.intValue();
        }
        try {
            return value == null ? fallback : Integer.parseInt(value.toString());
        } catch (NumberFormatException exception) {
            return fallback;
        }
    }
}
