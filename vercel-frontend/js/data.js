/* ==========================================================================
   AURELIUS COLLEGE PORTAL — MOCK DATASET
   Matches Figma design specifications accurately
   ========================================================================== */

export const INITIAL_DATA = {
  meta: {
    institution: 'Aurelius College',
    portalName: 'Aurelius College Portal',
    role: 'Administrator',
    currentDate: 'Aug 14, 2026',
    adminInitials: 'AD',
    unreadNotifications: 5
  },

  demoAccounts: {
    admin: {
      id: 'usr-admin',
      email: 'admin@aurelius.edu',
      role: 'admin',
      name: 'Administrator',
      title: 'Institutional Administrator',
      initials: 'AD',
      department: 'Academic Administration',
      avatarColor: '#334155'
    },
    faculty: {
      id: 'usr-faculty',
      email: 'sarah.chen@aurelius.edu',
      role: 'faculty',
      name: 'Dr. Sarah Chen',
      title: 'Associate Professor',
      initials: 'SC',
      department: 'Computer Science',
      avatarColor: '#1e3a8a',
      teachingCourses: ['CS401', 'CS502', 'CS201'],
      totalStudents: 107,
      classesConducted: 28,
      avgClassAttendance: '91.4%'
    },
    student: {
      id: 'usr-student',
      email: 'arjun.patel@aurelius.edu',
      role: 'student',
      name: 'Arjun Patel',
      title: 'Undergraduate Student',
      studentId: 'STU001',
      initials: 'AP',
      department: 'Computer Science',
      year: '3rd Year',
      gpa: '3.87',
      attendance: 94,
      creditsCompleted: 78,
      totalCreditsRequired: 120,
      avatarColor: '#065f46',
      enrolledCourses: ['CS401', 'CS302', 'MATH201', 'HUM101']
    }
  },

  studentPortal: {
    courses: [
      { code: 'CS401', title: 'Advanced Algorithms', instructor: 'Dr. Sarah Chen', schedule: 'Mon/Wed 9:00–10:30', room: 'Hall 302', attendance: '92%', grade: 'A', progress: 85 },
      { code: 'CS302', title: 'Database Systems', instructor: 'Prof. Marcus Vance', schedule: 'Tue/Thu 14:00–15:30', room: 'Lab 4', attendance: '96%', grade: 'A-', progress: 78 },
      { code: 'MATH201', title: 'Linear Algebra & Optimization', instructor: 'Dr. Evelyn Reed', schedule: 'Mon/Wed/Fri 11:00–12:00', room: 'Hall 105', attendance: '90%', grade: 'A', progress: 92 },
      { code: 'HUM101', title: 'World Literature', instructor: 'Dr. Elena Vasquez', schedule: 'Mon/Wed 15:00–16:30', room: 'Seminar 4', attendance: '98%', grade: 'B+', progress: 70 }
    ],
    upcomingDeadlines: [
      { title: 'Algorithms Problem Set 4', course: 'CS401', dueDate: 'Aug 18, 2026', type: 'Assignment' },
      { title: 'Database Schema Normalization Project', course: 'CS302', dueDate: 'Aug 22, 2026', type: 'Project' },
      { title: 'Mid-Semester Exam — Linear Algebra', course: 'MATH201', dueDate: 'Aug 28, 2026', type: 'Exam' }
    ],
    transcript: [
      { term: 'Fall 2025', code: 'CS201', name: 'Data Structures', credits: 4, grade: 'A', gpa: 4.0 },
      { term: 'Fall 2025', code: 'MATH101', name: 'Calculus II', credits: 4, grade: 'A-', gpa: 3.7 },
      { term: 'Fall 2025', code: 'PHYS101', name: 'Physics I', credits: 4, grade: 'B+', gpa: 3.3 },
      { term: 'Spring 2026', code: 'CS301', name: 'Computer Architecture', credits: 4, grade: 'A', gpa: 4.0 },
      { term: 'Spring 2026', code: 'STAT201', name: 'Applied Statistics', credits: 3, grade: 'A', gpa: 4.0 }
    ]
  },

  facultyPortal: {
    selectedAttendanceDate: '2026-08-14',
    attendanceHistory: {},
    classes: [
      { code: 'CS401', title: 'Advanced Algorithms', enrolled: 42, schedule: 'Mon/Wed 9:00–10:30', room: 'Hall 302', avgAttendance: '91.4%', status: 'Active' },
      { code: 'CS502', title: 'Distributed Systems', enrolled: 35, schedule: 'Tue/Thu 13:00–14:30', room: 'Hall 204', avgAttendance: '88.0%', status: 'Active' },
      { code: 'CS201', title: 'Data Structures Lab', enrolled: 30, schedule: 'Friday 10:00–13:00', room: 'Lab 2', avgAttendance: '95.0%', status: 'Active' }
    ],
  },

  studentDetailedAttendance: {
    studentId: 'STU001',
    studentName: 'Arjun Patel',
    overallRate: 94,
    minimumRequired: 75,
    safeMarginLectures: 4,

    // 1. SEMESTER-WISE ATTENDANCE
    semesterWise: [
      {
        semester: 'Semester 6 (Current Term - Spring 2026)',
        totalHeld: 112,
        totalAttended: 105,
        totalMissed: 7,
        rate: 93.8,
        status: 'good',
        subjects: [
          { code: 'CS401', title: 'Advanced Algorithms', instructor: 'Dr. Sarah Chen', held: 28, attended: 26, missed: 2, rate: 92.8, status: 'good' },
          { code: 'CS302', title: 'Database Systems', instructor: 'Prof. Marcus Vance', held: 28, attended: 27, missed: 1, rate: 96.4, status: 'good' },
          { code: 'MATH201', title: 'Linear Algebra & Optimization', instructor: 'Dr. Evelyn Reed', held: 28, attended: 25, missed: 3, rate: 89.2, status: 'good' },
          { code: 'HUM101', title: 'World Literature', instructor: 'Dr. Elena Vasquez', held: 28, attended: 27, missed: 1, rate: 96.4, status: 'good' }
        ]
      },
      {
        semester: 'Semester 5 (Fall 2025)',
        totalHeld: 120,
        totalAttended: 114,
        totalMissed: 6,
        rate: 95.0,
        status: 'good',
        subjects: [
          { code: 'CS301', title: 'Computer Architecture', instructor: 'Dr. Sarah Chen', held: 30, attended: 29, missed: 1, rate: 96.6, status: 'good' },
          { code: 'CS201', title: 'Data Structures', instructor: 'Prof. Marcus Vance', held: 30, attended: 28, missed: 2, rate: 93.3, status: 'good' },
          { code: 'STAT201', title: 'Applied Statistics', instructor: 'Dr. Evelyn Reed', held: 30, attended: 28, missed: 2, rate: 93.3, status: 'good' },
          { code: 'PHYS101', title: 'Physics I', instructor: 'Prof. David Kim', held: 30, attended: 29, missed: 1, rate: 96.6, status: 'good' }
        ]
      },
      {
        semester: 'Semester 4 (Spring 2025)',
        totalHeld: 118,
        totalAttended: 110,
        totalMissed: 8,
        rate: 93.2,
        status: 'good',
        subjects: [
          { code: 'CS102', title: 'Object-Oriented Programming', instructor: 'Prof. Robert Walsh', held: 30, attended: 28, missed: 2, rate: 93.3, status: 'good' },
          { code: 'MATH102', title: 'Discrete Mathematics', instructor: 'Dr. Evelyn Reed', held: 30, attended: 27, missed: 3, rate: 90.0, status: 'good' },
          { code: 'ENG101', title: 'Technical Writing', instructor: 'Dr. Elena Vasquez', held: 28, attended: 27, missed: 1, rate: 96.4, status: 'good' },
          { code: 'CHEM101', title: 'General Chemistry', instructor: 'Prof. David Kim', held: 30, attended: 28, missed: 2, rate: 93.3, status: 'good' }
        ]
      }
    ],

    // 2. MONTH-WISE ATTENDANCE (CURRENT SEMESTER)
    monthWise: [
      {
        month: 'August 2026',
        totalHeld: 24,
        totalAttended: 23,
        rate: 95.8,
        status: 'good',
        subjects: [
          { code: 'CS401', title: 'Advanced Algorithms', held: 6, attended: 6, rate: 100 },
          { code: 'CS302', title: 'Database Systems', held: 6, attended: 6, rate: 100 },
          { code: 'MATH201', title: 'Linear Algebra', held: 6, attended: 5, rate: 83.3 },
          { code: 'HUM101', title: 'World Literature', held: 6, attended: 6, rate: 100 }
        ]
      },
      {
        month: 'September 2026 (Projected)',
        totalHeld: 28,
        totalAttended: 26,
        rate: 92.8,
        status: 'good',
        subjects: [
          { code: 'CS401', title: 'Advanced Algorithms', held: 7, attended: 6, rate: 85.7 },
          { code: 'CS302', title: 'Database Systems', held: 7, attended: 7, rate: 100 },
          { code: 'MATH201', title: 'Linear Algebra', held: 7, attended: 6, rate: 85.7 },
          { code: 'HUM101', title: 'World Literature', held: 7, attended: 7, rate: 100 }
        ]
      },
      {
        month: 'October 2026 (Projected)',
        totalHeld: 30,
        totalAttended: 28,
        rate: 93.3,
        status: 'good',
        subjects: [
          { code: 'CS401', title: 'Advanced Algorithms', held: 8, attended: 7, rate: 87.5 },
          { code: 'CS302', title: 'Database Systems', held: 8, attended: 8, rate: 100 },
          { code: 'MATH201', title: 'Linear Algebra', held: 7, attended: 6, rate: 85.7 },
          { code: 'HUM101', title: 'World Literature', held: 7, attended: 7, rate: 100 }
        ]
      }
    ],

    // 3. WEEK-WISE ATTENDANCE (CURRENT TERM)
    weekWise: [
      { week: 'Week 1', dates: 'Aug 01 - Aug 05', held: 8, attended: 8, missed: 0, rate: 100, status: 'good' },
      { week: 'Week 2', dates: 'Aug 08 - Aug 12', held: 8, attended: 8, missed: 0, rate: 100, status: 'good' },
      { week: 'Week 3', dates: 'Aug 15 - Aug 19', held: 8, attended: 7, missed: 1, rate: 87.5, status: 'good' },
      { week: 'Week 4', dates: 'Aug 22 - Aug 26', held: 8, attended: 8, missed: 0, rate: 100, status: 'good' },
      { week: 'Week 5', dates: 'Aug 29 - Sep 02', held: 8, attended: 8, missed: 0, rate: 100, status: 'good' },
      { week: 'Week 6', dates: 'Sep 05 - Sep 09', held: 8, attended: 7, missed: 1, rate: 87.5, status: 'good' }
    ],

    // 4. DAY-WISE / LECTURE-WISE DAILY LOG
    dayWise: [
      { date: 'Aug 14, 2026', day: 'Friday', time: '09:00 - 10:30', code: 'CS401', title: 'Advanced Algorithms', instructor: 'Dr. Sarah Chen', room: 'Hall 302', status: 'present', topic: 'Dynamic Programming on DAGs' },
      { date: 'Aug 14, 2026', day: 'Friday', time: '11:00 - 12:30', code: 'MATH201', title: 'Linear Algebra', instructor: 'Dr. Evelyn Reed', room: 'Hall 105', status: 'present', topic: 'Singular Value Decomposition' },
      { date: 'Aug 13, 2026', day: 'Thursday', time: '14:00 - 15:30', code: 'CS302', title: 'Database Systems', instructor: 'Prof. Marcus Vance', room: 'Lab 4', status: 'present', topic: 'B+ Tree Index Internals' },
      { date: 'Aug 12, 2026', day: 'Wednesday', time: '09:00 - 10:30', code: 'CS401', title: 'Advanced Algorithms', instructor: 'Dr. Sarah Chen', room: 'Hall 302', status: 'present', topic: 'Flow Networks & Ford-Fulkerson' },
      { date: 'Aug 12, 2026', day: 'Wednesday', time: '15:00 - 16:30', code: 'HUM101', title: 'World Literature', instructor: 'Dr. Elena Vasquez', room: 'Seminar 4', status: 'present', topic: 'Modernist Post-War Narratives' },
      { date: 'Aug 11, 2026', day: 'Tuesday', time: '14:00 - 15:30', code: 'CS302', title: 'Database Systems', instructor: 'Prof. Marcus Vance', room: 'Lab 4', status: 'late', topic: 'Query Optimization & Hash Joins' },
      { date: 'Aug 10, 2026', day: 'Monday', time: '09:00 - 10:30', code: 'CS401', title: 'Advanced Algorithms', instructor: 'Dr. Sarah Chen', room: 'Hall 302', status: 'present', topic: 'Minimum Spanning Trees & Prim’s' },
      { date: 'Aug 10, 2026', day: 'Monday', time: '11:00 - 12:00', code: 'MATH201', title: 'Linear Algebra', instructor: 'Dr. Evelyn Reed', room: 'Hall 105', status: 'absent', topic: 'Orthogonal Projections (Excused/Sick)' },
      { date: 'Aug 07, 2026', day: 'Friday', time: '09:00 - 10:30', code: 'CS401', title: 'Advanced Algorithms', instructor: 'Dr. Sarah Chen', room: 'Hall 302', status: 'present', topic: 'Greedy Algorithms & Huffman Coding' },
      { date: 'Aug 06, 2026', day: 'Thursday', time: '14:00 - 15:30', code: 'CS302', title: 'Database Systems', instructor: 'Prof. Marcus Vance', room: 'Lab 4', status: 'present', topic: 'ACID Properties & Two-Phase Locking' }
    ]
  },

  dashboardKPIs: [
    {
      id: 'students',
      label: 'Total Students',
      value: '1,247',
      raw: 1247,
      trend: '+4.2%',
      trendType: 'positive',
      icon: 'users',
      theme: 'blue'
    },
    {
      id: 'courses',
      label: 'Active Courses',
      value: '342',
      raw: 342,
      trend: '+2.4%',
      trendType: 'positive',
      icon: 'book',
      theme: 'gold'
    },
    {
      id: 'faculty',
      label: 'Faculty Members',
      value: '87',
      raw: 87,
      trend: '+1',
      trendType: 'positive',
      icon: 'user-check',
      theme: 'teal'
    },
    {
      id: 'attendance',
      label: 'Avg. Attendance',
      value: '89.4%',
      raw: 89.4,
      trend: '+1.2%',
      trendType: 'positive',
      icon: 'percent',
      theme: 'purple'
    }
  ],

  enrollmentTrend: [
    { month: 'Aug', value: 1050 },
    { month: 'Sep', value: 1080 },
    { month: 'Oct', value: 1060 },
    { month: 'Nov', value: 1100 },
    { month: 'Dec', value: 1090 },
    { month: 'Jan', value: 1130 }
  ],

  gradeDistribution: [
    { grade: 'A', count: 312, color: '#34d399', pct: 25.0 },
    { grade: 'B', count: 489, color: '#60a5fa', pct: 39.2 },
    { grade: 'C', count: 276, color: '#fb923c', pct: 22.1 },
    { grade: 'D', count: 127, color: '#ef4444', pct: 10.2 },
    { grade: 'F', count: 43, countDisplay: 43, color: '#f43f5e', pct: 3.5 }
  ],

  departmentAttendance: [
    { dept: 'Comp. Sci.', rate: 92, label: 'Comp. Sci.' },
    { dept: 'Engineering', rate: 86, label: 'Engineering' },
    { dept: 'Business', rate: 78, label: 'Business' },
    { dept: 'Sciences', rate: 89, label: 'Sciences' },
    { dept: 'Humanities', rate: 76, label: 'Humanities' },
    { dept: 'Medicine', rate: 95, label: 'Medicine' }
  ],

  courses: [
    {
      id: 'CS401',
      code: 'CS401',
      title: 'Advanced Algorithms',
      credits: '3 cr',
      instructor: 'Dr. Sarah Chen',
      enrolled: 42,
      schedule: 'Mon/Wed 9:00–10:30',
      department: 'Computer Science',
      badgeClass: 'badge-dept-cs'
    },
    {
      id: 'ENG301',
      code: 'ENG301',
      title: 'Structural Engineering',
      credits: '4 cr',
      instructor: 'Prof. James Okafor',
      enrolled: 38,
      schedule: 'Tue/Thu 11:00–12:30',
      department: 'Engineering',
      badgeClass: 'badge-dept-eng'
    },
    {
      id: 'BUS201',
      code: 'BUS201',
      title: 'Corporate Finance',
      credits: '3 cr',
      instructor: 'Dr. Priya Sharma',
      enrolled: 65,
      schedule: 'Mon/Wed/Fri 14:00–15:00',
      department: 'Business',
      badgeClass: 'badge-dept-bus'
    },
    {
      id: 'PHY201',
      code: 'PHY201',
      title: 'Quantum Mechanics',
      credits: '4 cr',
      instructor: 'Prof. David Kim',
      enrolled: 29,
      schedule: 'Tue/Thu 9:00–10:30',
      department: 'Sciences',
      badgeClass: 'badge-dept-sci'
    },
    {
      id: 'HUM101',
      code: 'HUM101',
      title: 'World Literature',
      credits: '3 cr',
      instructor: 'Dr. Elena Vasquez',
      enrolled: 55,
      schedule: 'Mon/Wed 15:00–16:30',
      department: 'Humanities',
      badgeClass: 'badge-dept-hum'
    },
    {
      id: 'MED401',
      code: 'MED401',
      title: 'Clinical Pharmacology',
      credits: '4 cr',
      instructor: 'Prof. Robert Walsh',
      enrolled: 31,
      schedule: 'Wed/Fri 8:00–9:30',
      department: 'Medicine',
      badgeClass: 'badge-dept-med'
    }
  ],

  students: [
    {
      id: 'STU001',
      name: 'Arjun Patel',
      initials: 'AP',
      studentId: 'STU001',
      department: 'Computer Science',
      year: '3rd Year',
      gpa: '3.87',
      attendance: 94,
      status: 'active'
    },
    {
      id: 'STU002',
      name: 'Maria Santos',
      initials: 'MS',
      studentId: 'STU002',
      department: 'Engineering',
      year: '2nd Year',
      gpa: '3.62',
      attendance: 88,
      status: 'active'
    },
    {
      id: 'STU003',
      name: 'James Oduya',
      initials: 'JO',
      studentId: 'STU003',
      department: 'Business',
      year: '4th Year',
      gpa: '3.41',
      attendance: 79,
      status: 'active'
    },
    {
      id: 'STU004',
      name: 'Yuki Tanaka',
      initials: 'YT',
      studentId: 'STU004',
      department: 'Sciences',
      year: '1st Year',
      gpa: '3.95',
      attendance: 97,
      status: 'active'
    },
    {
      id: 'STU005',
      name: 'Fatima Al-Hassan',
      initials: 'FA',
      studentId: 'STU005',
      department: 'Medicine',
      year: '3rd Year',
      gpa: '3.78',
      attendance: 92,
      status: 'active'
    },
    {
      id: 'STU006',
      name: 'Lucas Bernardi',
      initials: 'LB',
      studentId: 'STU006',
      department: 'Humanities',
      year: '2nd Year',
      gpa: '3.15',
      attendance: 71,
      status: 'warning'
    },
    {
      id: 'STU007',
      name: 'Priya Krishnan',
      initials: 'PK',
      studentId: 'STU007',
      department: 'Computer Science',
      year: '4th Year',
      gpa: '3.92',
      attendance: 96,
      status: 'active'
    },
    {
      id: 'STU008',
      name: 'Omar Abdullah',
      initials: 'OA',
      studentId: 'STU008',
      department: 'Engineering',
      year: '1st Year',
      gpa: '2.87',
      attendance: 65,
      status: 'at-risk'
    }
  ],

  attendanceOverview: {
    selectedCourse: 'CS401',
    courseDetails: {
      CS401: {
        code: 'CS401',
        title: 'Advanced Algorithms',
        instructor: 'Dr. Sarah Chen',
        classesConducted: 28,
        avgAttendance: '91.4%',
        perfectAttendance: 14,
        totalEnrolled: 42,
        atRiskCount: 3,
        weeklyData: [
          { week: 'Week 1', present: 38, absent: 4 },
          { week: 'Week 2', present: 40, absent: 2 },
          { week: 'Week 3', present: 36, absent: 6 },
          { week: 'Week 4', present: 39, absent: 3 },
          { week: 'Week 5', present: 41, absent: 1 },
          { week: 'Week 6', present: 37, absent: 5 }
        ],
        records: [
          { studentId: 'STU001', name: 'Arjun Patel', initials: 'AP', present: 24, absent: 4, rate: '86%', status: 'good' },
          { studentId: 'STU002', name: 'Maria Santos', initials: 'MS', present: 26, absent: 2, rate: '93%', status: 'good' },
          { studentId: 'STU003', name: 'James Oduya', initials: 'JO', present: 23, absent: 5, rate: '82%', status: 'warning' },
          { studentId: 'STU004', name: 'Yuki Tanaka', initials: 'YT', present: 27, absent: 1, rate: '96%', status: 'good' },
          { studentId: 'STU005', name: 'Fatima Al-Hassan', initials: 'FA', present: 25, absent: 3, rate: '89%', status: 'good' },
          { studentId: 'STU006', name: 'Lucas Bernardi', initials: 'LB', present: 20, absent: 8, rate: '71%', status: 'warning' },
          { studentId: 'STU007', name: 'Priya Krishnan', initials: 'PK', present: 27, absent: 1, rate: '96%', status: 'good' },
          { studentId: 'STU008', name: 'Omar Abdullah', initials: 'OA', present: 18, absent: 10, rate: '64%', status: 'at-risk' }
        ]
      },
      ENG301: {
        code: 'ENG301',
        title: 'Structural Engineering',
        instructor: 'Prof. James Okafor',
        classesConducted: 26,
        avgAttendance: '86.2%',
        perfectAttendance: 11,
        totalEnrolled: 38,
        atRiskCount: 4,
        weeklyData: [
          { week: 'Week 1', present: 34, absent: 4 },
          { week: 'Week 2', present: 35, absent: 3 },
          { week: 'Week 3', present: 31, absent: 7 },
          { week: 'Week 4', present: 33, absent: 5 },
          { week: 'Week 5', present: 36, absent: 2 },
          { week: 'Week 6', present: 32, absent: 6 }
        ],
        records: [
          { studentId: 'STU002', name: 'Maria Santos', initials: 'MS', present: 23, absent: 3, rate: '88%', status: 'good' },
          { studentId: 'STU008', name: 'Omar Abdullah', initials: 'OA', present: 17, absent: 9, rate: '65%', status: 'at-risk' },
          { studentId: 'STU001', name: 'Arjun Patel', initials: 'AP', present: 24, absent: 2, rate: '92%', status: 'good' }
        ]
      },
      BUS201: {
        code: 'BUS201',
        title: 'Corporate Finance',
        instructor: 'Dr. Priya Sharma',
        classesConducted: 30,
        avgAttendance: '84.0%',
        perfectAttendance: 18,
        totalEnrolled: 65,
        atRiskCount: 5,
        weeklyData: [
          { week: 'Week 1', present: 58, absent: 7 },
          { week: 'Week 2', present: 60, absent: 5 },
          { week: 'Week 3', present: 52, absent: 13 },
          { week: 'Week 4', present: 56, absent: 9 },
          { week: 'Week 5', present: 59, absent: 6 },
          { week: 'Week 6', present: 54, absent: 11 }
        ],
        records: [
          { studentId: 'STU003', name: 'James Oduya', initials: 'JO', present: 24, absent: 6, rate: '80%', status: 'warning' },
          { studentId: 'STU007', name: 'Priya Krishnan', initials: 'PK', present: 29, absent: 1, rate: '96%', status: 'good' }
        ]
      },
      PHY201: {
        code: 'PHY201',
        title: 'Quantum Mechanics',
        instructor: 'Prof. David Kim',
        classesConducted: 24,
        avgAttendance: '89.0%',
        perfectAttendance: 10,
        totalEnrolled: 29,
        atRiskCount: 2,
        weeklyData: [
          { week: 'Week 1', present: 27, absent: 2 },
          { week: 'Week 2', present: 26, absent: 3 },
          { week: 'Week 3', present: 25, absent: 4 },
          { week: 'Week 4', present: 28, absent: 1 },
          { week: 'Week 5', present: 27, absent: 2 },
          { week: 'Week 6', present: 26, absent: 3 }
        ],
        records: [
          { studentId: 'STU004', name: 'Yuki Tanaka', initials: 'YT', present: 24, absent: 0, rate: '100%', status: 'good' }
        ]
      },
      HUM101: {
        code: 'HUM101',
        title: 'World Literature',
        instructor: 'Dr. Elena Vasquez',
        classesConducted: 28,
        avgAttendance: '78.5%',
        perfectAttendance: 8,
        totalEnrolled: 55,
        atRiskCount: 6,
        weeklyData: [
          { week: 'Week 1', present: 45, absent: 10 },
          { week: 'Week 2', present: 48, absent: 7 },
          { week: 'Week 3', present: 42, absent: 13 },
          { week: 'Week 4', present: 44, absent: 11 },
          { week: 'Week 5', present: 46, absent: 9 },
          { week: 'Week 6', present: 41, absent: 14 }
        ],
        records: [
          { studentId: 'STU006', name: 'Lucas Bernardi', initials: 'LB', present: 20, absent: 8, rate: '71%', status: 'warning' }
        ]
      },
      MED401: {
        code: 'MED401',
        title: 'Clinical Pharmacology',
        instructor: 'Prof. Robert Walsh',
        classesConducted: 32,
        avgAttendance: '95.2%',
        perfectAttendance: 19,
        totalEnrolled: 31,
        atRiskCount: 1,
        weeklyData: [
          { week: 'Week 1', present: 30, absent: 1 },
          { week: 'Week 2', present: 31, absent: 0 },
          { week: 'Week 3', present: 29, absent: 2 },
          { week: 'Week 4', present: 30, absent: 1 },
          { week: 'Week 5', present: 31, absent: 0 },
          { week: 'Week 6', present: 30, absent: 1 }
        ],
        records: [
          { studentId: 'STU005', name: 'Fatima Al-Hassan', initials: 'FA', present: 30, absent: 2, rate: '93%', status: 'good' }
        ]
      }
    }
  },

  announcements: [
    {
      id: 'ann-1',
      title: 'Mid-Semester Examination Schedule Published',
      priority: 'high',
      category: 'Examinations',
      date: 'Aug 12, 2026',
      author: 'Academic Office',
      content: 'The examination committee has finalized the mid-semester schedule. All students are advised to check their timetables on the student portal and prepare accordingly.'
    },
    {
      id: 'ann-2',
      title: 'Library Hours Extended During Finals Week',
      priority: 'medium',
      category: 'Facilities',
      date: 'Aug 11, 2026',
      author: 'Library Services',
      content: 'The central library will remain open 24 hours during finals week (Aug 18–22). Additional study rooms will be available for group sessions via the library portal.'
    },
    {
      id: 'ann-3',
      title: 'Annual Research Symposium — Call for Papers',
      priority: 'medium',
      category: 'Events',
      date: 'Aug 10, 2026',
      author: 'Research Office',
      content: 'The 14th Annual Research Symposium will be held September 15, 2026. Faculty and graduate students are invited to submit abstracts by August 25.'
    },
    {
      id: 'ann-4',
      title: 'Scholarship Applications Open for Spring 2027',
      priority: 'high',
      category: 'Financial',
      date: 'Aug 8, 2026',
      author: 'Financial Aid',
      content: 'Merit-based and need-based scholarships for Spring 2027 are now accepting applications. Apply through the financial aid portal before September 1, 2026.'
    },
    {
      id: 'ann-5',
      title: 'Campus Fiber Network Upgrade Maintenance Window',
      priority: 'medium',
      category: 'Infrastructure',
      date: 'Aug 6, 2026',
      author: 'IT Infrastructure',
      content: 'Core routing equipment in Science Wing B and Engineering Block will undergo scheduled firmware upgrades this Saturday from 01:00 to 05:00 AM.'
    }
  ],

  notifications: [
    { id: 'notif-1', title: 'Grade Submission Deadline', desc: 'Faculty grade submission for CS401 closes in 48 hours.', time: '10m ago', unread: true },
    { id: 'notif-2', title: 'New Student Enrollment', desc: 'STU009 David Miller enrolled in Structural Engineering.', time: '1h ago', unread: true },
    { id: 'notif-3', title: 'Attendance Alert', desc: 'STU008 Omar Abdullah attendance dropped below 65%.', time: '3h ago', unread: true },
    { id: 'notif-4', title: 'Faculty Meeting', desc: 'Department heads meeting scheduled for Friday at 3:00 PM.', time: '5h ago', unread: true },
    { id: 'notif-5', title: 'System Backup Complete', desc: 'Nightly database snapshot verified and archived.', time: '1d ago', unread: true }
  ],

  schedule: [
    { day: 'Monday', time: '09:00 - 10:30', code: 'CS401', name: 'Advanced Algorithms', room: 'Hall 302', instructor: 'Dr. Sarah Chen' },
    { day: 'Monday', time: '14:00 - 15:00', code: 'BUS201', name: 'Corporate Finance', room: 'Auditorium A', instructor: 'Dr. Priya Sharma' },
    { day: 'Tuesday', time: '09:00 - 10:30', code: 'PHY201', name: 'Quantum Mechanics', room: 'Physics Lab 2', instructor: 'Prof. David Kim' },
    { day: 'Tuesday', time: '11:00 - 12:30', code: 'ENG301', name: 'Structural Engineering', room: 'Hall 108', instructor: 'Prof. James Okafor' },
    { day: 'Wednesday', time: '09:00 - 10:30', code: 'CS401', name: 'Advanced Algorithms', room: 'Hall 302', instructor: 'Dr. Sarah Chen' },
    { day: 'Wednesday', time: '15:00 - 16:30', code: 'HUM101', name: 'World Literature', room: 'Seminar Room 4', instructor: 'Dr. Elena Vasquez' },
    { day: 'Thursday', time: '11:00 - 12:30', code: 'ENG301', name: 'Structural Engineering', room: 'Hall 108', instructor: 'Prof. James Okafor' },
    { day: 'Friday', time: '08:00 - 09:30', code: 'MED401', name: 'Clinical Pharmacology', room: 'Med Annex 12', instructor: 'Prof. Robert Walsh' }
  ]
};
