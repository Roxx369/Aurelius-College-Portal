/* ==========================================================================
   AURELIUS COLLEGE PORTAL — APPLICATION STORE & STATE
   ========================================================================== */

import { INITIAL_DATA } from './data.js?v=20261112-4';

const STORAGE_KEY = 'aurelius_portal_state_v1';
const THEME_KEY = 'aurelius_portal_theme';
const AUTH_KEY = 'aurelius_portal_auth_user';

function repairCorruptedText(value, defaults) {
  if (typeof value === 'string') {
    return typeof defaults === 'string'
        && /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ufffd]/.test(value)
      ? defaults
      : value;
  }
  if (!value || typeof value !== 'object' || !defaults || typeof defaults !== 'object') {
    return value;
  }

  let repairedCount = 0;
  for (const key of Object.keys(value)) {
    const current = value[key];
    const fallback = defaults[key];
    if (typeof current === 'string') {
      const repaired = repairCorruptedText(current, fallback);
      if (repaired !== current) {
        value[key] = repaired;
        repairedCount += 1;
      }
    } else if (current && typeof current === 'object') {
      repairedCount += repairCorruptedText(current, fallback);
    }
  }
  return repairedCount;
}

class AppStore {
  constructor() {
    this.listeners = new Set();
    this.state = this.loadState();
    this.theme = localStorage.getItem(THEME_KEY) || 'dark';
    this.currentUser = this.loadAuthUser();
    this.isServerSession = false;
    this.sessionCsrfToken = '';
    this.serverStateReady = false;
    this.serverStateWrites = Promise.resolve();
    this.applyTheme(this.theme);
  }

