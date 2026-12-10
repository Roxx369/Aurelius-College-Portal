/* ==========================================================================
   AURELIUS COLLEGE PORTAL — MAIN CONTROLLER & ROLE-BASED ROUTER
   ========================================================================== */

import { store } from './store.js?v=20261112-4';
import {
  renderAuthView,
  renderStudentDashboardView,
  renderStudentCoursesView,
  renderStudentGradesView,
  renderFacultyDashboardView,
  renderFacultyAttendanceMarkerView,
  renderFacultyGradesView,
  renderDashboardView,
  renderCoursesView,
  renderStudentsView,
  renderAttendanceView,
  renderAnnouncementsView,
  renderGradesView,
  renderScheduleView
} from './views.js?v=20261112-4';
import { showToast, openModal, closeModal, initModalListeners } from './components.js';
import { renderAssistantView } from './assistant.js?v=20261012-3';

let currentView = 'dashboard';

const ROLE_NAV_CONFIG = {
  admin: [
    { id: 'dashboard', label: 'Dashboard', icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>' },
    { id: 'courses', label: 'Courses', icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
    { id: 'students', label: 'Students', icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
    { id: 'attendance', label: 'Attendance', icon: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    { id: 'grades', label: 'Grades', icon: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>' },
    { id: 'schedule', label: 'Schedule', icon: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { id: 'announcements', label: 'Announcements', icon: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' }
  ],
  faculty: [
    { id: 'faculty-dashboard', label: 'Faculty Hub', icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>' },
    { id: 'courses', label: 'My Courses', icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
    { id: 'faculty-attendance', label: 'Mark Attendance', icon: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    { id: 'faculty-grades', label: 'Grade Entry', icon: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>' },
    { id: 'schedule', label: 'Office & Schedule', icon: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { id: 'announcements', label: 'Announcements', icon: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' }
  ],
  student: [
    { id: 'student-dashboard', label: 'My Overview', icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>' },
    { id: 'ai-assistant', label: 'AI Assistant', icon: '<path d="M12 3a7 7 0 0 0-4 12.74V19a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-3.26A7 7 0 0 0 12 3Z"/><path d="M9 21h6"/><path d="M9 11h.01M15 11h.01"/>' },
    { id: 'student-courses', label: 'Enrolled Courses', icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
    { id: 'student-grades', label: 'Grades & Transcript', icon: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>' },
    { id: 'schedule', label: 'Class Schedule', icon: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { id: 'announcements', label: 'Campus Notices', icon: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' }
  ]
};

/**
 * Handle Successful Login / Signup
 */
export function onAuthSuccess() {
  const user = store.getCurrentUser();
  if (!user) return;

  // Set default view per role
  if (user.role === 'student') currentView = 'student-dashboard';
  else if (user.role === 'faculty') currentView = 'faculty-dashboard';
  else currentView = 'dashboard';

  updateAppShell();
  navigateToView(currentView);
}
window.onAuthSuccess = onAuthSuccess;

/**
 * Update Sidebar, Header, Profile, and Visibility based on active user
 */
function updateAppShell() {
  const isAuth = store.isAuthenticated();
  const authContainer = document.getElementById('view-auth');
  const sidebar = document.getElementById('app-sidebar');
  const mainWrapper = document.querySelector('.main-wrapper');

  if (!isAuth) {
    if (store.isServerSession) {
      window.location.assign('/auth/login');
      return;
    }
    if (authContainer) authContainer.style.display = 'block';
    if (sidebar) sidebar.style.display = 'none';
    if (mainWrapper) mainWrapper.style.display = 'none';
    renderAuthView();
    return;
  }

  if (authContainer) authContainer.style.display = 'none';
  if (sidebar) sidebar.style.display = 'flex';
  if (mainWrapper) mainWrapper.style.display = 'flex';

  const user = store.getCurrentUser();

  // 1. Build Navigation Items for the User's Role
  const navContainer = document.querySelector('.sidebar-nav');
  if (navContainer) {
    const navItems = ROLE_NAV_CONFIG[user.role] || ROLE_NAV_CONFIG['admin'];
    navContainer.innerHTML = navItems.map(item => `
      <button class="nav-item ${item.id === currentView ? 'active' : ''}" data-view="${item.id}">
        <span class="nav-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            ${item.icon}
          </svg>
        </span>
        <span class="nav-label">${item.label}</span>
      </button>
    `).join('');

    // Wire clicks
    navContainer.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        navigateToView(view);
      });
    });
  }

  document.querySelectorAll('[data-switch-role]').forEach(item => {
    item.hidden = store.isServerSession;
    item.style.display = store.isServerSession ? 'none' : '';
  });
  const roleMenuHeader = document.querySelector('.user-menu-header');
  if (roleMenuHeader) {
    roleMenuHeader.style.display = store.isServerSession ? 'none' : '';
  }

  // 2. Update Profile Box & User Popover
  const profileTrigger = document.getElementById('user-profile-trigger');
  if (profileTrigger) {
    profileTrigger.innerHTML = `
      <div class="user-profile-info">
        <div class="avatar-badge" style="background-color: ${user.avatarColor || '#334155'};">${user.initials || 'US'}</div>
        <div style="display: flex; flex-direction: column; overflow: hidden; text-align: left;">
          <span class="user-name">${user.name}</span>
          <span style="font-size: 0.68rem; color: var(--text-muted); text-transform: capitalize;">${user.role}</span>
        </div>
      </div>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="6 9 12 15 18 9"/>
      </svg>
    `;
  }

  // Header Avatar
  const topAvatar = document.querySelector('.user-avatar-btn');
  if (topAvatar) {
    topAvatar.innerHTML = `<span>${user.initials || 'US'}</span>`;
  }
}

/**
 * Route / Navigate to a specific view
 */
export function navigateToView(viewName) {
  if (!store.isAuthenticated()) {
    updateAppShell();
    return;
  }

  currentView = viewName;
  const user = store.getCurrentUser();

  // Update Page Title and Subtitle in Header
  const titleEl = document.getElementById('header-page-title');
  const subEl = document.getElementById('header-page-subtitle');
  
  const roleName = user.role.charAt(0).toUpperCase() + user.role.slice(1);
  if (titleEl) {
    if (viewName === 'student-dashboard') titleEl.textContent = 'Student Portal';
    else if (viewName === 'student-courses') titleEl.textContent = 'My Enrolled Courses';
    else if (viewName === 'student-grades') titleEl.textContent = 'Grades & Transcript';
    else if (viewName === 'ai-assistant') titleEl.textContent = 'Aurelius AI Academic Assistant';
    else if (viewName === 'faculty-dashboard') titleEl.textContent = 'Faculty Teaching Hub';
    else if (viewName === 'faculty-attendance') titleEl.textContent = 'Live Attendance Marker';
    else if (viewName === 'faculty-grades') titleEl.textContent = 'Grade Submission Ledger';
    else if (viewName === 'dashboard') titleEl.textContent = 'Administrator Dashboard';
    else if (viewName === 'courses') titleEl.textContent = 'Courses Catalog';
    else if (viewName === 'students') titleEl.textContent = 'Students Registry';
    else if (viewName === 'attendance') titleEl.textContent = 'Campus Attendance';
    else if (viewName === 'announcements') titleEl.textContent = 'Campus Announcements';
    else if (viewName === 'schedule') titleEl.textContent = 'Lecture Timetable';
    else titleEl.textContent = 'Aurelius Portal';
  }

  if (subEl) subEl.textContent = `${store.state.meta.institution} · ${roleName} (${user.name}) · ${store.state.meta.currentDate}`;

  // Update Active Nav Item in Sidebar
  document.querySelectorAll('.sidebar .nav-item').forEach(item => {
    if (item.getAttribute('data-view') === viewName) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Switch View Container
  document.querySelectorAll('.view-section').forEach(sec => {
    sec.classList.remove('active-view');
  });
  const activeSec = document.getElementById(`view-${viewName}`);
  if (activeSec) {
    activeSec.classList.add('active-view');
  }

  // Render view
  renderActiveView();

  // Close mobile sidebar
  document.querySelector('.sidebar')?.classList.remove('mobile-open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.navigateToView = navigateToView;

/**
 * Re-render the currently active view
 */
function renderActiveView() {
  switch (currentView) {
    case 'student-dashboard':
      renderStudentDashboardView();
      break;
    case 'student-courses':
      renderStudentCoursesView();
      break;
    case 'student-grades':
      renderStudentGradesView();
      break;
    case 'ai-assistant':
      renderAssistantView();
      break;
    case 'faculty-dashboard':
      renderFacultyDashboardView();
      break;
    case 'faculty-attendance':
      renderFacultyAttendanceMarkerView();
      break;
    case 'faculty-grades':
      renderFacultyGradesView();
      break;
    case 'dashboard':
      renderDashboardView();
      break;
    case 'courses':
      renderCoursesView();
      break;
    case 'students':
      renderStudentsView();
      break;
    case 'attendance':
      renderAttendanceView();
      break;
    case 'announcements':
      renderAnnouncementsView();
      break;
    case 'grades':
      renderGradesView();
      break;
    case 'schedule':
      renderScheduleView();
      break;
    default:
      renderDashboardView();
  }
}

/**
 * Setup Global UI and Popover handlers
 */
function initGlobalEvents() {
  initModalListeners();

  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    const addStudentButton = target?.closest('#open-add-student-btn');
    const addAnnouncementButton = target?.closest('#open-new-ann-btn, #dash-new-ann-btn');
    const editStudentButton = target?.closest('[data-edit-student]');
    const deleteStudentButton = target?.closest('[data-delete-student]');
    const editAnnouncementButton = target?.closest('[data-edit-announcement]');
    const deleteAnnouncementButton = target?.closest('[data-delete-announcement]');

    if (addStudentButton) configureStudentForm();
    if (addAnnouncementButton) configureAnnouncementForm();
    if (editStudentButton) {
      const student = store.state.students.find(item =>
        item.studentId === editStudentButton.dataset.editStudent);
      if (student) {
        configureStudentForm(student);
        openModal('modal-add-student');
      }
    }
    if (editAnnouncementButton) {
      const announcement = store.state.announcements.find(item =>
        String(item.id) === editAnnouncementButton.dataset.editAnnouncement);
      if (announcement) {
        configureAnnouncementForm(announcement);
        openModal('modal-add-announcement');
      }
    }
    if (deleteStudentButton) {
      const studentId = deleteStudentButton.dataset.deleteStudent;
      if (window.confirm(`Delete student ${studentId}? This cannot be undone.`)) {
        store.deleteStudent(studentId)
          .then(() => {
            showToast('Student deleted successfully.', 'success');
            renderActiveView();
          })
          .catch(error => showToast(error.message || 'Unable to delete student.', 'error'));
      }
    }
    if (deleteAnnouncementButton) {
      const announcementId = deleteAnnouncementButton.dataset.deleteAnnouncement;
      if (window.confirm('Delete this announcement? This cannot be undone.')) {
        store.deleteAnnouncement(announcementId)
          .then(() => {
            showToast('Announcement deleted successfully.', 'success');
            renderActiveView();
          })
          .catch(error => showToast(error.message || 'Unable to delete announcement.', 'error'));
      }
    }
  });

  // User Profile Popover & Switch Role Menu
  const profileTrigger = document.getElementById('user-profile-trigger');
  const userMenuPopover = document.getElementById('user-menu-popover');

  if (profileTrigger && userMenuPopover) {
    profileTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = userMenuPopover.classList.toggle('open');
      profileTrigger.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (e) => {
      if (!userMenuPopover.contains(e.target) && !profileTrigger.contains(e.target)) {
        userMenuPopover.classList.remove('open');
        profileTrigger.setAttribute('aria-expanded', 'false');
      }
    });

    // Switch Role Items remain available only for the non-Servlet demo server.
    if (!store.isServerSession) {
      document.querySelectorAll('[data-switch-role]').forEach(item => {
        item.addEventListener('click', () => {
          const role = item.getAttribute('data-switch-role');
          store.switchRole(role);
          userMenuPopover.classList.remove('open');
          profileTrigger.setAttribute('aria-expanded', 'false');
          showToast(`Switched role to ${role.toUpperCase()}`, 'info');
          onAuthSuccess();
        });
      });
    }

    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        if (store.isServerSession) {
          try {
            const sessionResponse = await fetch('/auth/session', {
              credentials: 'same-origin',
              cache: 'no-store'
            });
            if (sessionResponse.status === 401) {
              store.logout();
              window.location.assign('/auth/login?loggedOut=1');
              return;
            }
            if (!sessionResponse.ok) {
              throw new Error(`Unable to verify your session (HTTP ${sessionResponse.status}).`);
            }
            const session = await sessionResponse.json();
            if (!session.success || typeof session.csrfToken !== 'string' || !session.csrfToken) {
              throw new Error('The server returned an invalid session token. Reload and try again.');
            }

            const body = new URLSearchParams({ csrfToken: session.csrfToken });
            const response = await fetch('/auth/logout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body,
              credentials: 'same-origin'
            });
            if (!response.ok) {
              const message = response.status === 403
                ? 'The server rejected your session token. Reload and try signing out again.'
                : `The server could not end your session (HTTP ${response.status}).`;
              throw new Error(message);
            }
            store.logout();
            window.location.assign('/auth/login?loggedOut=1');
          } catch (error) {
            showToast(error.message || 'Unable to sign out. Please try again.', 'error');
          }
          return;
        }
        store.logout();
        userMenuPopover.classList.remove('open');
        profileTrigger.setAttribute('aria-expanded', 'false');
        showToast('Signed out of Aurelius Portal', 'info');
        updateAppShell();
      });
    }
  }

  // Theme Toggle Button
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const updateThemeIcon = (theme) => {
    if (!themeToggleBtn) return;
    if (theme === 'light') {
      themeToggleBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
      themeToggleBtn.setAttribute('title', 'Switch to Dark Mode');
    } else {
      themeToggleBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
      themeToggleBtn.setAttribute('title', 'Switch to Light Mode');
    }
  };

  if (themeToggleBtn) {
    updateThemeIcon(store.getTheme());
    themeToggleBtn.addEventListener('click', () => {
      const newTheme = store.toggleTheme();
      updateThemeIcon(newTheme);
      showToast(`Switched to ${newTheme} mode`, 'info');
      renderActiveView();
    });
  }

  // Sidebar Collapse Toggle
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  if (collapseBtn) {
    collapseBtn.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-collapsed');
      const isCollapsed = document.body.classList.contains('sidebar-collapsed');
      const collapseText = collapseBtn.querySelector('.collapse-text');
      const collapseIcon = collapseBtn.querySelector('.collapse-icon');
      if (collapseText) collapseText.textContent = isCollapsed ? 'Expand' : 'Collapse';
      if (collapseIcon) {
        collapseIcon.innerHTML = isCollapsed
          ? `<polyline points="9 18 15 12 9 6"/>`
          : `<polyline points="15 18 9 12 15 6"/>`;
      }
    });
  }

  // Mobile Nav Toggle
  const mobileToggle = document.getElementById('mobile-nav-toggle');
  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => {
      document.querySelector('.sidebar')?.classList.toggle('mobile-open');
    });
  }

  // Notifications Toggle
  const notifBtn = document.getElementById('notifications-btn');
  const notifDropdown = document.getElementById('notifications-dropdown');
  const notifBadge = document.getElementById('notification-badge-count');

  if (notifBtn && notifDropdown) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (!notifDropdown.contains(e.target) && !notifBtn.contains(e.target)) {
        notifDropdown.classList.remove('open');
      }
    });

    const markReadBtn = document.getElementById('mark-all-read-btn');
    if (markReadBtn) {
      markReadBtn.addEventListener('click', () => {
        store.markAllNotificationsRead();
        if (notifBadge) notifBadge.style.display = 'none';
        document.querySelectorAll('.notification-item').forEach(n => n.classList.remove('unread'));
        showToast('All notifications marked as read', 'success');
      });
    }
  }

  // Quick Search
  const quickSearchInput = document.getElementById('quick-search-input');
  if (quickSearchInput) {
    quickSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && quickSearchInput.value.trim()) {
        const query = quickSearchInput.value.trim().toLowerCase();
        navigateToView('courses');
        showToast(`Searching for: ${query}`);
      }
    });
  }

  // Floating Help Button
  const helpBtn = document.getElementById('floating-help-btn');
  if (helpBtn) {
    helpBtn.addEventListener('click', () => openModal('modal-help'));
  }

  // Form Submissions
  const addStudentForm = document.getElementById('form-add-student');
  if (addStudentForm) {
    addStudentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(addStudentForm);
      const student = {
        name: formData.get('name'),
        studentId: formData.get('studentId'),
        department: formData.get('department'),
        year: formData.get('year'),
        gpa: formData.get('gpa'),
        attendance: formData.get('attendance'),
        status: formData.get('status')
      };
      try {
        const editingId = addStudentForm.dataset.editingId;
        if (editingId) {
          await store.updateStudent(editingId, student);
          showToast('Student updated successfully!', 'success');
        } else {
          await store.addStudent(student);
          showToast('Student enrolled successfully!', 'success');
        }
        closeModal('modal-add-student');
        addStudentForm.reset();
        renderActiveView();
      } catch (error) {
        showToast(error.message || 'Unable to save student changes.', 'error');
      }
    });
  }

  const addCourseForm = document.getElementById('form-add-course');
  if (addCourseForm) {
    addCourseForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(addCourseForm);
      store.addCourse({
        code: formData.get('code'),
        title: formData.get('title'),
        credits: formData.get('credits'),
        instructor: formData.get('instructor'),
        enrolled: formData.get('enrolled'),
        schedule: formData.get('schedule'),
        department: formData.get('department')
      });
      showToast('Course created successfully!', 'success');
      closeModal('modal-add-course');
      addCourseForm.reset();
      renderActiveView();
    });
  }

  const addAnnForm = document.getElementById('form-add-announcement');
  if (addAnnForm) {
    addAnnForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(addAnnForm);
      const announcement = {
        title: formData.get('title'),
        priority: formData.get('priority'),
        category: formData.get('category'),
        author: formData.get('author') || 'Academic Office',
        content: formData.get('content'),
        date: store.state.meta.currentDate
      };
      try {
        const editingId = addAnnForm.dataset.editingId;
        if (editingId) {
          await store.updateAnnouncement(editingId, announcement);
          showToast('Announcement updated successfully!', 'success');
        } else {
          await store.addAnnouncement(announcement);
          showToast('Announcement published!', 'success');
        }
        closeModal('modal-add-announcement');
        addAnnForm.reset();
        renderActiveView();
      } catch (error) {
        showToast(error.message || 'Unable to save announcement.', 'error');
      }
    });
  }

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal(btn.getAttribute('data-close-modal'));
    });
  });
}

