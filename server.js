const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 9090;
const PUBLIC_DIR = __dirname;

// In-Memory Database initialized with Figma design data
let students = [
  { studentId: 'STU001', name: 'Arjun Patel', initials: 'AP', department: 'Computer Science', year: '3rd Year', gpa: '3.87', attendance: 94, status: 'active' },
  { studentId: 'STU002', name: 'Maria Santos', initials: 'MS', department: 'Engineering', year: '2nd Year', gpa: '3.62', attendance: 88, status: 'active' },
  { studentId: 'STU003', name: 'James Oduya', initials: 'JO', department: 'Business', year: '4th Year', gpa: '3.41', attendance: 79, status: 'active' },
  { studentId: 'STU004', name: 'Yuki Tanaka', initials: 'YT', department: 'Sciences', year: '1st Year', gpa: '3.95', attendance: 97, status: 'active' },
  { studentId: 'STU005', name: 'Fatima Al-Hassan', initials: 'FA', department: 'Medicine', year: '3rd Year', gpa: '3.78', attendance: 92, status: 'active' },
  { studentId: 'STU006', name: 'Lucas Bernardi', initials: 'LB', department: 'Humanities', year: '2nd Year', gpa: '3.15', attendance: 71, status: 'warning' },
  { studentId: 'STU007', name: 'Priya Krishnan', initials: 'PK', department: 'Computer Science', year: '4th Year', gpa: '3.92', attendance: 96, status: 'active' },
  { studentId: 'STU008', name: 'Omar Abdullah', initials: 'OA', department: 'Engineering', year: '1st Year', gpa: '2.87', attendance: 65, status: 'at-risk' }
];

let courses = [
  { code: 'CS401', title: 'Advanced Algorithms', credits: '3 cr', instructor: 'Dr. Sarah Chen', enrolled: 42, schedule: 'Mon/Wed 9:00–10:30', department: 'Computer Science', badgeClass: 'badge-dept-cs' },
  { code: 'ENG301', title: 'Structural Engineering', credits: '4 cr', instructor: 'Prof. James Okafor', enrolled: 38, schedule: 'Tue/Thu 11:00–12:30', department: 'Engineering', badgeClass: 'badge-dept-eng' },
  { code: 'BUS201', title: 'Corporate Finance', credits: '3 cr', instructor: 'Dr. Priya Sharma', enrolled: 65, schedule: 'Mon/Wed/Fri 2:00–3:00', department: 'Business', badgeClass: 'badge-dept-bus' },
  { code: 'PHY201', title: 'Quantum Mechanics', credits: '4 cr', instructor: 'Prof. David Kim', enrolled: 29, schedule: 'Tue/Thu 9:00–10:30', department: 'Sciences', badgeClass: 'badge-dept-sci' },
  { code: 'HUM101', title: 'World Literature', credits: '3 cr', instructor: 'Dr. Elena Vasquez', enrolled: 55, schedule: 'Mon/Wed 3:00–4:30', department: 'Humanities', badgeClass: 'badge-dept-hum' },
  { code: 'MED401', title: 'Clinical Pharmacology', credits: '4 cr', instructor: 'Prof. Robert Walsh', enrolled: 31, schedule: 'Wed/Fri 8:00–9:30', department: 'Medicine', badgeClass: 'badge-dept-med' }
];

let announcements = [
  { id: 1, title: 'Mid-Semester Examination Schedule Published', priority: 'high', category: 'Examinations', date: 'Aug 12, 2026', author: 'Academic Office', content: 'The examination committee has finalized the mid-semester schedule. All students are advised to check their timetables on the student portal and prepare accordingly.' },
  { id: 2, title: 'Library Hours Extended During Finals Week', priority: 'medium', category: 'Facilities', date: 'Aug 11, 2026', author: 'Library Services', content: 'The central library will remain open 24 hours during finals week (Aug 18–22). Additional study rooms will be available for group sessions via the library portal.' },
  { id: 3, title: 'Annual Research Symposium — Call for Papers', priority: 'medium', category: 'Events', date: 'Aug 10, 2026', author: 'Research Office', content: 'The 14th Annual Research Symposium will be held September 15, 2026. Faculty and graduate students are invited to submit abstracts by August 25.' },
  { id: 4, title: 'Scholarship Applications Open for Spring 2027', priority: 'high', category: 'Financial', date: 'Aug 8, 2026', author: 'Financial Aid', content: 'Merit-based and need-based scholarships for Spring 2027 are now accepting applications. Apply through the financial aid portal before September 1, 2026.' }
];

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function parseBody(req, callback) {
  let body = '';
  req.on('data', chunk => { body += chunk.toString(); });
  req.on('end', () => {
    try {
      callback(null, body ? JSON.parse(body) : {});
    } catch (e) {
      callback(e);
    }
  });
}