  setServerSession(user, csrfToken) {
    const role = ['admin', 'faculty', 'student'].includes(user.role) ? user.role : 'student';
    const demoUser = this.state.demoAccounts[role];
    const initials = user.name
      ? user.name.split(/\s+/).filter(Boolean).map(part => part[0]).join('').substring(0, 2).toUpperCase()
      : 'US';
    this.currentUser = {
      ...demoUser,
      id: user.username || user.email,
      username: user.username || user.email,
      email: user.email,
      name: user.name,
      role,
      initials,
      department: user.department || demoUser.department
    };
    this.isServerSession = true;
    this.sessionCsrfToken = csrfToken;
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(this.currentUser));
    } catch (error) {
      console.warn('Failed to persist session profile', error);
    }
    this.notify();
    return this.currentUser;
  }

  async requestApi(path, { method = 'GET', body } = {}) {
    if (!this.isServerSession) {
      throw new Error('A signed-in server session is required for this operation.');
    }
    const headers = {};
    const options = { method, credentials: 'same-origin', headers };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    if (method !== 'GET') {
      headers['X-CSRF-Token'] = this.sessionCsrfToken;
    }

    const response = await fetch(`/api${path}`, options);
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error(`The portal API returned an invalid response (${response.status}).`);
    }
    if (!response.ok || !payload.success) {
      throw new Error(payload.message || `The portal request failed (${response.status}).`);
    }
    return payload;
  }

  async loadServerPortalData() {
    const storedState = await this.requestApi('/portal-state');
    if (storedState.data.initialized) {
      this.state = {
        ...JSON.parse(JSON.stringify(INITIAL_DATA)),
        ...storedState.data.state,
        ...storedState.data.userState
      };
    } else {
      this.state = {
        ...this.loadState(),
        ...(storedState.data.userState || {})
      };
    }

    const repairedFields = repairCorruptedText(this.state, INITIAL_DATA);
    if (repairedFields > 0) {
      console.warn(`Restored ${repairedFields} corrupted portal text value(s) to their defaults.`);
    }
    if (!storedState.data.initialized && this.currentUser.role !== 'student') {
      await this.requestApi('/portal-state', { method: 'PUT', body: this.state });
    }
    this.serverStateReady = true;

    const [students, announcements] = await Promise.all([
      this.currentUser.role === 'student' ? Promise.resolve(null) : this.requestApi('/students'),
      this.requestApi('/announcements')
    ]);
    if (!Array.isArray(announcements.data)
        || (students && !Array.isArray(students.data))) {
      throw new Error('The portal API returned invalid student or announcement data.');
    }
    this.state.students = students
      ? students.data.map(student => ({
        ...student,
        id: student.studentId,
        initials: student.initials || String(student.name || '').split(/\s+/).filter(Boolean)
          .map(part => part[0]).slice(0, 2).join('').toUpperCase()
      }))
      : [];
    this.state.announcements = announcements.data;
    this.saveState();
  }

  loadAuthUser() {
    try {
      const saved = localStorage.getItem(AUTH_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to load auth user', e);
    }
    return null; // Null means unauthenticated (shows login page)
  }

  login(role, email) {
    const demoUser = this.state.demoAccounts[role] || this.state.demoAccounts['admin'];
    this.currentUser = {
      ...demoUser,
      email: email || demoUser.email
    };
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(this.currentUser));
    } catch (e) {
      console.warn(e);
    }
    this.notify();
    return this.currentUser;
  }

  signup(userData) {
    const role = userData.role || 'student';
    const initials = userData.name ? userData.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'US';
    this.currentUser = {
      id: `usr-${Date.now()}`,
      email: userData.email,
      role: role,
      name: userData.name,
      title: role === 'student' ? 'Undergraduate Student' : role === 'faculty' ? 'Instructor' : 'Administrator',
      initials: initials,
      department: userData.department || 'Computer Science',
      year: userData.year || '1st Year',
      gpa: '3.50',
      attendance: 95,
      creditsCompleted: 0,
      totalCreditsRequired: 120,
      avatarColor: role === 'faculty' ? '#1e3a8a' : role === 'student' ? '#065f46' : '#334155'
    };
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(this.currentUser));
    } catch (e) {
      console.warn(e);
    }
    this.notify();
    return this.currentUser;
  }

  logout() {
    this.currentUser = null;
    this.isServerSession = false;
    this.sessionCsrfToken = '';
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch (e) {
      console.warn(e);
    }
    this.notify();
  }

  switchRole(role) {
    return this.login(role);
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isAuthenticated() {
    return this.currentUser !== null;
  }

  getFacultyAttendanceRoster(date) {
    const portal = this.state.facultyPortal;
    if (!portal || !portal.liveAttendanceRoster) return [];
    const selectedDate = date || portal.selectedAttendanceDate || '2026-08-14';
    portal.selectedAttendanceDate = selectedDate;
    portal.attendanceHistory = portal.attendanceHistory || {};
    if (!portal.attendanceHistory[selectedDate]) {
      portal.attendanceHistory[selectedDate] = JSON.parse(JSON.stringify(portal.liveAttendanceRoster));
    }
    return portal.attendanceHistory[selectedDate];
  }

  markLiveAttendance(studentId, newStatus, date) {
    const roster = this.getFacultyAttendanceRoster(date);
    const student = roster.find(s => s.studentId === studentId);
    if (student) {
      student.status = newStatus;
      this.saveState();
    }
  }

  saveFacultyAttendance(date) {
    this.getFacultyAttendanceRoster(date);
    this.saveState();
  }

  loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load state from localStorage', e);
    }
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Failed to save state to localStorage', e);
    }
    if (this.isServerSession && this.serverStateReady) {
      const snapshot = JSON.parse(JSON.stringify(this.state));
      this.serverStateWrites = this.serverStateWrites
        .then(() => this.requestApi('/portal-state', { method: 'PUT', body: snapshot }))
        .catch(error => {
          console.error('Failed to persist portal state to SQLite', error);
          window.dispatchEvent(new CustomEvent('portal:persistence-error', {
            detail: { message: error.message || 'Portal changes could not be saved to the database.' }
          }));
        });
    }
    this.notify();
  }

  resetToDefault() {
    this.state = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.saveState();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch (err) {
        console.error('Error in store listener:', err);
      }
    }
  }

  /* ========================================================================
     THEME MANAGEMENT
     ======================================================================== */
  toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    this.applyTheme(this.theme);
    localStorage.setItem(THEME_KEY, this.theme);
    this.notify();
    return this.theme;
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  getTheme() {
    return this.theme;
  }

  /* ========================================================================
     STUDENT CRUD
     ======================================================================== */
  async addStudent(student) {
    if (this.isServerSession) {
      const payload = await this.requestApi('/students', { method: 'POST', body: student });
      const created = {
        ...payload.data,
        id: payload.data.studentId,
        initials: payload.data.initials || String(payload.data.name || '').split(/\s+/)
          .filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase()
      };
      this.state.students.unshift(created);
      const kpi = this.state.dashboardKPIs.find(item => item.id === 'students');
      if (kpi) {
        kpi.raw += 1;
        kpi.value = kpi.raw.toLocaleString();
      }
      this.saveState();
      return created;
    }
    const initials = student.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'ST';
    const newStudent = {
      ...student,
      id: student.studentId || `STU${String(this.state.students.length + 1).padStart(3, '0')}`,
      studentId: student.studentId || `STU${String(this.state.students.length + 1).padStart(3, '0')}`,
      initials,
      attendance: Number(student.attendance) || 90,
      gpa: Number(student.gpa).toFixed(2) || '3.50',
      status: student.status || 'active'
    };
    this.state.students.unshift(newStudent);
    
    // Update KPI Total Students
    const kpi = this.state.dashboardKPIs.find(k => k.id === 'students');
    if (kpi) {
      kpi.raw += 1;
      kpi.value = kpi.raw.toLocaleString();
    }

    this.saveState();
    return newStudent;
  }

  async updateStudent(studentId, updatedData) {
    if (this.isServerSession) {
      const payload = await this.requestApi(`/students/${encodeURIComponent(studentId)}`, {
        method: 'PUT',
        body: updatedData
      });
      const index = this.state.students.findIndex(student => student.studentId === studentId);
      if (index === -1) {
        throw new Error('The updated student is missing from the current roster. Reload the page.');
      }
      this.state.students[index] = { ...payload.data, id: payload.data.studentId };
      this.saveState();
      return this.state.students[index];
    }
    const index = this.state.students.findIndex(s => s.studentId === studentId || s.id === studentId);
    if (index !== -1) {
      const initials = updatedData.name ? updatedData.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : this.state.students[index].initials;
      this.state.students[index] = {
        ...this.state.students[index],
        ...updatedData,
        initials
      };
      this.saveState();
      return this.state.students[index];
    }
    return null;
  }

  async deleteStudent(studentId) {
    if (this.isServerSession) {
      await this.requestApi(`/students/${encodeURIComponent(studentId)}`, { method: 'DELETE' });
    }
    this.state.students = this.state.students.filter(s => s.studentId !== studentId && s.id !== studentId);
    const kpi = this.state.dashboardKPIs.find(k => k.id === 'students');
    if (kpi && kpi.raw > 0) {
      kpi.raw -= 1;
      kpi.value = kpi.raw.toLocaleString();
    }
    this.saveState();
  }

  /* ========================================================================
     COURSE CRUD
     ======================================================================== */
  addCourse(course) {
    const deptClassMap = {
      'Computer Science': 'badge-dept-cs',
      'Engineering': 'badge-dept-eng',
      'Business': 'badge-dept-bus',
      'Sciences': 'badge-dept-sci',
      'Humanities': 'badge-dept-hum',
      'Medicine': 'badge-dept-med'
    };

    const newCourse = {
      ...course,
      id: course.code,
      code: course.code.toUpperCase(),
      enrolled: Number(course.enrolled) || 30,
      credits: course.credits.endsWith('cr') ? course.credits : `${course.credits} cr`,
      badgeClass: deptClassMap[course.department] || 'badge-category'
    };

    this.state.courses.push(newCourse);
    const kpi = this.state.dashboardKPIs.find(k => k.id === 'courses');
    if (kpi) {
      kpi.raw += 1;
      kpi.value = kpi.raw.toLocaleString();
    }

    this.saveState();
    return newCourse;
  }

  updateCourse(courseCode, updatedData) {
    const index = this.state.courses.findIndex(c => c.code === courseCode || c.id === courseCode);
    if (index !== -1) {
      this.state.courses[index] = {
        ...this.state.courses[index],
        ...updatedData
      };
      this.saveState();
      return this.state.courses[index];
    }
    return null;
  }

  deleteCourse(courseCode) {
    this.state.courses = this.state.courses.filter(c => c.code !== courseCode && c.id !== courseCode);
    const kpi = this.state.dashboardKPIs.find(k => k.id === 'courses');
    if (kpi && kpi.raw > 0) {
      kpi.raw -= 1;
      kpi.value = kpi.raw.toLocaleString();
    }
    this.saveState();
  }

  /* ========================================================================
     ANNOUNCEMENT CRUD
     ======================================================================== */
  async addAnnouncement(announcement) {
    if (this.isServerSession) {
      const payload = await this.requestApi('/announcements', { method: 'POST', body: announcement });
      this.state.announcements.unshift(payload.data);
      this.saveState();
      return payload.data;
    }
    const newAnnouncement = {
      ...announcement,
      id: `ann-${Date.now()}`,
      date: announcement.date || 'Aug 14, 2026',
      author: announcement.author || 'Academic Office',
      priority: announcement.priority || 'medium',
      category: announcement.category || 'Examinations'
    };
    this.state.announcements.unshift(newAnnouncement);
    this.saveState();
    return newAnnouncement;
  }

  async updateAnnouncement(id, updatedData) {
    if (this.isServerSession) {
      const payload = await this.requestApi(`/announcements/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: updatedData
      });
      const index = this.state.announcements.findIndex(announcement => String(announcement.id) === String(id));
      if (index === -1) {
        throw new Error('The updated announcement is missing from the current feed. Reload the page.');
      }
      this.state.announcements[index] = payload.data;
      this.saveState();
      return this.state.announcements[index];
    }
    const index = this.state.announcements.findIndex(a => a.id === id);
    if (index !== -1) {
      this.state.announcements[index] = {
        ...this.state.announcements[index],
        ...updatedData
      };
      this.saveState();
      return this.state.announcements[index];
    }
    return null;
  }

  async deleteAnnouncement(id) {
    if (this.isServerSession) {
      await this.requestApi(`/announcements/${encodeURIComponent(id)}`, { method: 'DELETE' });
    }
    this.state.announcements = this.state.announcements.filter(a => String(a.id) !== String(id));
    this.saveState();
  }

  /* ========================================================================
     NOTIFICATIONS
     ======================================================================== */
  markAllNotificationsRead() {
    this.state.notifications.forEach(n => n.unread = false);
    this.state.meta.unreadNotifications = 0;
    this.saveState();
  }
}

export const store = new AppStore();