function configureStudentForm(student = null) {
  const form = document.getElementById('form-add-student');
  if (!form) return;
  form.reset();
  form.dataset.editingId = student?.studentId || '';
  const title = document.getElementById('title-add-student');
  const submit = form.querySelector('button[type="submit"]');
  const studentId = form.elements.namedItem('studentId');
  if (title) title.textContent = student ? 'Edit Student' : 'Add New Student';
  if (submit) submit.textContent = student ? 'Save Changes' : 'Enroll Student';
  if (student) {
    for (const [key, value] of Object.entries(student)) {
      const field = form.elements.namedItem(key);
      if (field && key !== 'initials' && key !== 'id') field.value = value;
    }
  }
  if (studentId) studentId.readOnly = Boolean(student);
}

function configureAnnouncementForm(announcement = null) {
  const form = document.getElementById('form-add-announcement');
  if (!form) return;
  form.reset();
  form.dataset.editingId = announcement ? String(announcement.id) : '';
  const title = document.getElementById('title-add-announcement');
  const submit = form.querySelector('button[type="submit"]');
  if (title) title.textContent = announcement ? 'Edit Announcement' : 'Publish Announcement';
  if (submit) submit.textContent = announcement ? 'Save Changes' : 'Publish';
  if (announcement) {
    for (const key of ['title', 'priority', 'category', 'author', 'content']) {
      const field = form.elements.namedItem(key);
      if (field) field.value = announcement[key] ?? '';
    }
  }
}

