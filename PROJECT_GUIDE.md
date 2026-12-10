# Aurelius College Portal — Project Guide

This guide explains the project by implementation phase, including what each part does,
why it is used, how the pieces work together, and the limits of the current demo.

## 1. Project at a glance

Aurelius is a browser-based college management portal with role-specific screens for
students, faculty, and administrators. It has two ways to serve the frontend:

1. **Java Servlet mode (the authentication coursework implementation):** embedded Apache
   Tomcat serves the portal, JSP authentication pages, Java Servlets, and JSON REST APIs
   backed by a persistent SQLite database.
   Start it on Windows with `backend-servlet\run.bat`; the browser address is
   `http://localhost:9090`.
2. **Node demo mode:** `server.js` serves static frontend files and demo REST data on
   port 9090. It is a mock/demo server, not the authenticated Servlet application. Do not
   run it at the same time as Tomcat on the same port.

The main user interface is a single-page application (SPA): JavaScript changes views in
the page without reloading it. The authentication pages and the required session dashboard
are JSPs rendered by the server.

```text
Chrome
  └── Embedded Tomcat
      ├── AuthServlet ── AuthService ── SQLite portal_users
      ├── DashboardServlet ── protected dashboard.jsp
      ├── PortalApiServlet ── PortalData ── SQLite portal tables/state
      └── Static frontend ── index.html, css/, js/
```

## 2. Phase 1 — Core Application Setup and Design (CLO1)

### User entity

The domain class is [`User.java`](./backend-servlet/src/main/java/com/aurelius/portal/User.java).
It represents one registered account and contains:

| Field | Purpose |
| --- | --- |
| `username` | Login identifier; for this project it is the normalized email address. |
| `email` | Email shown in the account profile; normally the same value as `username`. |
| `name` | User's display name. |
| `role` | `student`, `faculty`, or `admin`. |
| `department` | Department associated with the profile. |
| `salt` | Random per-account salt used when hashing the password. |
| `passwordHash` | Encoded PBKDF2 password hash; no plaintext password is stored. |

The private no-argument constructor supports Gson deserialization. The package-level
constructor is used by the authentication service when creating an account. Public getters
expose profile fields; salt and hash getters are package-private. `toSessionProfile()`
creates a separate, safe profile map without the salt or password hash. The username
fallback method keeps older account JSON records usable during their one-time migration if
one of `username` or `email` is missing.

Passwords arrive at the authentication service as `char[]`, are salted with cryptographically
random bytes, and are hashed with `PBKDF2WithHmacSHA256` (210,000 iterations). The servlet
clears its local password character array after processing. Login compares hashes using a
constant-time equality check; a dummy hash is used for unknown accounts to make account
lookup timing less informative.

### Class responsibilities and Java validation

All server-side classes are organized under the Java package
`com.aurelius.portal`:

| Class | Responsibility |
| --- | --- |
| `User` | Account/profile data model. |
| `UserOperations` | Contract for account creation, credential validation, and lookup. |
| `AuthService` | Account validation, password hashing, SQLite account loading/saving, and admin setup. |
| `AuthServlet` | HTTP form actions, authentication, session creation, CSRF checks, and logout. |
| `AuthenticationFilter` | Blocks unauthenticated requests to the portal and REST API. |
| `DashboardServlet` | Loads session profile attributes and forwards to the dashboard JSP. |
| `PortalApiServlet` | Routes JSON API requests and maps errors to HTTP status codes. |
| `PortalData` | Sample and editable student/announcement data, SQLite persistence, and portal state. |
| `Database` | SQLite schema setup, transactions, legacy JSON import, and account/portal persistence. |
| `ServletPortalApplication` | Builds and starts the embedded Tomcat web application. |

`AuthService` trims and lowercases email addresses before lookup. It checks the email
format, name length (2–80), password length (8–128), and department length (up to 80).
Public registration accepts only student and faculty roles. The admin role is assigned
only by the one-time initial setup flow, not by public registration.

### Design purpose

Keeping the account model, HTTP routing, and business/data logic in separate classes makes
each responsibility easier to understand and test. Java validation is authoritative:
browser-side checks improve usability but can be bypassed, so invalid values must also be
rejected by the server.

## 3. Phase 2 — Structured Programming and Reliability (CLO2)

### Package and interface

Java source files live in
`backend-servlet/src/main/java/com/aurelius/portal/`. This gives related application
classes a common namespace and avoids putting application classes in Java's default
package.

[`UserOperations.java`](./backend-servlet/src/main/java/com/aurelius/portal/UserOperations.java)
defines the account operations expected by the rest of the application:

