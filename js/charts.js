/* ==========================================================================
   AURELIUS COLLEGE PORTAL — NATIVE SVG CHARTS & VISUALIZATIONS
   ========================================================================== */

/**
 * Render the Enrollment Trend Area & Line Chart
 */
export function renderEnrollmentTrend(container, data) {
  if (!container || !data || data.length === 0) return;

  const width = 500;
  const height = 200;
  const padding = { top: 20, right: 30, bottom: 30, left: 45 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const yMin = 0;
  const yMax = 1400;
  const yTicks = [0, 350, 700, 1050, 1400];

  // Calculate coordinates for points
  const points = data.map((d, i) => {
    const x = padding.left + (i / (data.length - 1)) * chartW;
    const y = padding.top + chartH - ((d.value - yMin) / (yMax - yMin)) * chartH;
    return { x, y, month: d.month, value: d.value };
  });

  // Generate smooth SVG bezier path
  function createSmoothPath(pts) {
    if (pts.length === 0) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? i : i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  const linePath = createSmoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padding.top + chartH} L ${points[0].x} ${padding.top + chartH} Z`;

  let svgHtml = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
      <defs>
        <linearGradient id="enrollmentGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32" />
          <stop offset="60%" stop-color="#38bdf8" stop-opacity="0.08" />
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0" />
        </linearGradient>
      </defs>

      <!-- Grid lines & Y-Axis labels -->
      ${yTicks.map(val => {
        const y = padding.top + chartH - ((val - yMin) / (yMax - yMin)) * chartH;
        return `
          <line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" class="chart-grid-line" />
          <text x="${padding.left - 8}" y="${y + 3}" text-anchor="end" class="chart-axis-text">${val}</text>
        `;
      }).join('')}

      <!-- X-Axis Labels -->
      ${points.map(p => `
        <text x="${p.x}" y="${height - 10}" text-anchor="middle" class="chart-axis-text">${p.month}</text>
      `).join('')}

      <!-- Area & Line -->
      <path d="${areaPath}" class="chart-area" />
      <path d="${linePath}" class="chart-line" />

      <!-- Data Dots with Tooltip triggers -->
      ${points.map((p, idx) => `
        <circle cx="${p.x}" cy="${p.y}" r="4" class="chart-dot" data-month="${p.month}" data-val="${p.value}" data-idx="${idx}" />
      `).join('')}
    </svg>
    <div class="chart-tooltip" id="enrollment-tooltip"></div>
  `;

  container.innerHTML = svgHtml;

  // Tooltip interaction
  const tooltip = container.querySelector('#enrollment-tooltip');
  const dots = container.querySelectorAll('.chart-dot');

  dots.forEach(dot => {
    dot.addEventListener('mouseenter', (e) => {
      const month = dot.getAttribute('data-month');
      const val = dot.getAttribute('data-val');
      const rect = dot.getBoundingClientRect();
      const parentRect = container.getBoundingClientRect();

      tooltip.innerHTML = `<strong>${month}:</strong> ${val} enrolled`;
      tooltip.style.left = `${rect.left - parentRect.left + rect.width / 2}px`;
      tooltip.style.top = `${rect.top - parentRect.top}px`;
      tooltip.classList.add('show');
    });

    dot.addEventListener('mouseleave', () => {
      tooltip.classList.remove('show');
    });
  });
}

/**
 * Render the Grade Distribution Donut Chart
 */
export function renderGradeDistribution(container, data) {
  if (!container || !data || data.length === 0) return;

  const total = data.reduce((acc, d) => acc + d.count, 0);
  const size = 160;
  const center = size / 2;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;
  const segments = data.map(item => {
    const pct = item.count / total;
    const strokeDasharray = `${pct * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativePct * circumference;
    cumulativePct += pct;
    return {
      ...item,
      strokeDasharray,
      strokeDashoffset,
      pctDisplay: (pct * 100).toFixed(1)
    };
  });

  const html = `
    <div class="donut-svg-box">
      <svg viewBox="0 0 ${size} ${size}" class="chart-svg">
        <g transform="rotate(-90 ${center} ${center})">
          ${segments.map(seg => `
            <circle
              cx="${center}"
              cy="${center}"
              r="${radius}"
              stroke="${seg.color}"
              stroke-dasharray="${seg.strokeDasharray}"
              stroke-dashoffset="${seg.strokeDashoffset}"
              class="donut-segment"
              data-grade="${seg.grade}"
              data-count="${seg.count}"
              data-pct="${seg.pctDisplay}%"
            />
          `).join('')}
        </g>
      </svg>
      <div class="chart-tooltip" id="grade-tooltip"></div>
    </div>

    <!-- Grade Legend -->
    <div class="grade-legend-row">
      ${data.map(item => `
        <div class="grade-legend-item">
          <div class="grade-legend-marker" style="background-color: ${item.color};"></div>
          <span class="grade-legend-label">${item.grade}</span>
          <span class="grade-legend-value">${item.count}</span>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;

  // Tooltip interaction
  const tooltip = container.querySelector('#grade-tooltip');
  const segElements = container.querySelectorAll('.donut-segment');

  segElements.forEach(seg => {
    seg.addEventListener('mouseenter', (e) => {
      const grade = seg.getAttribute('data-grade');
      const count = seg.getAttribute('data-count');
      const pct = seg.getAttribute('data-pct');
      tooltip.innerHTML = `<strong>Grade ${grade}:</strong> ${count} students (${pct})`;
      tooltip.style.left = `50%`;
      tooltip.style.top = `50%`;
      tooltip.classList.add('show');
    });

    seg.addEventListener('mouseleave', () => {
      tooltip.classList.remove('show');
    });
  });
}

/**
 * Render Department Attendance Horizontal Bars
 */
export function renderDepartmentAttendance(container, data) {
  if (!container || !data) return;

  const minRate = 60;
  const maxRate = 100;

  const html = `
    <div class="dept-attendance-list">
      ${data.map(item => {
        const fillWidth = Math.max(0, Math.min(100, ((item.rate - minRate) / (maxRate - minRate)) * 100));
        return `
          <div class="dept-attendance-row" title="${item.dept}: ${item.rate}%">
            <span class="dept-label">${item.dept}</span>
            <div class="dept-bar-track">
              <div class="dept-bar-fill" style="width: ${fillWidth}%;"></div>
            </div>
          </div>
        `;
      }).join('')}
      <div class="dept-axis-row">
        <span>60%</span>
        <span>70%</span>
        <span>80%</span>
        <span>90%</span>
        <span>100%</span>
      </div>
    </div>
  `;

  container.innerHTML = html;
}

/**
 * Render Weekly Attendance Bar Chart (CS401 / Selected Course)
 */
export function renderWeeklyAttendance(container, weeklyData) {
  if (!container || !weeklyData || weeklyData.length === 0) return;

  const width = 450;
  const height = 190;
  const padding = { top: 15, right: 20, bottom: 30, left: 35 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const maxVal = 60;
  const yTicks = [0, 15, 30, 45, 60];
  const barWidth = 24;
  const step = chartW / weeklyData.length;

  const svgHtml = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}">
      <!-- Horizontal Gridlines -->
      ${yTicks.map(val => {
        const y = padding.top + chartH - (val / maxVal) * chartH;
        return `
          <line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" class="chart-grid-line" />
          <text x="${padding.left - 6}" y="${y + 3}" text-anchor="end" class="chart-axis-text">${val}</text>
        `;
      }).join('')}

      <!-- Bars -->
      ${weeklyData.map((d, i) => {
        const x = padding.left + i * step + (step - barWidth) / 2;
        const barH = (d.present / maxVal) * chartH;
        const y = padding.top + chartH - barH;
        return `
          <rect
            x="${x}"
            y="${y}"
            width="${barWidth}"
            height="${barH}"
            class="bar-rect"
            data-week="${d.week}"
            data-present="${d.present}"
            data-absent="${d.absent}"
          />
          <text x="${x + barWidth / 2}" y="${height - 10}" text-anchor="middle" class="chart-axis-text">${d.week}</text>
        `;
      }).join('')}
    </svg>
    <div class="chart-tooltip" id="weekly-tooltip"></div>
  `;

  container.innerHTML = svgHtml;

  // Tooltip interaction
  const tooltip = container.querySelector('#weekly-tooltip');
  const bars = container.querySelectorAll('.bar-rect');

  bars.forEach(bar => {
    bar.addEventListener('mouseenter', (e) => {
      const week = bar.getAttribute('data-week');
      const present = bar.getAttribute('data-present');
      const absent = bar.getAttribute('data-absent');
      const rect = bar.getBoundingClientRect();
      const parentRect = container.getBoundingClientRect();

      tooltip.innerHTML = `<strong>${week}:</strong> ${present} Present, ${absent} Absent`;
      tooltip.style.left = `${rect.left - parentRect.left + rect.width / 2}px`;
      tooltip.style.top = `${rect.top - parentRect.top}px`;
      tooltip.classList.add('show');
    });

    bar.addEventListener('mouseleave', () => {
      tooltip.classList.remove('show');
    });
  });
}