async function init() {
  window.addEventListener('portal:persistence-error', event => {
    showToast(event.detail?.message || 'Portal changes could not be saved to the database.', 'error');
  });
  try {
    const response = await fetch('/auth/session', { credentials: 'same-origin' });
    if (response.status === 404) {
      // The separate Node mock server does not provide Servlet sessions.
    } else if (response.status === 401) {
      window.location.assign('/auth/login');
      return;
    } else if (!response.ok) {
      throw new Error(`Unable to verify your server session (${response.status}).`);
    } else {
      const payload = await response.json();
      if (!payload.success || !payload.user || !payload.csrfToken) {
        throw new Error('The server returned an invalid session profile.');
      }
      store.setServerSession(payload.user, payload.csrfToken);
      await store.loadServerPortalData();
    }
  } catch (error) {
    console.error('Unable to initialize the authenticated portal session:', error);
    document.body.innerHTML = '<main role="alert" style="margin:4rem auto;max-width:36rem;font:16px sans-serif"><h1>Session check failed</h1><p>The portal could not verify your sign-in with the server. Reload the page or sign in again.</p><a href="/auth/login">Go to sign in</a></main>';
    return;
  }

  initGlobalEvents();

  if (store.isAuthenticated()) {
    onAuthSuccess();
  } else {
    updateAppShell();
  }
}

window.addEventListener('pageshow', async event => {
  if (!event.persisted) return;

  document.documentElement.style.visibility = 'hidden';
  try {
    const response = await fetch('/auth/session', {
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (response.status === 404) {
      window.location.reload();
      return;
    }
    if (!response.ok) {
      window.location.replace('/auth/login');
      return;
    }

    const payload = await response.json();
    if (!payload.success || !payload.user || !payload.csrfToken) {
      window.location.replace('/auth/login');
      return;
    }
    window.location.reload();
  } catch (error) {
    console.error('Unable to verify the session after restoring the page:', error);
    window.location.replace('/auth/login');
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