- `register(...)` creates a student or faculty account.
- `validateCredentials(...)` verifies an email/password pair.
- `findUser(...)` retrieves an account by its login identifier.
- `administratorExists()` checks the one-admin setup state.
- `registerInitialAdministrator(...)` verifies the setup code and creates the first admin.

`AuthService` implements this interface. This separates the operations other classes need
from the details of hashing and database storage.

### Error handling

- Invalid form input is represented by `IllegalArgumentException` and returned to the
  relevant JSP as a useful validation message.
- A failed database operation is logged by the Servlet and returned as a server
  error; an operation is not reported as successful when it failed to save.
- Student, announcement, and account writes use SQLite transactions. Legacy JSON is only
  imported when the corresponding database tables have not yet been initialized.
- API errors are JSON objects with a `success: false` flag and an appropriate HTTP status.

This keeps validation errors distinct from storage/server failures and avoids returning
success-shaped responses for operations that did not complete.

## 4. Phase 3 — Web Interface and Client Interaction (CLO2)

### Forms and presentation

The Servlet authentication screens are server-rendered pages:

- [`login.jsp`](./backend-servlet/src/main/webapp/WEB-INF/jsp/login.jsp) collects email and
  password.
- [`register.jsp`](./backend-servlet/src/main/webapp/WEB-INF/jsp/register.jsp) collects
  name, email, student/faculty role, department, password, and password confirmation.
- [`admin-setup.jsp`](./backend-servlet/src/main/webapp/WEB-INF/jsp/admin-setup.jsp) creates
  the initial admin using a one-time code printed in the server console.
- [`admin-recovery.jsp`](./backend-servlet/src/main/webapp/WEB-INF/jsp/admin-recovery.jsp)
  resets the existing admin password using a one-time code printed at server startup.
- [`dashboard.jsp`](./backend-servlet/src/main/webapp/WEB-INF/jsp/dashboard.jsp) is the
  separate, session-protected JSP dashboard required by the coursework.

The JSPs use HTML forms and embedded CSS. `<c:out>` escapes displayed values and CSRF tokens.
The main portal shell is in [`index.html`](./index.html); styles are split across
`css/tokens.css`, `base.css`, `layout.css`, `components.css`, `charts.css`, and
`assistant.css`.

### JavaScript validation and form flow

[`auth-validation.js`](./js/auth-validation.js) performs client-side checks such as:

- required/valid email;
- trimmed name length;
- password length between 8 and 128;
- password confirmation matches.

It uses browser constraint validation to explain a problem before submission. Once valid,
the browser submits a normal POST to the Servlet. The same values are checked again on the
server; JavaScript is not an authentication or security boundary.

### JavaScript application modules

| File | Purpose |
| --- | --- |
| `js/data.js` | Initial mock/sample profiles, students, courses, announcements, schedules, and dashboard data. |
| `js/store.js` | Shared UI state and role profile; Servlet-backed student/announcement requests in Java mode, with browser storage retained for demo-only state. |
| `js/app.js` | SPA startup, session check, role navigation, page routing, and event wiring. |
| `js/views.js` | HTML renderers for administrator, faculty, student, and announcement views. |
| `js/charts.js` | SVG charts, including enrollment, grade distribution, and attendance. |
| `js/components.js` | Shared UI such as modals, toast notifications, and CSV export. |
| `js/assistant.js` | Student assistant view and chat request. |
| `js/auth-validation.js` | Browser-side validation for the Servlet JSP forms. |

The announcement category filters (`All`, `Examinations`, `Facilities`, `Events`,
`Financial`, and `Infrastructure`) run in the shared announcement view, so each role sees
the same working filter behavior over its current announcement list.

### SQLite database and migration

Servlet mode creates `backend-servlet/data/aurelius.db` automatically. It uses dedicated
tables for accounts, students, and announcements, plus a persisted portal-state document
for courses, attendance, grades, schedules, notifications, and dashboard/chart content.
Passwords are stored only as salted PBKDF2 hashes. SQLite transactions keep record
changes atomic.

On the first start against a new database, existing `users.json` and `portal-data.json`
files are imported when present; these legacy files are not deleted. If there are no legacy
files, the student/announcement sample records are inserted. The data directory is ignored
by Git; back up the database and do not commit real student information. Set the Java
system property `portal.db.file` to place the database at a different path.

### Important frontend/backend boundary

