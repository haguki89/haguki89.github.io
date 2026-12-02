function renderGantt() {
  const startInput = document.getElementById('ganttStartDate')?.value || new Date().toISOString().slice(0,10);
  const baseDate = new Date(startInput);
  const weekStart = getWeekRange(baseDate).start;
  const totalWeeks = 10;
  const totalDays = totalWeeks * 7;
  const minDate = new Date(weekStart);
  const maxDate = new Date(minDate);
  maxDate.setDate(minDate.getDate() + totalDays - 1);

  let monthHeader = '<div class="gantt-header-months">';
  let dayHeader = '<div class="gantt-header-days">';
  const dayWidth = 32;

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(minDate);
    d.setDate(minDate.getDate() + i);
    const isMonthStart = (d.getDate() === 1) || (i === 0);
    if (isMonthStart) {
      const left = i * dayWidth;
      monthHeader += `<div class="month-label" style="left:${left}px;">${d.getMonth() + 1}月</div>`;
    }
    dayHeader += `<span>${d.getDate()}</span>`;
  }
  monthHeader += '</div>';
  dayHeader += '</div>';

  const list = getFilteredTickets().filter(t => t.startDate && t.dueDate);
  let rows = '';
  list.forEach(t => {
    const start = new Date(t.startDate);
    const end = new Date(t.dueDate);
    start.setHours(0,0,0,0);
    end.setHours(0,0,0,0);
    if (end < minDate || start > maxDate) return;

    let leftDays = Math.max(0, (start - minDate) / 86400000);
    let widthDays = (end - start) / 86400000 + 1;
    if (start < minDate) {
      widthDays -= (minDate - start) / 86400000;
      leftDays = 0;
    }
    if (end > maxDate) widthDays = (maxDate - Math.max(start, minDate)) / 86400000 + 1;
    widthDays = Math.max(1, widthDays);

    const left = (leftDays / totalDays) * 100;
    const width = (widthDays / totalDays) * 100;
    const label = escapeHtml(t.title) + (t.assignee ? ` (${escapeHtml(t.assignee)})` : '');
    rows += `<div class="gantt-row">
      <div class="gantt-label" title="${label}">${label}</div>
      <div class="gantt-timeline">
        <div class="gantt-bar" style="left:${left}%;width:${width}%">
          <div class="gantt-progress" style="width:${t.progress}%"></div>
        </div>
      </div>
    </div>`;
  });

  const today = new Date();
  today.setHours(0,0,0,0);
  let todayLine = '';
  if (today >= minDate && today <= maxDate) {
    const todayDays = (today - minDate) / 86400000;
    const todayLeft = (todayDays / totalDays) * 100;
    todayLine = `<div class="today-line" style="left:calc(240px + ${todayLeft}%); height:calc(100% + 50px); top:0;"></div>`;
  }

  document.getElementById('content').innerHTML = `<div class="gantt-container" style="position:relative;">
    <div style="margin-bottom:8px;font-size:13px;color:#555;">
      表示期間: ${minDate.getFullYear()}/${minDate.getMonth()+1}/${minDate.getDate()} から 10週間
    </div>
    <div class="toolbar">開始日: <input type="date" id="ganttStartDate" value="${startInput}" onchange="renderGantt()"></div>
    ${monthHeader}${dayHeader}
    <div style="position:relative;">
      ${todayLine}
      ${rows || '<p style="color:#777">表示期間内にタスクがありません</p>'}
    </div>
  </div>`;
}