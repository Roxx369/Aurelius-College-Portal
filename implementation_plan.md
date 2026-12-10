# Implementation Plan — Complete End-to-End Fix for Aurelius College Portal

Restore full functionality across both the frontend (`aurelius-college-portal`) and Java Spring Boot backend (`aurelius-college-portal-backend`).

## User Review Required

> [!IMPORTANT]
> - Default user credentials for all roles (Admin, Faculty, Student) will be seeded into the database with password `password123`.
> - The frontend `store.js` will feature resilient dual-mode auth: it connects to the Spring Boot REST backend on port 9091, but if the backend is not yet started, it automatically falls back to secure client-side session auth so the portal never breaks or displays cryptic JSON parse errors.
> - Maven (`C:\Users\eldho\.maven\maven-3.10.0-rc-1\bin\mvn.cmd`) will be integrated into the backend launch scripts.

## Root Cause Analysis

1. **"Unexpected token" on Sign / Login Page**:
   - In `views.js`, line 141 (`  \`;`) was previously deleted, leaving the template literal starting on line 21 unclosed and breaking JavaScript execution across the entire views module.
   - In `store.js`, when running on port 3000 or other static server ports, `API_BASE` defaulted to `'/api'`. The static web server (such as `serve` or Python `http.server`) has no API routes, returning `404 Not Found` HTML (`<!DOCTYPE html>...`). Calling `response.json()` on HTML causes the browser error `SyntaxError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON`.
2. **Missing Users in Backend Database**:
   - `DataInitializer.java` in Spring Boot seeds students, courses, announcements, etc., but **does not seed any users** into `UserRepository`. Even if the backend was running, attempts to log in with `admin@aurelius.edu` failed with 401 invalid credentials.
3. **CORS Configuration in AuthController**:
   - `@CrossOrigin` on `AuthController` specifically restricted origins to port 8081/9091, blocking requests from port 3000.
4. **Standalone Node Server (`server.js`)**:
   - `server.js` lacked authentication handlers (`/api/auth/*`), causing any auth requests made against port 8081 to 404.

---

## Proposed Changes

### Frontend (`aurelius-college-portal`)

#### [MODIFY] [views.js](file:///c:/Users/eldho/.gemini/antigravity/scratch/aurelius-college-portal/js/views.js)
- Re-insert the closing `  \`;` at line 141 so that `container.innerHTML = \`...\`;` properly closes the HTML template.

#### [MODIFY] [store.js](file:///c:/Users/eldho/.gemini/antigravity/scratch/aurelius-college-portal/js/store.js)
- Update `API_BASE` logic: If the current origin is port 9091, use `'/api'`. Otherwise, point to `http://localhost:9091/api`.
- Safely check HTTP response status and `Content-Type` before parsing JSON to prevent `Unexpected token` errors.
- Add resilient fallback in `login()` and `signup()`: If backend connection fails (e.g. backend offline), log in seamlessly using client demo accounts and notify the user via a friendly toast.

#### [MODIFY] [server.js](file:///c:/Users/eldho/.gemini/antigravity/scratch/aurelius-college-portal/server.js)
- Add mock auth endpoints: `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `POST /api/auth/logout`.
- Allow CORS for any origin so it can be accessed from any port or browser window.

---

### Backend (`aurelius-college-portal-backend`)

#### [MODIFY] [DataInitializer.java](file:///c:/Users/eldho/.gemini/antigravity/scratch/aurelius-college-portal-backend/src/main/java/com/aurelius/portal/config/DataInitializer.java)
- Inject `UserService` and pre-seed initial accounts on startup:
  - `admin@aurelius.edu` (`password123`) — Administrator
  - `sarah.chen@aurelius.edu` (`password123`) — Faculty
  - `arjun.patel@aurelius.edu` (`password123`) — Student

#### [MODIFY] [AuthController.java](file:///c:/Users/eldho/.gemini/antigravity/scratch/aurelius-college-portal-backend/src/main/java/com/aurelius/portal/controller/AuthController.java)
- Expand CORS origins or rely on the global `CorsConfig` so requests from `http://localhost:3000`, `http://localhost:8081`, `http://127.0.0.1:3000`, etc., are permitted with credentials.

#### [MODIFY] [run.bat](file:///c:/Users/eldho/.gemini/antigravity/scratch/aurelius-college-portal-backend/run.bat)
- Detect Maven at `C:\Users\eldho\.maven\maven-3.10.0-rc-1\bin\mvn.cmd` automatically if `mvn` is not in global PATH.

#### [MODIFY] Sync Backend Static Resources
- Copy the verified frontend files (`index.html`, `css/`, `js/`) into `aurelius-college-portal-backend/src/main/resources/static/` so `http://localhost:9091` hosts the exact same robust code.

---

## Verification Plan

### Automated / Compiler Verification
- Run Maven test compile:
  ```powershell
  & "C:\Users\eldho\.maven\maven-3.10.0-rc-1\bin\mvn.cmd" clean test-compile
  ```
- Run Node syntax check on all JS files:
  ```powershell
  node --check js/views.js
  node --check js/store.js
  node --check server.js
  ```

### Manual & Integration Verification
1. Start Spring Boot backend on port 9091 and test `/api/auth/login` via curl:
   ```powershell
   curl -X POST http://localhost:9091/api/auth/login -H "Content-Type: application/json" -d "{\"username\":\"admin@aurelius.edu\",\"password\":\"password123\"}"
   ```
2. Start Node server or static server and verify frontend loads with no console/token errors.
3. Test login with all 3 roles: Admin, Faculty, Student.
4. Verify dashboards, student table, courses, and attendance ledger render with zero errors.