In Servlet mode, the SPA loads portal state, students, and announcements from the
authenticated API. Changes to shared portal state are sent to SQLite with the session's
CSRF token; structured student and announcement changes use their dedicated APIs. The
database is authoritative across refreshes and browsers. The standalone Node demonstration
continues to use browser `localStorage`.

## 5. Phase 4 — Server-Side Integration and Execution

### Startup and web server

[`pom.xml`](./backend-servlet/pom.xml) defines a Java 17 source target and dependencies for
embedded Tomcat, JSP/Jasper, Gson, and Jakarta JSTL. Maven compiles the classes and packages
an executable shaded JAR. [`run.bat`](./backend-servlet/run.bat) runs `mvn clean package`
and launches that JAR. `ServletPortalApplication` configures:

- embedded Tomcat, default port `9090`;
- the frontend files as static resources;
- JavaScript/CSS/HTML/JSON/SVG MIME types;
- JSP/Jasper and JSTL;
- a 20-minute HTTP session timeout and HttpOnly session cookies;
- Servlets and authentication filters.

Use JDK 17 or newer and Maven. Run `backend-servlet\run.bat` from Windows, keep its server
process open, and browse to `http://localhost:9090/auth/login`. `server.port` can override
the port when launching the Java process directly.

### Servlet GET/POST flow

[`AuthServlet.java`](./backend-servlet/src/main/java/com/aurelius/portal/AuthServlet.java)
handles `/auth/*`:

| Route | GET | POST |
| --- | --- | --- |
| `/auth/register` | Renders the registration JSP. | Validates the form and creates a student/faculty account. |
| `/auth/login` | Renders the login JSP; signed-in users go to `/`. | Validates credentials and establishes a session. |
| `/auth/setup-admin` | Renders setup only while no admin exists. | Checks CSRF and one-time code, creates the first admin, then signs that user in. |
| `/auth/recover-admin` | Renders the password-recovery form. | Checks CSRF, the one-time code, and the admin email; stores a new salted password hash. |
| `/auth/session` | Returns the current safe profile and CSRF token, or HTTP 401. | Not used. |
| `/auth/logout` | Rejects GET (logout must be POST). | Checks CSRF, invalidates the session, and redirects to login. |

Registration sequence:

1. Browser requests `/auth/register`.
2. Servlet creates/reuses a session and puts a CSRF token into the JSP.
3. Browser validates basic input and POSTs it with the token.
4. Servlet verifies the token and values; `AuthService` hashes the password.
5. `AuthService` saves the user record to the SQLite `portal_users` table.
6. The Servlet redirects to login.

Login sequence:

1. Browser requests `/auth/login` and receives a CSRF token.
2. Login form POSTs email, password, and token.
3. Servlet asks `AuthService` to verify the salted password hash.
4. On success, Servlet rotates the session ID and stores email, name, role, department,
   username, and CSRF token in `HttpSession`.
5. Browser is redirected directly to `/`, where the SPA calls `/auth/session` and builds
   the correct role navigation.

Logout POSTs the CSRF token, invalidates the server session, and returns to the login
screen. The browser profile cached in localStorage is only a convenience; the session
endpoint is checked when the SPA starts, so a stale profile alone does not authenticate
the user.

### Session protection, JSP, and roles

[`AuthenticationFilter.java`](./backend-servlet/src/main/java/com/aurelius/portal/AuthenticationFilter.java)
protects `/`, `/index.html`, and `/api/*`. Unauthenticated page requests redirect to
`/auth/login`; unauthenticated API requests receive JSON HTTP 401.

[`DashboardServlet.java`](./backend-servlet/src/main/java/com/aurelius/portal/DashboardServlet.java)
checks the session and forwards authenticated requests to `dashboard.jsp`; without a
session it redirects to login. The JSP displays the safe session profile and a CSRF-protected
sign-out form. It remains available at `/dashboard`, but normal login opens the main portal
instead.

Role navigation is selected by `js/app.js` from the profile returned by the server. The
Servlet hides demo role switching. The API separately checks the session role and CSRF
token for administrator-only mutations; hiding a button in the browser is not the security
control.

### JSON REST API

[`PortalApiServlet.java`](./backend-servlet/src/main/java/com/aurelius/portal/PortalApiServlet.java)
routes requests to `PortalData`:

| Endpoint | Current behavior |
| --- | --- |
| `GET /api/dashboard` | Returns the dashboard demo data. |
| `GET /api/portal-state` | Loads persisted non-account portal state. |
| `PUT /api/portal-state` | Persists portal state; requires an administrator/faculty session and CSRF token. |
| `GET /api/students` | Lists/filters students; administrator or faculty session required. |
| `GET /api/students/{studentId}` | Returns one student; administrator or faculty session required. |
| `POST /api/students` | Admin + CSRF required; adds and persists a student. |
| `PUT /api/students/{studentId}` | Admin + CSRF required; updates and persists a student. |
| `DELETE /api/students/{studentId}` | Admin + CSRF required; deletes and persists a student. |
| `GET /api/courses` | Returns the course sample list. |
| `GET /api/announcements` | Lists announcements. |
| `POST /api/announcements` | Admin + CSRF required; adds and persists an announcement. |
| `PUT /api/announcements/{announcementId}` | Admin + CSRF required; updates and persists an announcement. |
| `DELETE /api/announcements/{announcementId}` | Admin + CSRF required; deletes and persists an announcement. |
| `POST /api/assistant/chat` | Returns a sample answer based on a student record. |

JSON request bodies are limited to 1 MiB and malformed JSON receives HTTP 400. Admin API
mutations require the `X-CSRF-Token` header obtained from `/auth/session`; non-admin
mutations receive HTTP 403. API responses use JSON and standard status codes.

## 6. What is real, persistent, and still demo data?

| Area | Current implementation |
| --- | --- |
| Account registration/login | Java Servlet + server-side validation. |
| Password storage | Salted PBKDF2 hash in SQLite. |
| Session identity | Server-side `HttpSession`; profile response excludes password data. |
| Admin provisioning and recovery | One-time server-console codes; public registration cannot request `admin`. |
| JSP dashboard | Protected by server session at `/dashboard`. |
| Portal entry/API guard | Authentication filter protects SPA entry and `/api/*`. |
| Student/announcement UI data | Loaded from and persisted through the Servlet API in SQLite; administrator CRUD requires the session CSRF token. |
| Other portal data | Courses, KPI, charts, attendance, grades, schedules, notifications, and related state persist through `/api/portal-state` in SQLite. |
| Node `server.js` mode | Unauthenticated mock server for frontend demonstration; not equivalent to Servlet mode. |

## 7. Requirement checklist and CLO mapping

### CLO1 — Core Application Setup and Design

- ✅ User entity with account/profile fields and password hash/salt.
- ✅ Constructors, getters, profile conversion, and legacy JSON migration compatibility.
- ✅ Server-side string/email/name/password/role validation.

### CLO2 — Structured Programming and Reliability

- ✅ Related Java code organized in `com.aurelius.portal`.
- ✅ `UserOperations` interface implemented by `AuthService`.
- ✅ Explicit input, SQLite storage, and HTTP error handling.

### CLO2 — Web Interface and Client Interaction

- ✅ HTML/CSS login and registration JSP forms.
- ✅ Browser-side validation for required fields, email, lengths, and matching passwords.
- ✅ HTML form submission through Servlet GET/POST routes.
- ✅ SQLite account/data persistence, password hashing, and a separate safe session profile.

### Server-Side Integration and Execution

- ✅ Registration/login Servlets with GET and POST.
- ✅ Server-side credentials verification.
- ✅ `HttpSession`, session-ID rotation, timeout, and logout invalidation.
- ✅ Protected JSP dashboard and protected main-portal entry/API routes.
- ✅ Embedded Tomcat, Maven executable package, and Windows run script.
- ✅ Student and announcement lists load from the Servlet API; administrator create,
  edit, and delete actions persist transactionally to SQLite.

## 8. Practical run instructions

1. Ensure JDK 17+ and Maven are installed.
2. If an older Node server is using port 9090, stop it.
3. Run `backend-servlet\run.bat` from the project folder.
4. Open `http://localhost:9090/auth/login`.
5. Register as student/faculty, or sign in to an existing account.
6. To access the administrator UI, sign in to the already-created admin account. The
   one-time setup route is disabled after the first administrator exists.
7. Keep the Java server process open while using the browser.

The project is a local coursework/demo application. Before using real institutional data,
add durable backup/restore procedures and appropriate production identity/security controls.

## 9. Verification notes

- The Servlet package has been built successfully with Maven.
- Browser checks exercised registration/login, protected navigation, and server logout in
  the Servlet flow.
- The administrator-only API was checked for successful admin writes and rejected
  non-admin writes.
- SQLite persistence should be checked by creating/editing records, restarting the Servlet
  server against the same database file, and confirming the records are loaded again.
- Announcement category buttons were checked in the browser for all six filters and after
  navigating away from and back to the view.
- Maven currently reports no Java test sources to execute; these checks are build,
  request-level, and browser verification rather than a committed automated JUnit suite.
