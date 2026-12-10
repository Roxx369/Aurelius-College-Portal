/* ==========================================================================
   AURELIUS COLLEGE PORTAL — VIEW RENDERERS (MULTI-ROLE & AUTHENTICATION)
   ========================================================================== */

import { store } from './store.js?v=20261112-4';
import {
  renderEnrollmentTrend,
  renderGradeDistribution,
  renderDepartmentAttendance,
  renderWeeklyAttendance
} from './charts.js';
import { showToast, openModal, exportToCSV } from './components.js';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function formatScheduleTime(value) {
  const schedule = String(value ?? '');
  if (schedule.length > 128 || /[\u0000-\u001f\u007f-\u009f\ufffd]/.test(schedule)) {
    return 'Time unavailable';
  }

  return schedule.replace(/[–—]/g, ' - ')
    .replace(/\b(\d{1,2}):([0-5]\d)(?:\s*([ap])\.?m\.?)?\b/gi, (match, hourText, minute, meridiem) => {
      let hour = Number(hourText);
      if (meridiem) {
        if (hour < 1 || hour > 12) return match;
        if (meridiem.toLowerCase() === 'p') hour = (hour % 12) + 12;
        else hour %= 12;
      } else if (hour > 23) {
        return match;
      }

      return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
    });
}

/* ==========================================================================
   0. AUTHENTICATION VIEW (LOGIN / SIGNUP)
   ========================================================================== */
export function renderAuthView() {
  const container = document.getElementById('view-auth');
  if (!container) return;

  container.innerHTML = `
    <div class="auth-page-container">
      <div class="auth-card">
        <!-- Auth Header -->
        <div class="auth-header">
          <div class="auth-logo-badge">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
          </div>
          <h1 class="auth-title">Aurelius Portal</h1>
          <p class="auth-subtitle">Academic Management & Information System</p>
        </div>


        <!-- Sign In vs Sign Up Tabs -->
        <div class="auth-tabs">
          <button class="auth-tab-btn active" id="tab-btn-login">Sign In</button>
          <button class="auth-tab-btn" id="tab-btn-signup">Create Account</button>
        </div>

        <!-- LOGIN FORM -->
        <form id="auth-login-form" style="display: flex; flex-direction: column; gap: 14px;">
          <!-- Role Selector -->
          <div class="form-group">
            <label class="form-label">Select Your Role</label>
            <div class="role-selector-grid">
              <div class="role-select-card active" data-role="admin">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a6 6 0 0 1 12 0v2"/></svg>
                <span>Admin</span>
              </div>
              <div class="role-select-card" data-role="faculty">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                <span>Faculty</span>
              </div>
              <div class="role-select-card" data-role="student">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                <span>Student</span>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="login-email">Institutional Email / ID</label>
            <input type="email" class="form-input" id="login-email" required placeholder="admin@aurelius.edu" value="admin@aurelius.edu" />
          </div>

          <div class="form-group">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <label class="form-label" for="login-password">Password</label>
              <a href="#" style="font-size: 0.75rem; color: var(--brand-gold-light);" id="forgot-password-link">Forgot?</a>
            </div>
            <input type="password" class="form-input" id="login-password" required placeholder="••••••••" value="password123" />
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.78rem;">
            <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
              <input type="checkbox" checked /> Remember session
            </label>
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%; padding: 10px; margin-top: 4px;">
            Sign In to Portal
          </button>
        </form>

        <!-- SIGN UP FORM (Hidden by default) -->
        <form id="auth-signup-form" style="display: none; flex-direction: column; gap: 14px;">
          <div class="form-group">
            <label class="form-label">Account Role</label>
            <div class="role-selector-grid">
              <div class="role-select-card active" data-signup-role="student">
                <span>🎒 Student</span>
              </div>
              <div class="role-select-card" data-signup-role="faculty">
                <span>🎓 Faculty</span>
              </div>
              <div class="role-select-card" data-signup-role="admin">
                <span>👑 Admin</span>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="signup-name">Full Name</label>
            <input type="text" class="form-input" id="signup-name" required placeholder="e.g. David Miller" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="signup-email">Institutional Email</label>
              <input type="email" class="form-input" id="signup-email" required placeholder="name@aurelius.edu" />
            </div>
            <div class="form-group">
              <label class="form-label" for="signup-dept">Department</label>
              <select class="form-select" id="signup-dept" required>
                <option value="Computer Science">Computer Science</option>
                <option value="Engineering">Engineering</option>
                <option value="Business">Business</option>
                <option value="Sciences">Sciences</option>
                <option value="Medicine">Medicine</option>
                <option value="Humanities">Humanities</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="signup-password">Create Password</label>
            <input type="password" class="form-input" id="signup-password" required placeholder="Minimum 8 characters" minlength="6" />
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%; padding: 10px; margin-top: 4px;">
            Register Account
          </button>
        </form>

        <p style="margin: 18px 0 0; text-align: center; font-size: 0.78rem; color: var(--text-muted);">
          Need server-validated sign-in?
          <a href="/auth/login" style="color: var(--brand-gold-light);">Use Servlet login</a>
          or <a href="/auth/register" style="color: var(--brand-gold-light);">create an account</a>.
        </p>

      </div>
    </div>
  `;

  // Handle Tab Switch (Sign In vs Create Account)
  const tabLogin = container.querySelector('#tab-btn-login');
  const tabSignup = container.querySelector('#tab-btn-signup');
  const formLogin = container.querySelector('#auth-login-form');
  const formSignup = container.querySelector('#auth-signup-form');

  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
    formLogin.style.display = 'flex';
    formSignup.style.display = 'none';
  });

  tabSignup.addEventListener('click', () => {
    tabSignup.classList.add('active');
    tabLogin.classList.remove('active');
    formSignup.style.display = 'flex';
    formLogin.style.display = 'none';
  });

  // Handle Role Selector in Login Form
  let selectedLoginRole = 'admin';
  const roleCards = container.querySelectorAll('.role-select-card[data-role]');
  const loginEmailInput = container.querySelector('#login-email');

  roleCards.forEach(card => {
    card.addEventListener('click', () => {
      roleCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      selectedLoginRole = card.getAttribute('data-role');
      if (selectedLoginRole === 'admin') loginEmailInput.value = 'admin@aurelius.edu';
      else if (selectedLoginRole === 'faculty') loginEmailInput.value = 'sarah.chen@aurelius.edu';
      else loginEmailInput.value = 'arjun.patel@aurelius.edu';
    });
  });

  // Handle Login Form Submit
  formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = loginEmailInput.value;
    store.login(selectedLoginRole, email);
    showToast(`Welcome back, ${store.getCurrentUser().name}!`, 'success');
    window.onAuthSuccess();
  });

  // Handle Signup Form Submit
  let selectedSignupRole = 'student';
  const signupRoleCards = container.querySelectorAll('.role-select-card[data-signup-role]');
  signupRoleCards.forEach(card => {
    card.addEventListener('click', () => {
      signupRoleCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      selectedSignupRole = card.getAttribute('data-signup-role');
    });
  });

  formSignup.addEventListener('submit', (e) => {
    e.preventDefault();
    const userData = {
      name: container.querySelector('#signup-name').value,
      email: container.querySelector('#signup-email').value,
      department: container.querySelector('#signup-dept').value,
      role: selectedSignupRole
    };
    store.signup(userData);
    showToast(`Account created for ${userData.name}!`, 'success');
    window.onAuthSuccess();
  });

  container.querySelector('#forgot-password-link').addEventListener('click', (e) => {
    e.preventDefault();
    showToast('Password reset link sent to your institutional email', 'info');
  });
}

