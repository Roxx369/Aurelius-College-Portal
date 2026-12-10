# Aurelius — Interactive College Management Portal

A high-performance, pixel-perfect web application extracted from the Figma design (`Interactive-College-Management-Page`), featuring deep Dark and Light modes, responsive layouts, native SVG interactive charts, and complete CRUD functionality.

For the phase-by-phase explanation of the architecture, Servlet authentication, CLO
requirements, database persistence, run instructions, and current demo limitations, see
[PROJECT_GUIDE.md](./PROJECT_GUIDE.md).

---

## 🎨 Design & Aesthetic Features

- **Collegiate Dark Theme (Figma Default)**: Deep slate/navy tones (`#0c1017`, `#111722`, `#161e2e`) with warm gold/amber brand accents (`#f59e0b` / `#fbbf24`), subtle borders, and glowing elevation.
- **Light Theme Switcher**: Refined academic paper styling (`#f8fafc` / `#ffffff`) with crisp typography and tailored contrast tokens, switchable anytime via the top bar icon.
- **High-Contrast Editorial Typography**: Playfair Display serif headers paired with Plus Jakarta Sans body and tabular JetBrains Mono metrics.
- **Interactive SVG Data Visualizations**:
  - **Enrollment Trend Area Chart**: Smooth bezier curves with gradient area fill and interactive data point tooltips.
  - **Grade Distribution Donut Chart**: Multi-segment SVG donut with hover breakdowns and legend metrics.
  - **Department Attendance Horizontal Bars**: Smooth gradient progress bars.
  - **Weekly Attendance Bar Chart**: Interactive weekly attendance tracking.

---

## 📂 Project Structure

```
aurelius-college-portal/
├── index.html            # Master semantic HTML structure & modal dialogs
├── css/
│   ├── tokens.css        # Dark & Light theme tokens, color systems, typography
│   ├── base.css          # Reset, Google Fonts imports, custom scrollbars
│   ├── layout.css        # Sidebar, topbar, responsive shell
│   ├── components.css    # Cards, buttons, tables, badges, pills, modals, toasts
│   └── charts.css        # SVG chart graphics & tooltip animations
├── js/
│   ├── data.js           # Exact mock dataset matching Figma design
│   ├── store.js          # UI state, demo LocalStorage, and Servlet-backed SQLite persistence
│   ├── charts.js         # Native SVG chart renderers
│   ├── components.js     # Modal management, Toast notifications, CSV export
│   ├── views.js          # View renderers for all 7 portal sections
│   └── app.js            # Main application controller, routing & event wiring
└── README.md             # Project documentation
```

---

## 🚀 Key Modules & Interactive Views

1. **Dashboard**: Top 4 KPI metric cards, Enrollment Trend curve, Grade Distribution donut, Department Attendance bars, and Recent Announcements list.
2. **Courses**: 6 course cards (CS401, ENG301, BUS201, PHY201, HUM101, MED401) with credit badges, instructor details, enrollment counts, schedule info, department filtering, search, and "Add Course" modal.
3. **Students**: Roster table with student avatars, department, year, GPA, colored attendance percentages, status badges (`active`, `warning`, `at-risk`), action buttons (edit, delete), search, department filter, CSV export, and "Add Student" modal.
4. **Attendance**: Course selector pills (`CS401`, `ENG301`, etc.), summary metrics card, weekly attendance bar chart, student attendance records table, and CSV export.
5. **Announcements**: Category pills (`All`, `Examinations`, `Facilities`, `Events`, `Financial`, `Infrastructure`), priority badges (`high`, `medium`), left border highlights, and complete CRUD (Create, Edit, Delete).
6. **Grades & Schedule**: Full supporting views for GPA distributions, honor rolls, and master lecture timetables.
7. **Global Utilities**:
   - 🌓 **Dark / Light Mode Toggle** (persisted in LocalStorage)
   - 🔍 **Quick Search** (`⌘K` / `Ctrl+K`)
   - 🔔 **Notifications Popover** with unread count badge ("5") and "Mark all as read"
   - 📋 **One-Click CSV Export** for students, attendance, and grades
   - 💬 **Toast Notification System** for all actions
   - 📐 **Collapsible Sidebar** with icon-only compact mode

---

## 🖥️ How to Run Locally

You can open `index.html` directly in any web browser, or serve it using any local web server:

