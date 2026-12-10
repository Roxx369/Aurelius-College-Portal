package com.aurelius.portal;

import java.io.BufferedReader;
import java.io.IOException;
import java.util.Map;

import com.google.gson.Gson;
import com.google.gson.JsonParseException;
import com.google.gson.reflect.TypeToken;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public final class PortalApiServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private static final int MAX_BODY_LENGTH = 1_048_576;
    private static final Gson GSON = new Gson();
    private static final java.lang.reflect.Type MAP_TYPE = new TypeToken<Map<String, Object>>() { }.getType();

    @Override
    protected void doOptions(HttpServletRequest request, HttpServletResponse response) {
        addCorsHeaders(response);
        response.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        addCorsHeaders(response);
        super.service(request, response);
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        if (path == null || path.equals("/")) {
            send(response, HttpServletResponse.SC_OK,
                    Map.of("success", true, "data", Map.of("service", "Aurelius College Portal API", "status", "up")));
            return;
        }
        switch (path) {
            case "/dashboard" -> send(response, HttpServletResponse.SC_OK,
                    Map.of("success", true, "data", PortalData.dashboard()));
            case "/portal-state" -> {
                Object username = request.getSession(false).getAttribute("userEmail");
                send(response, HttpServletResponse.SC_OK,
                        Map.of("success", true, "data",
                                PortalData.portalState(username instanceof String value ? value : null)));
            }
            case "/students" -> {
                if (!AuthServlet.canViewStudentRecords(request)) {
                    sendError(response, HttpServletResponse.SC_FORBIDDEN,
                            "Administrator or faculty access is required.");
                    return;
                }
                send(response, HttpServletResponse.SC_OK,
                        Map.of("success", true, "data", PortalData.students(
                                request.getParameter("department"), request.getParameter("query"))));
            }
            case "/courses" -> send(response, HttpServletResponse.SC_OK,
                    Map.of("success", true, "data", PortalData.courses()));
            case "/announcements" -> send(response, HttpServletResponse.SC_OK,
                    Map.of("success", true, "data", PortalData.announcements()));
            default -> {
                if (path.startsWith("/students/")) {
                    if (!AuthServlet.canViewStudentRecords(request)) {
                        sendError(response, HttpServletResponse.SC_FORBIDDEN,
                                "Administrator or faculty access is required.");
                        return;
                    }
                    Map<String, Object> student = PortalData.student(path.substring("/students/".length()));
                    if (student == null) {
                        sendError(response, HttpServletResponse.SC_NOT_FOUND, "Student not found.");
                    } else {
                        send(response, HttpServletResponse.SC_OK, Map.of("success", true, "data", student));
                    }
                } else {
                    sendError(response, HttpServletResponse.SC_NOT_FOUND, "API endpoint not found.");
                }
            }
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        if ("/students".equals(path) || "/announcements".equals(path)) {
            if (!requireAdministrator(request, response)) {
                return;
            }
        }
        Map<String, Object> body = readBody(request, response);
        if (body == null) {
            return;
        }
        try {
            if ("/students".equals(path)) {
                Map<String, Object> created = PortalData.addStudent(body);
                send(response, HttpServletResponse.SC_CREATED,
                        Map.of("success", true, "message", "Student enrolled", "data", created));
            } else if ("/announcements".equals(path)) {
                Map<String, Object> created = PortalData.addAnnouncement(body);
                send(response, HttpServletResponse.SC_CREATED,
                        Map.of("success", true, "message", "Announcement created", "data", created));
            } else if ("/assistant/chat".equals(path)) {
                String studentId = request.getHeader("X-Student-Id");
                String question = body.get("question") == null ? "" : body.get("question").toString().trim();
                if (question.isBlank()) {
                    sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Question is required.");
                    return;
                }
                String answer = PortalData.assistantAnswer(studentId, question);
                if (answer == null) {
                    sendError(response, HttpServletResponse.SC_NOT_FOUND, "Student record not found.");
                } else {
                    send(response, HttpServletResponse.SC_OK,
                            Map.of("success", true, "data", Map.of("answer", answer, "aiGenerated", false)));
                }
            } else {
                sendError(response, HttpServletResponse.SC_NOT_FOUND, "API endpoint not found.");
            }
        } catch (IllegalArgumentException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, exception.getMessage());
        } catch (PortalData.DataStoreException exception) {
            getServletContext().log("Could not save portal data.", exception);
            sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Portal data could not be saved. No change was applied.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        if ("/portal-state".equals(path)) {
            if (!requireAuthenticated(request, response)) {
                return;
            }
            Map<String, Object> body = readBody(request, response);
            if (body == null) {
                return;
            }
            try {
                Object role = request.getSession(false).getAttribute("userRole");
                if ("student".equals(role)) {
                    PortalData.saveUserState((String) request.getSession(false).getAttribute("userEmail"), body);
                } else if (AuthServlet.canViewStudentRecords(request)) {
                    PortalData.savePortalState(body);
                } else {
                    sendError(response, HttpServletResponse.SC_FORBIDDEN,
                            "Administrator or faculty access is required.");
                    return;
                }
                send(response, HttpServletResponse.SC_OK,
                        Map.of("success", true, "message", "Portal state saved"));
            } catch (PortalData.DataStoreException exception) {
                getServletContext().log("Could not save portal state.", exception);
                sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                        "Portal state could not be saved. No change was applied.");
            }
            return;
        }
        boolean studentPath = path != null && path.startsWith("/students/");
        boolean announcementPath = path != null && path.startsWith("/announcements/");
        if (!studentPath && !announcementPath) {
            sendError(response, HttpServletResponse.SC_NOT_FOUND, "API endpoint not found.");
            return;
        }
        if (!requireAdministrator(request, response)) {
            return;
        }
        Map<String, Object> body = readBody(request, response);
        if (body == null) {
            return;
        }
        try {
            String id = path.substring(path.indexOf('/', 1) + 1);
            Map<String, Object> updated = studentPath
                    ? PortalData.updateStudent(id, body)
                    : PortalData.updateAnnouncement(id, body);
            if (updated == null) {
                sendError(response, HttpServletResponse.SC_NOT_FOUND,
                        studentPath ? "Student not found." : "Announcement not found.");
            } else {
                send(response, HttpServletResponse.SC_OK,
                        Map.of("success", true,
                                "message", studentPath ? "Student updated" : "Announcement updated",
                                "data", updated));
            }
        } catch (IllegalArgumentException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, exception.getMessage());
        } catch (PortalData.DataStoreException exception) {
            getServletContext().log("Could not save portal data.", exception);
            sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Portal data could not be saved. No change was applied.");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        boolean studentPath = path != null && path.startsWith("/students/");
        boolean announcementPath = path != null && path.startsWith("/announcements/");
        if (!studentPath && !announcementPath) {
            sendError(response, HttpServletResponse.SC_NOT_FOUND, "API endpoint not found.");
            return;
        }
        if (!requireAdministrator(request, response)) {
            return;
        }
        try {
            String id = path.substring(path.indexOf('/', 1) + 1);
            boolean deleted = studentPath
                    ? PortalData.deleteStudent(id)
                    : PortalData.deleteAnnouncement(id);
            if (deleted) {
                send(response, HttpServletResponse.SC_OK,
                        Map.of("success", true,
                                "message", studentPath ? "Student deleted" : "Announcement deleted"));
            } else {
                sendError(response, HttpServletResponse.SC_NOT_FOUND,
                        studentPath ? "Student not found." : "Announcement not found.");
            }
        } catch (PortalData.DataStoreException exception) {
            getServletContext().log("Could not save portal data.", exception);
            sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Portal data could not be saved. No change was applied.");
        }
    }

    private boolean requireAdministrator(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        if (!AuthServlet.isAdministrator(request)) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN, "Administrator access is required.");
            return false;
        }
        if (!AuthServlet.hasValidCsrfToken(
                request.getSession(false), request.getHeader("X-CSRF-Token"))) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN, "A valid CSRF token is required.");
            return false;
        }
        return true;
    }

    private boolean requireAuthenticated(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        if (!AuthServlet.isAuthenticated(request)) {
            sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Authentication is required.");
            return false;
        }
        if (!AuthServlet.hasValidCsrfToken(
                request.getSession(false), request.getHeader("X-CSRF-Token"))) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN, "A valid CSRF token is required.");
            return false;
        }
        return true;
    }

    private Map<String, Object> readBody(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        String body;
        try (BufferedReader reader = request.getReader()) {
            StringBuilder contents = new StringBuilder();
            char[] buffer = new char[4096];
            int count;
            while ((count = reader.read(buffer)) != -1) {
                if (contents.length() + count > MAX_BODY_LENGTH) {
                    sendError(response, HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE, "Request body is too large.");
                    return null;
                }
                contents.append(buffer, 0, count);
            }
            body = contents.toString();
        }
        try {
            Map<String, Object> parsed = GSON.fromJson(body, MAP_TYPE);
            if (parsed == null) {
                sendError(response, HttpServletResponse.SC_BAD_REQUEST, "A JSON object is required.");
                return null;
            }
            return parsed;
        } catch (JsonParseException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Invalid JSON request body.");
            return null;
        }
    }

    private static void addCorsHeaders(HttpServletResponse response) {
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Student-Id, X-CSRF-Token");
    }

    private static void sendError(HttpServletResponse response, int status, String message) throws IOException {
        send(response, status, Map.of("success", false, "message", message));
    }

    private static void send(HttpServletResponse response, int status, Object body) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(GSON.toJson(body));
    }
}