/* ==========================================================================
   1. STUDENT PORTAL VIEWS
   ========================================================================== */
export function renderStudentDashboardView() {
  const container = document.getElementById('view-student-dashboard');
  if (!container) return;

  const user = store.getCurrentUser();
  const studentData = store.state.studentPortal;

  container.innerHTML = `
    <!-- Student Top 4 KPI Cards -->
    <div class="kpi-grid">
      <!-- Cumulative GPA -->
      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box gold">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
          </div>
          <span class="trend-pill positive">Dean's List</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">${user.gpa || '3.87'}</div>
          <div class="kpi-label">Cumulative GPA · Major Rank #4</div>
        </div>
      </div>

      <!-- Attendance Rate -->
      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box teal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <span class="trend-pill positive">Good Standing</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">${user.attendance || 94}%</div>
          <div class="kpi-label">Overall Term Attendance</div>
        </div>
      </div>

      <!-- Enrolled Courses -->
      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box blue">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          </div>
          <span class="trend-pill neutral">15 Credits</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">${studentData.courses.length}</div>
          <div class="kpi-label">Enrolled Courses (Spring 2026)</div>
        </div>
      </div>

      <!-- Degree Progress -->
      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box purple">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
          </div>
          <span class="trend-pill positive">65% Done</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">${user.creditsCompleted || 78} / 120</div>
          <div class="kpi-label">Degree Credits Completed</div>
        </div>
      </div>
    </div>

    <!-- Student Middle Section: Enrolled Courses & Upcoming Deadlines -->
    <div class="dashboard-grid-2col">
      <!-- Enrolled Courses -->
      <div class="card">
        <div class="dashboard-card-header">
          <div>
            <h2 class="card-title">My Registered Courses</h2>
            <p class="card-subtitle">Current Term · Spring 2026</p>
          </div>
          <button class="btn btn-subtle" onclick="window.navigateToView('student-courses')">View All</button>
        </div>

        <div style="display: flex; flex-direction: column; gap: 12px;">
          ${studentData.courses.map(c => `
            <div style="padding: 12px 14px; background: var(--bg-pill); border-radius: var(--radius-md); border: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between;">
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="course-code">${c.code}</span>
                  <strong style="color: var(--text-heading); font-size: 0.92rem;">${c.title}</strong>
                </div>
                <span style="font-size: 0.78rem; color: var(--text-muted);">${c.instructor} · 🕒 ${formatScheduleTime(c.schedule)} · 📍 ${c.room}</span>
              </div>
              <div style="text-align: right;">
                <span class="badge badge-status-good" style="margin-bottom: 2px;">Att: ${c.attendance}</span>
                <div style="font-family: var(--font-mono); font-size: 0.8rem; font-weight: 700; color: var(--brand-gold-light);">Grade: ${c.grade}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Upcoming Deadlines & Tasks -->
      <div class="card">
        <div class="dashboard-card-header">
          <div>
            <h2 class="card-title">Upcoming Deadlines</h2>
            <p class="card-subtitle">Assignments, Projects & Exams</p>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 12px;">
          ${studentData.upcomingDeadlines.map(d => `
            <div style="padding: 12px 14px; background: var(--bg-pill); border-radius: var(--radius-md); border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 4px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span class="badge ${d.type === 'Exam' ? 'badge-priority-high' : 'badge-category'}">${d.type}</span>
                <span class="announcement-date" style="color: var(--brand-gold-light); font-weight: 600;">Due ${d.dueDate}</span>
              </div>
              <div style="font-weight: 600; color: var(--text-heading); font-size: 0.88rem;">${d.title}</div>
              <span style="font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono);">${d.course}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderStudentCoursesView() {
  const container = document.getElementById('view-student-courses');
  if (!container) return;

  const studentData = store.state.studentPortal;

  container.innerHTML = `
    <div class="courses-grid">
      ${studentData.courses.map(c => `
        <div class="course-card">
          <div>
            <div class="course-card-top">
              <span class="course-code">${c.code}</span>
              <span class="badge-credit">4 cr</span>
            </div>
            <h3 class="course-title">${c.title}</h3>
            <div class="course-meta-list">
              <div class="course-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <span>Instructor: ${c.instructor}</span>
              </div>
              <div class="course-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <span>${formatScheduleTime(c.schedule)}</span>
              </div>
              <div class="course-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>${c.room}</span>
              </div>
            </div>
          </div>
          <div class="course-card-bottom">
            <span class="badge badge-dept-cs">Current Grade: ${c.grade}</span>
            <span class="badge badge-status-good">Att: ${c.attendance}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

export function renderStudentGradesView() {
  const container = document.getElementById('view-student-grades');
  if (!container) return;

  const user = store.getCurrentUser();
  const transcript = store.state.studentPortal.transcript;

  container.innerHTML = `
    <div class="card" style="padding: 0; overflow: hidden;">
      <div style="padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-subtle);">
        <div>
          <h3 style="font-size: 1rem; font-weight: 700; color: var(--text-heading);">Unofficial Academic Transcript</h3>
          <p class="card-subtitle">${user.name} (${user.studentId || 'STU001'}) · ${user.department}</p>
        </div>
        <button class="btn btn-primary" id="download-transcript-btn" style="padding: 6px 14px; font-size: 0.82rem;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download Transcript (PDF)
        </button>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>ACADEMIC TERM</th>
            <th>COURSE CODE</th>
            <th>COURSE TITLE</th>
            <th>CREDITS</th>
            <th>LETTER GRADE</th>
            <th>GRADE POINTS</th>
          </tr>
        </thead>
        <tbody>
          ${transcript.map(t => `
            <tr>
              <td style="color: var(--brand-gold-light); font-weight: 600;">${t.term}</td>
              <td class="course-code">${t.code}</td>
              <td>${t.name}</td>
              <td class="mono-text">${t.credits}</td>
              <td><span class="badge badge-status-good">${t.grade}</span></td>
              <td class="gpa-cell">${t.gpa.toFixed(1)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  container.querySelector('#download-transcript-btn').addEventListener('click', () => {
    showToast('Official transcript generated and downloading...', 'success');
  });
}

/* ==========================================================================
   2. FACULTY PORTAL VIEWS
   ========================================================================== */
export function renderFacultyDashboardView() {
  const container = document.getElementById('view-faculty-dashboard');
  if (!container) return;

  const user = store.getCurrentUser();
  const facultyData = store.state.facultyPortal;

  container.innerHTML = `
    <!-- Faculty Top 4 KPI Cards -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box blue">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <span class="trend-pill neutral">Active Term</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">${user.totalStudents || 107}</div>
          <div class="kpi-label">Total Assigned Students</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box gold">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          </div>
          <span class="trend-pill positive">3 Courses</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">${facultyData.classes.length}</div>
          <div class="kpi-label">Teaching Course Sections</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box teal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <span class="trend-pill positive">High</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">${user.avgClassAttendance || '91.4%'}</div>
          <div class="kpi-label">Class Average Attendance Rate</div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-header">
          <div class="kpi-icon-box purple">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <span class="trend-pill neutral">Due Aug 20</span>
        </div>
        <div class="kpi-body">
          <div class="kpi-value tabular-nums">2 Rosters</div>
          <div class="kpi-label">Pending Mid-Term Submissions</div>
        </div>
      </div>
    </div>

    <!-- Faculty Middle Section -->
    <div class="dashboard-grid-2col">
      <!-- My Teaching Sections -->
      <div class="card">
        <div class="dashboard-card-header">
          <div>
            <h2 class="card-title">My Teaching Sections</h2>
            <p class="card-subtitle">Spring 2026 Teaching Schedule</p>
          </div>
          <button class="btn btn-primary" onclick="window.navigateToView('faculty-attendance')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/></svg>
            Take Live Attendance
          </button>
        </div>

        <div class="faculty-class-list">
          ${facultyData.classes.map(c => `
            <div class="faculty-class-card">
              <div class="faculty-class-main">
                <div class="faculty-class-heading">
                  <span class="course-code">${c.code}</span>
                  <strong style="color: var(--text-heading); font-size: 0.92rem;">${c.title}</strong>
                </div>
                <div class="faculty-class-details">
                  <span>${c.enrolled} enrolled</span>
                  <span class="faculty-class-time">${formatScheduleTime(c.schedule)}</span>
                  <span>${c.room}</span>
                </div>
              </div>
              <div class="faculty-class-attendance">
                <span class="badge badge-status-good">Avg Att: ${c.avgAttendance}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Quick Faculty Actions -->
      <div class="card">
        <div class="dashboard-card-header">
          <div>
            <h2 class="card-title">Faculty Tasks & Deadlines</h2>
            <p class="card-subtitle">Action Items</p>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div style="padding: 12px 14px; background: var(--bg-pill); border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="badge badge-priority-high">Action Required</span>
              <span class="announcement-date">Due Friday</span>
            </div>
            <div style="font-weight: 600; color: var(--text-heading); font-size: 0.88rem; margin-top: 4px;">Submit Mid-Semester Grades for CS401</div>
            <p style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 2px;">Grade ledger portal closes August 16 at midnight.</p>
          </div>

          <div style="padding: 12px 14px; background: var(--bg-pill); border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="badge badge-category">Advising</span>
              <span class="announcement-date">Office Hours</span>
            </div>
            <div style="font-weight: 600; color: var(--text-heading); font-size: 0.88rem; margin-top: 4px;">Student Office Hours Today</div>
            <p style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 2px;">2:00 PM – 4:00 PM in Faculty Office Wing B (Room 402).</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderFacultyAttendanceMarkerView() {
  const container = document.getElementById('view-faculty-attendance');
  if (!container) return;

  const selectedDate = store.state.facultyPortal.selectedAttendanceDate || '2026-08-14';
  const roster = store.getFacultyAttendanceRoster(selectedDate);

  container.innerHTML = `
    <div class="card" style="padding: 0; overflow: hidden;">
      <div style="padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-subtle); flex-wrap: wrap; gap: 12px;">
        <div>
          <h3 style="font-size: 1.1rem; font-weight: 700; color: var(--text-heading);">Attendance Marker — CS401 Advanced Algorithms</h3>
          <p class="card-subtitle">Editing record for <strong>${selectedDate}</strong> · Room Hall 302</p>
        </div>

        <div style="display: flex; gap: 8px;">
          <label class="form-label" for="attendance-date-input" style="align-self: center; margin: 0;">Date</label>
          <input class="form-input" id="attendance-date-input" type="date" value="${selectedDate}" max="2026-12-31" style="width: 150px; padding: 7px 9px; font-size: 0.8rem;">
          <button class="btn btn-secondary" id="mark-all-present-btn" style="font-size: 0.8rem;">
            Mark All Present
          </button>
          <button class="btn btn-primary" id="save-attendance-ledger-btn" style="font-size: 0.8rem;">
            Save Attendance Record
          </button>
        </div>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>STUDENT</th>
            <th>STUDENT ID</th>
            <th style="text-align: right;">LIVE STATUS</th>
          </tr>
        </thead>
        <tbody>
          ${roster.map(s => `
            <tr>
              <td>
                <div class="student-cell">
                  <div class="student-avatar">${escapeHtml(s.initials)}</div>
                  <span class="student-name">${escapeHtml(s.name)}</span>
                </div>
              </td>
              <td class="student-id">${escapeHtml(s.studentId)}</td>
              <td style="text-align: right;">
                <div class="attendance-toggle-group">
                  <button class="att-toggle-btn ${s.status === 'present' ? 'active-present' : ''}" data-id="${escapeHtml(s.studentId)}" data-status="present">
                    Present
                  </button>
                  <button class="att-toggle-btn ${s.status === 'late' ? 'active-late' : ''}" data-id="${escapeHtml(s.studentId)}" data-status="late">
                    Late
                  </button>
                  <button class="att-toggle-btn ${s.status === 'absent' ? 'active-absent' : ''}" data-id="${escapeHtml(s.studentId)}" data-status="absent">
                    Absent
                  </button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  container.querySelector('#attendance-date-input').addEventListener('change', event => {
    store.state.facultyPortal.selectedAttendanceDate = event.target.value || selectedDate;
    store.saveState();
    renderFacultyAttendanceMarkerView();
  });

  // Toggle button clicks
  container.querySelectorAll('.att-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-id');
      const status = btn.getAttribute('data-status');
      store.markLiveAttendance(studentId, status, selectedDate);
      renderFacultyAttendanceMarkerView();
    });
  });

  // Mark all present
  container.querySelector('#mark-all-present-btn').addEventListener('click', () => {
    roster.forEach(s => store.markLiveAttendance(s.studentId, 'present', selectedDate));
    showToast('All students marked as Present', 'success');
    renderFacultyAttendanceMarkerView();
  });

  // Save attendance
  container.querySelector('#save-attendance-ledger-btn').addEventListener('click', () => {
    store.saveFacultyAttendance(selectedDate);
    showToast(`Attendance for ${selectedDate} recorded successfully`, 'success');
  });
}

export function renderFacultyGradesView() {
  const container = document.getElementById('view-faculty-grades');
  if (!container) return;

  const roster = store.state.students.filter(s => s.department === 'Computer Science');

  container.innerHTML = `
    <div class="card" style="padding: 0; overflow: hidden;">
      <div style="padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-subtle);">
        <div>
          <h3 style="font-size: 1.05rem; font-weight: 700; color: var(--text-heading);">Grade Entry Ledger — CS401 Advanced Algorithms</h3>
          <p class="card-subtitle">Mid-Term Grade Submission Period</p>
        </div>
        <button class="btn btn-primary" id="submit-grades-roster-btn" style="font-size: 0.8rem;">
          Submit Grades to Registrar
        </button>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>STUDENT</th>
            <th>STUDENT ID</th>
            <th>ATTENDANCE</th>
            <th>MID-TERM GRADE</th>
            <th>ACADEMIC REMARKS</th>
          </tr>
        </thead>
        <tbody>
          ${roster.map(s => `
            <tr>
              <td>
                <div class="student-cell">
                  <div class="student-avatar">${escapeHtml(s.initials)}</div>
                  <span class="student-name">${escapeHtml(s.name)}</span>
                </div>
              </td>
              <td class="student-id">${escapeHtml(s.studentId)}</td>
              <td class="attendance-rate-cell good">${escapeHtml(s.attendance)}%</td>
              <td>
                <select class="form-select" style="width: 80px; padding: 4px 8px; font-size: 0.82rem;">
                  <option selected>${parseFloat(s.gpa) >= 3.8 ? 'A' : parseFloat(s.gpa) >= 3.4 ? 'B+' : 'B'}</option>
                  <option>A</option>
                  <option>A-</option>
                  <option>B+</option>
                  <option>B</option>
                  <option>C</option>
                  <option>D</option>
                  <option>F</option>
                </select>
              </td>
              <td>
                <input type="text" class="form-input" style="padding: 4px 8px; font-size: 0.8rem;" placeholder="Optional remarks..." value="${parseFloat(s.gpa) >= 3.8 ? 'Excellent comprehension' : 'Satisfactory'}" />
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  container.querySelector('#submit-grades-roster-btn').addEventListener('click', () => {
    showToast('CS401 grades roster successfully approved & submitted!', 'success');
  });
}

/* ==========================================================================
   3. ADMINISTRATOR PORTAL VIEWS (EXISTING FIGMA VIEWS)
   ========================================================================== */
export function renderDashboardView() {
  const container = document.getElementById('view-dashboard');
  if (!container) return;

  const state = store.state;

  container.innerHTML = `
    <!-- Top 4 Metric KPI Cards -->
    <div class="kpi-grid">
      ${state.dashboardKPIs.map(kpi => {
        let iconSvg = '';
        if (kpi.icon === 'users') {
          iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
        } else if (kpi.icon === 'book') {
          iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
        } else if (kpi.icon === 'user-check') {
          iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>`;
        } else {
          iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>`;
        }

        return `
          <div class="kpi-card" id="kpi-${kpi.id}">
            <div class="kpi-header">
              <div class="kpi-icon-box ${kpi.theme}">
                ${iconSvg}
              </div>
              <span class="trend-pill positive">${kpi.trend}</span>
            </div>
            <div class="kpi-body">
              <div class="kpi-value tabular-nums">${kpi.value}</div>
              <div class="kpi-label">${kpi.label}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Middle Row: Enrollment Trend & Grade Distribution -->
    <div class="dashboard-grid-2col">
      <div class="card">
        <div class="dashboard-card-header">
          <div>
            <h2 class="card-title">Enrollment Trend</h2>
            <p class="card-subtitle">Students & courses · Aug 2025 – Jan 2026</p>
          </div>
        </div>
        <div class="enrollment-chart-container" id="enrollment-chart-target"></div>
      </div>

      <div class="card">
        <div class="dashboard-card-header">
          <div>
            <h2 class="card-title">Grade Distribution</h2>
            <p class="card-subtitle">All departments · current semester</p>
          </div>
        </div>
        <div class="grade-donut-container" id="grade-donut-target"></div>
      </div>
    </div>

    <!-- Bottom Row: Department Attendance & Recent Announcements -->
    <div class="dashboard-grid-2col">
      <div class="card">
        <div class="dashboard-card-header">
          <div>
            <h2 class="card-title">Department Attendance</h2>
            <p class="card-subtitle">Attendance rate by department</p>
          </div>
        </div>
        <div id="dept-attendance-target"></div>
      </div>

      <div class="card">
        <div class="dashboard-card-header">
          <h2 class="card-title">Recent Announcements</h2>
          <span class="badge" style="background: rgba(245, 158, 11, 0.15); color: var(--brand-gold-light); border: 1px solid var(--brand-gold-border); cursor: pointer;" id="dash-new-ann-btn">
            + new
          </span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 14px;">
          ${state.announcements.slice(0, 3).map(ann => `
            <div style="display: flex; flex-direction: column; gap: 4px; padding-bottom: 12px; border-bottom: 1px solid var(--border-subtle); cursor: pointer;" class="dash-ann-item" data-id="${ann.id}">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="badge ${ann.priority === 'high' ? 'badge-priority-high' : 'badge-priority-medium'}">${escapeHtml(ann.priority)}</span>
                <span class="announcement-date">${escapeHtml(ann.date)}</span>
              </div>
              <div style="font-size: 0.88rem; font-weight: 600; color: var(--text-heading);">${escapeHtml(ann.title)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  renderEnrollmentTrend(document.getElementById('enrollment-chart-target'), state.enrollmentTrend);
  renderGradeDistribution(document.getElementById('grade-donut-target'), state.gradeDistribution);
  renderDepartmentAttendance(document.getElementById('dept-attendance-target'), state.departmentAttendance);

  const newAnnBtn = document.getElementById('dash-new-ann-btn');
  if (newAnnBtn) {
    newAnnBtn.addEventListener('click', () => openModal('modal-add-announcement'));
  }

  container.querySelectorAll('.dash-ann-item').forEach(item => {
    item.addEventListener('click', () => window.navigateToView('announcements'));
  });
}

export function renderCoursesView() {
  const container = document.getElementById('view-courses');
  if (!container) return;

  const state = store.state;
  const departments = ['All', 'Computer Science', 'Engineering', 'Business', 'Sciences', 'Humanities', 'Medicine'];

  container.innerHTML = `
    <div class="table-toolbar">
      <div class="table-search-box">
        <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="text" id="course-search-input" placeholder="Search courses, instructors, departments..." />
      </div>

      <div class="table-toolbar-actions">
        <button class="btn btn-primary" id="open-add-course-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Course
        </button>
      </div>
    </div>

    <div class="courses-grid">
      ${state.courses.map(c => `
        <div class="course-card">
          <div>
            <div class="course-card-top">
              <span class="course-code">${c.code}</span>
              <span class="badge-credit">${c.credits}</span>
            </div>
            <h3 class="course-title">${c.title}</h3>
            <div class="course-meta-list">
              <div class="course-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <span>${c.instructor}</span>
              </div>
              <div class="course-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                <span>${c.enrolled} enrolled</span>
              </div>
              <div class="course-meta-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <span>${formatScheduleTime(c.schedule)}</span>
              </div>
            </div>
          </div>
          <div class="course-card-bottom">
            <span class="badge ${c.badgeClass}">${c.department}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  const addBtn = container.querySelector('#open-add-course-btn');
  if (addBtn) addBtn.addEventListener('click', () => openModal('modal-add-course'));
}

export function renderStudentsView() {
  const container = document.getElementById('view-students');
  if (!container) return;

  const state = store.state;

  container.innerHTML = `
    <div class="table-toolbar">
      <div class="table-search-box">
        <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="text" id="student-search-input" placeholder="Search by name, ID, department..." />
      </div>

      <div class="table-toolbar-actions">
        <button class="btn btn-secondary" id="export-students-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export
        </button>
        <button class="btn btn-primary" id="open-add-student-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Student
        </button>
      </div>
    </div>

    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>STUDENT</th>
            <th>DEPARTMENT</th>
            <th>YEAR</th>
            <th>GPA</th>
            <th>ATTENDANCE</th>
            <th>STATUS</th>
            <th style="text-align: right;">ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          ${state.students.map(s => `
            <tr>
              <td>
                <div class="student-cell">
                  <div class="student-avatar">${escapeHtml(s.initials)}</div>
                  <div class="student-info">
                    <span class="student-name">${escapeHtml(s.name)}</span>
                    <span class="student-id">${escapeHtml(s.studentId)}</span>
                  </div>
                </div>
              </td>
              <td>${escapeHtml(s.department)}</td>
              <td>${escapeHtml(s.year)}</td>
              <td class="gpa-cell">${escapeHtml(s.gpa)}</td>
              <td class="attendance-rate-cell good">${escapeHtml(s.attendance)}%</td>
              <td>
                <span class="badge ${s.status === 'active' ? 'badge-status-active' : s.status === 'warning' ? 'badge-status-warning' : 'badge-status-risk'}">
                  ${escapeHtml(s.status)}
                </span>
              </td>
              <td style="text-align: right;">
                <button class="btn-icon-only" data-edit-student="${escapeHtml(s.studentId)}" aria-label="Edit ${escapeHtml(s.name)}" title="Edit student">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  container.querySelectorAll('tbody tr').forEach((row, index) => {
    const student = state.students[index];
    const actionCell = row.lastElementChild;
    if (!student || !actionCell) return;
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-icon-only';
    deleteButton.dataset.deleteStudent = student.studentId;
    deleteButton.setAttribute('aria-label', `Delete ${student.name}`);
    deleteButton.title = 'Delete student';
    deleteButton.textContent = '×';
    actionCell.append(deleteButton);
  });

  container.querySelector('#open-add-student-btn').addEventListener('click', () => openModal('modal-add-student'));
  container.querySelector('#export-students-btn').addEventListener('click', () => {
    const headers = ['Student ID', 'Name', 'Department', 'Year', 'GPA', 'Attendance Rate', 'Status'];
    const rows = state.students.map(s => [s.studentId, s.name, s.department, s.year, s.gpa, `${s.attendance}%`, s.status]);
    exportToCSV('aurelius-students-roster', headers, rows);
  });
}

export function renderAttendanceView() {
  const container = document.getElementById('view-attendance');
  if (!container) return;

  const state = store.state;
  const coursePills = ['CS401', 'ENG301', 'BUS201', 'PHY201', 'HUM101', 'MED401'];
  const courseData = state.attendanceOverview.courseDetails['CS401'];

  container.innerHTML = `
    <div class="attendance-overview-grid">
      <div class="attendance-stats-card">
        <div class="attendance-stats-header">
          <h2 class="card-title">${courseData.title}</h2>
          <p class="card-subtitle">${courseData.code} · ${courseData.instructor}</p>
        </div>

        <div class="attendance-metrics-list">
          <div class="attendance-metric-row">
            <div>
              <div class="attendance-metric-label">Classes Conducted</div>
              <div class="attendance-metric-sublabel">this semester</div>
            </div>
            <div class="attendance-metric-value">${courseData.classesConducted}</div>
          </div>
          <div class="attendance-metric-row">
            <div>
              <div class="attendance-metric-label">Avg. Attendance</div>
              <div class="attendance-metric-sublabel">above dept. average</div>
            </div>
            <div class="attendance-metric-value">${courseData.avgAttendance}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="dashboard-card-header">
          <h2 class="card-title">Weekly Attendance</h2>
        </div>
        <div class="weekly-attendance-chart-container" id="weekly-attendance-target"></div>
      </div>
    </div>
  `;

  renderWeeklyAttendance(document.getElementById('weekly-attendance-target'), courseData.weeklyData);
}

let activeAnnouncementCategory = 'All';

export function renderAnnouncementsView() {
  const container = document.getElementById('view-announcements');
  if (!container) return;

  const state = store.state;
  const categories = ['All', 'Examinations', 'Facilities', 'Events', 'Financial', 'Infrastructure'];
  const canManageAnnouncements = store.getCurrentUser()?.role === 'admin';

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;">
      <div class="filter-pills-bar">
        ${categories.map(cat => `
          <button class="filter-pill ${cat === activeAnnouncementCategory ? 'active' : ''}"
            data-announcement-category="${cat}" aria-pressed="${cat === activeAnnouncementCategory}">
            ${cat}
          </button>
        `).join('')}
      </div>
      ${canManageAnnouncements ? `<button class="btn btn-primary" id="open-new-ann-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        New Announcement
      </button>` : ''}
    </div>

    <div class="announcements-feed" aria-live="polite">
      ${renderAnnouncementCards(state.announcements, activeAnnouncementCategory, canManageAnnouncements)}
    </div>
  `;

  container.querySelectorAll('[data-announcement-category]').forEach(button => {
    button.addEventListener('click', () => {
      activeAnnouncementCategory = button.dataset.announcementCategory;
      container.querySelectorAll('[data-announcement-category]').forEach(pill => {
        const isActive = pill.dataset.announcementCategory === activeAnnouncementCategory;
        pill.classList.toggle('active', isActive);
        pill.setAttribute('aria-pressed', String(isActive));
      });
      const feed = container.querySelector('.announcements-feed');
      if (feed) {
        feed.innerHTML = renderAnnouncementCards(
          state.announcements, activeAnnouncementCategory, canManageAnnouncements);
      }
    });
  });

  const addBtn = container.querySelector('#open-new-ann-btn');
  if (addBtn) addBtn.addEventListener('click', () => openModal('modal-add-announcement'));
}

function renderAnnouncementCards(announcements, category, canManage) {
  const filteredAnnouncements = category === 'All'
    ? announcements
    : announcements.filter(announcement =>
      String(announcement.category || '').trim().toLocaleLowerCase()
        === category.trim().toLocaleLowerCase());
  if (!filteredAnnouncements.length) {
    return `<p class="announcement-empty-state">No announcements in ${category === 'All' ? 'this feed' : category}.</p>`;
  }
  return filteredAnnouncements.map(ann => `
        <div class="announcement-card ${ann.priority === 'high' ? 'priority-high' : ''}">
          <div class="announcement-card-meta">
            <span class="badge ${ann.priority === 'high' ? 'badge-priority-high' : 'badge-priority-medium'}">${escapeHtml(ann.priority)}</span>
            <span class="badge badge-category">${escapeHtml(ann.category)}</span>
            <span class="announcement-date">${escapeHtml(ann.date)}</span>
          </div>
          <h2 class="announcement-card-title">${escapeHtml(ann.title)}</h2>
          <p class="announcement-card-body">${escapeHtml(ann.content)}</p>
          <div class="announcement-card-footer">
            <span class="announcement-author">By <strong>${escapeHtml(ann.author)}</strong></span>
            ${canManage ? `<div class="announcement-actions">
              <button class="btn btn-secondary" data-edit-announcement="${escapeHtml(ann.id)}">Edit</button>
              <button class="btn btn-secondary" data-delete-announcement="${escapeHtml(ann.id)}">Delete</button>
            </div>` : ''}
          </div>
        </div>
      `).join('');
}

export function renderGradesView() {
  const container = document.getElementById('view-grades');
  if (!container) return;
  container.innerHTML = `<div class="card"><h2 class="card-title">Institutional Academic Records</h2><p class="card-subtitle">Registrar Grade Ledger</p></div>`;
}

export function renderScheduleView() {
  const container = document.getElementById('view-schedule');
  if (!container) return;
  const state = store.state;
  container.innerHTML = `
    <div class="card schedule-card">
      <div class="schedule-table-scroll">
        <table class="data-table schedule-table">
          <thead>
            <tr><th>DAY</th><th>TIME</th><th>COURSE</th><th>ROOM</th><th>INSTRUCTOR</th></tr>
          </thead>
          <tbody>
            ${state.schedule.map(s => `<tr><td style="color: var(--brand-gold-light); font-weight: 600;">${s.day}</td><td class="schedule-time">${formatScheduleTime(s.time)}</td><td>${s.code} - ${s.name}</td><td>${s.room}</td><td>${s.instructor}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