const server = http.createServer((req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = parsedUrl.pathname;

  // REST API: Dashboard
  if (pathname === '/api/dashboard' && req.method === 'GET') {
    return sendJson(res, 200, {
      success: true,
      data: {
        meta: {
          institution: 'Aurelius College',
          portalName: 'Aurelius College Portal',
          role: 'Administrator',
          currentDate: 'Aug 14, 2026',
          adminInitials: 'AD',
          unreadNotifications: 5
        },
        kpis: [
          { id: 'students', label: 'Total Students', value: '1,247', raw: 1247, trend: '+4.2%', trendType: 'positive', icon: 'users', theme: 'blue' },
          { id: 'courses', label: 'Active Courses', value: '342', raw: 342, trend: '+2.4%', trendType: 'positive', icon: 'book', theme: 'gold' },
          { id: 'faculty', label: 'Faculty Members', value: '87', raw: 87, trend: '+1', trendType: 'positive', icon: 'user-check', theme: 'teal' },
          { id: 'attendance', label: 'Avg. Attendance', value: '89.4%', raw: 89.4, trend: '+1.2%', trendType: 'positive', icon: 'percent', theme: 'purple' }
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
          { grade: 'F', count: 43, color: '#f43f5e', pct: 3.5 }
        ],
        departmentAttendance: [
          { dept: 'Comp. Sci.', rate: 92, label: 'Comp. Sci.' },
          { dept: 'Engineering', rate: 86, label: 'Engineering' },
          { dept: 'Business', rate: 78, label: 'Business' },
          { dept: 'Sciences', rate: 89, label: 'Sciences' },
          { dept: 'Humanities', rate: 76, label: 'Humanities' },
          { dept: 'Medicine', rate: 95, label: 'Medicine' }
        ],
        recentAnnouncements: announcements.slice(0, 3)
      }
    });
  }

  // REST API: Students
  if (pathname === '/api/students') {
    if (req.method === 'GET') {
      const dept = parsedUrl.searchParams.get('department') || 'All';
      const q = (parsedUrl.searchParams.get('query') || '').toLowerCase();
      let resList = students;
      if (dept !== 'All') resList = resList.filter(s => s.department === dept);
      if (q) resList = resList.filter(s => s.name.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q));
      return sendJson(res, 200, { success: true, data: resList });
    }
    if (req.method === 'POST') {
      return parseBody(req, (err, data) => {
        if (err) return sendJson(res, 400, { success: false, message: 'Invalid JSON' });
        const newStu = {
          ...data,
          studentId: data.studentId || `STU${String(students.length + 1).padStart(3, '0')}`,
          initials: data.name ? data.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'ST'
        };
        students.unshift(newStu);
        return sendJson(res, 201, { success: true, message: 'Student enrolled', data: newStu });
      });
    }
  }

  // REST API: Courses
  if (pathname === '/api/courses' && req.method === 'GET') {
    return sendJson(res, 200, { success: true, data: courses });
  }

  // REST API: Announcements
  if (pathname === '/api/announcements' && req.method === 'GET') {
    return sendJson(res, 200, { success: true, data: announcements });
  }

  // Static File Serving
  let relativePath = pathname === '/' ? '/index.html' : pathname;
  let filePath = path.join(PUBLIC_DIR, relativePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  Aurelius College Portal running at http://localhost:${PORT}`);
  console.log(`=======================================================`);
});