```bash
# Using Python
python -m http.server 3000

# Using Node / npx (e.g. serve or live-server)
npx serve .
```

Then visit `http://localhost:3000` in your browser.

### Run with the Java Servlet backend

The `backend-servlet` module uses Jakarta Servlet 6, JSP, and embedded Tomcat and serves
this frontend together with the portal REST API. It requires JDK 17 or newer and Maven.
On Windows, run `backend-servlet\run.bat`, then visit `http://localhost:9090`.
Stop the Node server first if it is already using port 9090. Node is not required when
running the Servlet version.

The authentication demo is available at `/auth/register` and `/auth/login`. Registration
is handled server-side; passwords are salted and hashed with PBKDF2-HMAC-SHA256, and
account records are stored in `backend-servlet\data\aurelius.db` (never as plaintext).
Public registration creates student or faculty accounts. To create the single administrator,
open `/auth/setup-admin` while the server is running and enter the one-time setup code printed
in its console, along with the administrator's name, email, and password. The code is
generated locally, is never included in the source or account file, and is accepted only
until the first administrator is created. If setup is still pending after a restart, the
server prints a fresh code. Keep the server console private. After setup, the administrator
signs in through `/auth/login` and is taken straight to the full college portal. The
administrator sees the complete dashboard navigation; API operations that create or modify
students or announcements require the administrator session and its CSRF token.

If the existing administrator password is forgotten, restart the local Servlet server and
use `/auth/recover-admin` with the one-time recovery code printed in the server console.
The code expires after 30 minutes, can be used once, and only resets the existing admin
account matching the submitted email. Keep the server console private and do not share the
recovery code.

`/dashboard` remains available as a protected JSP dashboard and requires a valid
`HttpSession`; it is not an extra screen in the normal sign-in flow. Signing out from the
portal posts to `/auth/logout`, invalidates the session, and returns to the login page.
Sessions expire after 20 minutes of inactivity. Do not use this demo database as a
substitute for a managed production identity or database service.

In Servlet mode, the main portal (`/` and `/index.html`) and its `/api/*` endpoints
require that same authenticated session. The portal reads its signed-in profile from
`GET /auth/session`, uses the session for API calls, and invalidates it when the user
signs out. The client-side demo login is only available when running through the
separate Node mock server.

In the Java portal, accounts, students, announcements, courses, grades, attendance,
schedules, notifications, and dashboard data are persisted in SQLite. Student and
announcement records use dedicated tables; the remaining portal view state is stored as a
JSON document in the same database. On first startup, existing `users.json` and
`portal-data.json` files are imported automatically and left in place as backups. You can
override the database location with the `portal.db.file` Java system property. The Node
mock server continues to use browser `localStorage`.

The authentication domain model is `User`, and `AuthService` implements the
`UserOperations` interface for registration, credential validation, and user lookup.
The SQLite account table stores `username` (the account email), profile fields, password
salt, and password hash; plaintext passwords are never stored.

| Route | Method | Purpose |
| --- | --- | --- |
| `/auth/login` | GET / POST | Render sign-in form and validate credentials |
| `/auth/register` | GET / POST | Render registration form and create a student/faculty account |
| `/auth/setup-admin` | GET / POST | One-time, setup-code-protected creation of the sole administrator account |
| `/auth/recover-admin` | GET / POST | Reset the existing administrator password using the one-time server-console recovery code |
| `/auth/session` | GET | Return the authenticated session profile (never the password hash) |
| `/dashboard` | GET | Render the protected dashboard JSP; redirects to login without a session (optional; the normal sign-in flow opens the portal directly) |
| `/auth/logout` | POST | Invalidate the current session |

The API provides:

- `GET /api/dashboard`
- `GET /api/students?department=All&query=`
- `GET` and `POST /api/students`
- `GET`, `PUT`, and `DELETE /api/students/{studentId}`
- `GET /api/courses`
- `GET`, `POST`, `PUT`, and `DELETE /api/announcements` (writes require an administrator session and CSRF token)
- `POST /api/assistant/chat` (send the student's ID in the `X-Student-Id` header)

The Servlet API stores student and announcement records in dedicated SQLite tables and
persists the remaining portal sections in the same database. Changes are saved immediately;
the server uses database transactions for structured record updates. Back up
`backend-servlet\data\aurelius.db` regularly. Existing JSON files are imported on the first
startup when the database has no records.
