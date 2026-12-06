const STATUS_LABELS = { todo: '未着手', inprogress: '進行中', done: '完了', hold: '保留' };
const PRIORITY_LABELS = { low: '低', medium: '中', high: '高' };
const STATUS_CLASS = { todo: 'badge-todo', inprogress: 'badge-inprogress', done: 'badge-done', hold: 'badge-hold' };
const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 };

let projects = JSON.parse(localStorage.getItem('projects') || '[]');
let tickets = JSON.parse(localStorage.getItem('tickets') || '[]');
let nextProjectId = parseInt(localStorage.getItem('nextProjectId') || '1');
let nextId = parseInt(localStorage.getItem('nextId') || '1');
let currentProjectId = parseInt(localStorage.getItem('currentProjectId') || '0');
let settingsProjectId = currentProjectId;
let currentView = 'list';
let editingTicketId = null;
let sortKey = null;
let sortAsc = true;
let sidebarCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
let pendingDiffs = [];
let isFullEditMode = false;

// 旧データの担当者を配列に移行
tickets.forEach(t => {
  if (t.assignee && !t.assignees) {
    t.assignees = t.assignee ? [t.assignee] : [];
  }
  if (!t.assignees) t.assignees = [];
});

if (projects.length === 0) {
  projects.push({ id: nextProjectId++, name: 'サンプルイベント', assignees: ['しなの', 'ルルネ', 'まめひなた'], themeColor: '#1b5e20', memo: '' });
  currentProjectId = 1;
  settingsProjectId = 1;
  const today = new Date();
  const fmt = d => d.toISOString().slice(0,10);
  const samples = [
    { title: 'ワールドアセットの選定', status: 'inprogress', priority: 'high', assignees: ['しなの'], startDate: fmt(new Date(today.getTime()-3*86400000)), dueDate: fmt(new Date(today.getTime()+4*86400000)), progress: 40 },
    { title: 'RP指導 まお', status: 'todo', priority: 'medium', assignees: ['ルルネ'], startDate: fmt(new Date(today.getTime()+1*86400000)), dueDate: fmt(new Date(today.getTime()+7*86400000)), progress: 0 },
    { title: 'どんぐり集め', status: 'inprogress', priority: 'high', assignees: ['まめひなた'], startDate: fmt(new Date(today.getTime()-1*86400000)), dueDate: fmt(new Date(today.getTime()+10*86400000)), progress: 60 },
    { title: 'キャスト面接', status: 'todo', priority: 'medium', assignees: ['しなの'], startDate: fmt(new Date(today.getTime()+2*86400000)), dueDate: fmt(new Date(today.getTime()+8*86400000)), progress: 0 },
    { title: 'RP指導 泣夜', status: 'done', priority: 'low', assignees: ['ルルネ'], startDate: fmt(new Date(today.getTime()-7*86400000)), dueDate: fmt(new Date(today.getTime()-2*86400000)), progress: 100 }
  ];
  samples.forEach(s => {
    tickets.push({ id: nextId++, projectId: 1, description: '', parentId: null, ...s, createdAt: new Date().toISOString() });
  });
  saveData();
}

function saveData() {
  localStorage.setItem('projects', JSON.stringify(projects));
  localStorage.setItem('tickets', JSON.stringify(tickets));
  localStorage.setItem('nextProjectId', nextProjectId);
  localStorage.setItem('nextId', nextId);
  localStorage.setItem('currentProjectId', currentProjectId);
  localStorage.setItem('sidebarCollapsed', sidebarCollapsed);
}

function applyThemeColor() {
  const proj = projects.find(p => p.id == currentProjectId);
  const color = proj?.themeColor || '#1b5e20';
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.style.background = color;
}

function getCurrentProject() {
  return projects.find(p => p.id == currentProjectId) || { assignees: [], memo: '' };
}

function getCurrentProjectTickets() {
  return tickets.filter(t => t.projectId == currentProjectId);
}

function getFilteredTickets() {
  const filter = document.getElementById('filterStatus')?.value || '';
  let list = getCurrentProjectTickets();
  if (filter === 'notdone') list = list.filter(t => t.status !== 'done');
  else if (filter) list = list.filter(t => t.status === filter);
  return list;
}

function getHierarchicalTickets(list) {
  const topLevel = list.filter(t => !t.parentId);
  const childrenMap = {};
  list.forEach(t => {
    if (t.parentId) {
      if (!childrenMap[t.parentId]) childrenMap[t.parentId] = [];
      childrenMap[t.parentId].push(t);
    }
  });
  const sortedTop = sortTickets(topLevel, sortKey);
  const result = [];
  sortedTop.forEach(parent => {
    result.push({ ...parent, isChild: false });
    const children = (childrenMap[parent.id] || []).sort((a, b) => a.id - b.id);
    children.forEach(child => result.push({ ...child, isChild: true }));
  });
  const includedIds = new Set(result.map(t => t.id));
  list.filter(t => t.parentId && !includedIds.has(t.id)).forEach(t => {
    result.push({ ...t, isChild: true });
  });
  return result;
}

function formatAssignees(assignees) {
  if (!assignees || assignees.length === 0) return '-';
  return assignees.join(', ');
}

function updateProjectSelect() {
  const select = document.getElementById('projectSelect');
  if (!select) return;
  select.innerHTML = '';
  projects.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    if (p.id == currentProjectId) opt.selected = true;
    select.appendChild(opt);
  });
}

function changeProject() {
  currentProjectId = parseInt(document.getElementById('projectSelect').value);
  saveData();
  applyThemeColor();
  renderCurrent();
}

function toggleSidebar() {
  sidebarCollapsed = !sidebarCollapsed;
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('collapsed', sidebarCollapsed);
  saveData();
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const viewEl = document.getElementById(view + 'View');
  if (viewEl) viewEl.classList.add('active');
  const nav = document.getElementById('nav-' + view);
  if (nav) nav.classList.add('active');
  const showToolbar = !['settings', 'home', 'memo'].includes(view);
  const toolbar = document.getElementById('mainToolbar');
  if (toolbar) toolbar.style.display = showToolbar ? 'flex' : 'none';
  const ganttControls = document.getElementById('ganttControls');
  if (ganttControls) ganttControls.style.display = (view === 'gantt') ? 'inline' : 'none';
  if (view === 'gantt') {
    const today = new Date().toISOString().slice(0,10);
    const startDate = document.getElementById('ganttStartDate');
    if (startDate) startDate.value = today;
  }
  if (view === 'settings') settingsProjectId = currentProjectId;
  renderCurrent();
}

function renderCurrent() {
  applyThemeColor();
  if (currentView === 'home') renderHome();
  else if (currentView === 'list') renderList();
  else if (currentView === 'board') renderBoard();
  else if (currentView === 'gantt') renderGantt();
  else if (currentView === 'memo') renderMemo();
  else if (currentView === 'settings') renderSettings();
}

function getWeekRange(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(d.setDate(diff));
  start.setHours(0,0,0,0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23,59,59,999);
  return { start, end };
}

function renderHome() {
  const today = new Date();
  const week = getWeekRange(today);
  const weekTickets = tickets.filter(t => {
    if (!t.dueDate && !t.startDate) return false;
    const d = new Date(t.dueDate || t.startDate);
    return d >= week.start && d <= week.end;
  });
  let html = `<div class="home-section">
    <h3>イベント一覧</h3>
    <button onclick="openProjectModal()" style="margin-bottom:12px;">＋ イベント追加</button>`;
  projects.forEach(p => {
    const count = tickets.filter(t => t.projectId == p.id).length;
    html += `<div class="project-card ${p.id == currentProjectId ? 'active' : ''}" onclick="selectProjectFromHome(${p.id})">
      <div style="display:flex;align-items:center;gap:8px;">
        <input type="color" class="color-picker" value="${p.themeColor || '#1b5e20'}" onclick="event.stopPropagation()" onchange="changeThemeColor(${p.id}, this.value)">
        <strong>${escapeHtml(p.name)}</strong> （タスク数: ${count}）
      </div>
      <button class="danger" style="padding:4px 10px;font-size:12px;" onclick="event.stopPropagation(); deleteProject(${p.id})">削除</button>
    </div>`;
  });
  html += `</div>`;
  html += `<div class="home-section"><h3>全イベントのメモ</h3>`;
  let hasMemo = false;
  projects.forEach(p => {
    if (p.memo && p.memo.trim()) {
      hasMemo = true;
      html += `<div style="margin-bottom:16px;">
        <strong>${escapeHtml(p.name)}</strong>
        <div class="memo-display">${escapeHtml(p.memo)}</div>
      </div>`;
    }
  });
  if (!hasMemo) html += '<p style="color:#777">登録されているメモはありません</p>';
  html += `</div>`;
  html += `<div class="home-section"><h3>今週のタスク（全イベント）</h3>`;
  if (weekTickets.length === 0) {
    html += '<p style="color:#777">今週のタスクはありません</p>';
  } else {
    html += '<table><thead><tr><th>イベント</th><th>件名</th><th>ステータス</th><th>担当者</th><th>期限</th></tr></thead><tbody>';
    weekTickets.forEach(t => {
      const proj = projects.find(p => p.id == t.projectId);
      html += `<tr>
        <td>${escapeHtml(proj?.name || '-')}</td>
        <td>${escapeHtml(t.title)}</td>
        <td><span class="badge ${STATUS_CLASS[t.status]}">${STATUS_LABELS[t.status]}</span></td>
        <td>${escapeHtml(formatAssignees(t.assignees))}</td>
        <td>${t.dueDate || '-'}</td>
      </tr>`;
    });
    html += '</tbody></table>';
  }
  html += '</div>';
  const homeView = document.getElementById('homeView');
  if (homeView) homeView.innerHTML = html;
}

function changeThemeColor(id, color) {
  const proj = projects.find(p => p.id === id);
  if (proj) {
    proj.themeColor = color;
    saveData();
    if (id == currentProjectId) applyThemeColor();
    renderHome();
  }
}

function selectProjectFromHome(id) {
  currentProjectId = id;
  saveData();
  updateProjectSelect();
  applyThemeColor();
  switchView('list');
}

function deleteProject(id) {
  const proj = projects.find(p => p.id === id);
  if (!proj) return;
  const taskCount = tickets.filter(t => t.projectId === id).length;
  if (confirm(`イベント「${proj.name}」を削除しますか？\n紐づくタスク ${taskCount} 件もすべて削除されます。この操作は取り消せません。`)) {
    projects = projects.filter(p => p.id !== id);
    tickets = tickets.filter(t => t.projectId !== id);
    if (currentProjectId === id) currentProjectId = projects[0]?.id || 0;
    if (settingsProjectId === id) settingsProjectId = projects[0]?.id || 0;
    saveData();
    updateProjectSelect();
    applyThemeColor();
    renderHome();
  }
}

function sortTickets(list, key) {
  if (!key) return [...list].sort((a, b) => a.id - b.id);
  const dir = sortAsc ? 1 : -1;
  return [...list].sort((a, b) => {
    let va = a[key] || '';
    let vb = b[key] || '';
    if (key === 'priority') {
      va = PRIORITY_ORDER[va] || 0;
      vb = PRIORITY_ORDER[vb] || 0;
    } else if (key === 'status') {
      const order = { todo: 1, inprogress: 2, hold: 3, done: 4 };
      va = order[va] || 0;
      vb = order[vb] || 0;
    } else if (key === 'startDate' || key === 'dueDate') {
      va = va ? new Date(va).getTime() : 0;
      vb = vb ? new Date(vb).getTime() : 0;
    }
    if (va < vb) return -1 * dir;
    if (va > vb) return 1 * dir;
    return a.id - b.id;
  });
}

function setSort(key) {
  if (sortKey === key) sortAsc = !sortAsc;
  else { sortKey = key; sortAsc = true; }
  renderList();
}

function isOverdue(t) {
  if (t.status === 'done' || !t.dueDate) return false;
  const due = new Date(t.dueDate);
  due.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}

function renderList() {
  let list = getFilteredTickets();
  list = getHierarchicalTickets(list);
  const icon = (k) => sortKey === k ? (sortAsc ? '▲' : '▼') : '↕';
  let html = `<table><thead><tr>
    <th style="width:60px">ID</th>
    <th onclick="setSort('title')">件名 <span class="sort-icon">${icon('title')}</span></th>
    <th style="width:110px" onclick="setSort('status')">ステータス <span class="sort-icon">${icon('status')}</span></th>
    <th style="width:80px" onclick="setSort('priority')">優先度 <span class="sort-icon">${icon('priority')}</span></th>
    <th style="width:150px" onclick="setSort('assignee')">担当者 <span class="sort-icon">${icon('assignee')}</span></th>
    <th style="width:110px" onclick="setSort('startDate')">開始日 <span class="sort-icon">${icon('startDate')}</span></th>
    <th style="width:110px" onclick="setSort('dueDate')">期限 <span class="sort-icon">${icon('dueDate')}</span></th>
    <th style="width:70px">進捗</th>
  </tr></thead><tbody>`;
  list.forEach(t => {
    const overdueClass = isOverdue(t) ? 'overdue' : '';
    const titleClass = t.isChild ? 'child-task' : '';
    const indicator = t.isChild ? '<span class="child-indicator">└</span>' : '';
    html += `<tr class="task-row" onclick="openTaskView(${t.id})">
      <td>${t.id}</td>
      <td class="${titleClass}">${indicator}${escapeHtml(t.title)}</td>
      <td><span class="badge ${STATUS_CLASS[t.status]}">${STATUS_LABELS[t.status]}</span></td>
      <td class="priority-${t.priority}">${PRIORITY_LABELS[t.priority]}</td>
      <td>${escapeHtml(formatAssignees(t.assignees))}</td>
      <td>${t.startDate || '-'}</td>
      <td class="${overdueClass}">${t.dueDate || '-'}</td>
      <td>${t.progress}%</td>
    </tr>`;
  });
  html += '</tbody></table>';
  if (list.length === 0) html = '<p style="color:#777">タスクがありません</p>';
  const listView = document.getElementById('listView');
  if (listView) listView.innerHTML = html;
}

function renderBoard() {
  const statuses = ['todo', 'inprogress', 'done', 'hold'];
  let html = '<div class="board">';
  statuses.forEach(status => {
    const items = getFilteredTickets().filter(t => t.status === status);
    html += `<div class="column" data-status="${status}" ondragover="event.preventDefault()" ondrop="onDrop(event, '${status}')">
      <h3>${STATUS_LABELS[status]} <span style="font-weight:normal;font-size:13px;color:#555">(${items.length})</span></h3>`;
    items.forEach(t => {
      html += `<div class="ticket" draggable="true" ondragstart="onDragStart(event, ${t.id})" onclick="openTaskView(${t.id})">
        <div class="ticket-title">${escapeHtml(t.title)}</div>
        <div class="ticket-meta">
          <span class="badge ${STATUS_CLASS[t.status]}" style="font-size:11px;padding:1px 8px">${STATUS_LABELS[t.status]}</span>
          &nbsp; ${escapeHtml(formatAssignees(t.assignees))} ・ ${PRIORITY_LABELS[t.priority]} ・ ${t.progress}%${t.dueDate ? ' ・ ' + t.dueDate : ''}
        </div>
      </div>`;
    });
    html += '</div>';
  });
  html += '</div>';
  const boardView = document.getElementById('boardView');
  if (boardView) boardView.innerHTML = html;
}

function onDragStart(e, id) { e.dataTransfer.setData('text/plain', id); }
function onDrop(e, newStatus) {
  e.preventDefault();
  const id = parseInt(e.dataTransfer.getData('text/plain'));
  const ticket = tickets.find(t => t.id === id);
  if (ticket && ticket.status !== newStatus) {
    ticket.status = newStatus;
    saveData();
    renderBoard();
  }
}

function renderGantt() {
  const startInput = document.getElementById('ganttStartDate')?.value;
  if (!startInput) return;
  const baseDate = new Date(startInput);
  const weekStart = getWeekRange(baseDate).start;
  const totalWeeks = 10;
  const totalDays = totalWeeks * 7;
  const minDate = new Date(weekStart);
  const maxDate = new Date(minDate);
  maxDate.setDate(minDate.getDate() + totalDays - 1);
  const dayWidth = 32;
  const totalWidth = totalDays * dayWidth;
  let monthHeader = '<div class="gantt-header-months">';
  let dayHeader = '<div class="gantt-header-days">';
  let vlines = '';
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(minDate);
    d.setDate(minDate.getDate() + i);
    if (d.getDate() === 1 || i === 0) {
      const left = i * dayWidth;
      monthHeader += `<div class="month-label" style="left:${left}px;">${d.getMonth() + 1}月</div>`;
    }
    const dayOfWeek = d.getDay();
    const dayClass = dayOfWeek === 6 ? 'gantt-day-sat' : (dayOfWeek === 0 ? 'gantt-day-sun' : '');
    dayHeader += `<span class="${dayClass}" style="width:${dayWidth}px;">${d.getDate()}</span>`;
    vlines += `<div class="gantt-vline" style="left:${i * dayWidth}px;"></div>`;
  }
  monthHeader += '</div>';
  dayHeader += '</div>';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let todayLine = '';
  if (today >= minDate && today <= maxDate) {
    const todayDays = Math.round((today - minDate) / 86400000);
    todayLine = `<div class="today-line" style="left:${todayDays * dayWidth}px;"></div>`;
  }
  let list = getHierarchicalTickets(getFilteredTickets());
  let leftRows = '';
  let rightRows = '';
  list.forEach(t => {
    const titleClass = t.isChild ? 'gantt-title child' : 'gantt-title';
    leftRows += `
      <div class="gantt-left-row">
        <div class="${titleClass}">${t.isChild ? '└ ' : ''}${escapeHtml(t.title)}</div>
        <div class="gantt-assignee">${escapeHtml(formatAssignees(t.assignees))}</div>
      </div>`;
    let barHtml = '';
    if (t.startDate && t.dueDate) {
      const start = new Date(t.startDate);
      const end = new Date(t.dueDate);
      start.setHours(0,0,0,0);
      end.setHours(0,0,0,0);
      if (!(end < minDate || start > maxDate)) {
        let leftDays = Math.max(0, (start - minDate) / 86400000);
        let widthDays = (end - start) / 86400000 + 1;
        if (start < minDate) {
          widthDays -= (minDate - start) / 86400000;
          leftDays = 0;
        }
        if (end > maxDate) widthDays = (maxDate - Math.max(start, minDate)) / 86400000 + 1;
        widthDays = Math.max(1, widthDays);
        const left = leftDays * dayWidth;
        const width = widthDays * dayWidth;
        barHtml = `<div class="gantt-bar" style="left:${left}px;width:${width}px;">
          <div class="gantt-progress" style="width:${t.progress || 0}%"></div>
        </div>`;
      }
    }
    rightRows += `<div class="gantt-bar-row">${barHtml}</div>`;
  });
  if (!leftRows) {
    leftRows = '<div class="gantt-left-row"><div class="gantt-title">タスクがありません</div><div class="gantt-assignee"></div></div>';
    rightRows = '<div class="gantt-bar-row"></div>';
  }
  const ganttView = document.getElementById('ganttView');
  if (ganttView) {
    ganttView.innerHTML = `
      <div class="gantt-container">
        <div class="gantt-period">
          表示期間: ${minDate.getFullYear()}/${minDate.getMonth() + 1}/${minDate.getDate()} から 10週間
        </div>
        <div class="gantt-header-row">
          <div class="gantt-fixed-header">
            <div class="title-col">件名</div>
            <div class="assignee-col">担当</div>
          </div>
          <div class="gantt-scroll-header">
            <div style="min-width:${totalWidth}px;">
              ${monthHeader}
              ${dayHeader}
            </div>
          </div>
        </div>
        <div class="gantt-body-row">
          <div class="gantt-fixed-body">
            ${leftRows}
          </div>
          <div class="gantt-scroll-body">
            <div style="min-width:${totalWidth}px; position:relative;">
              <div class="gantt-grid">
                ${vlines}
                ${todayLine}
              </div>
              ${rightRows}
            </div>
          </div>
        </div>
      </div>`;
  }
  setTimeout(() => {
    const headerScroll = document.querySelector('.gantt-scroll-header');
    const bodyScroll = document.querySelector('.gantt-scroll-body');
    if (headerScroll && bodyScroll) {
      headerScroll.onscroll = () => { bodyScroll.scrollLeft = headerScroll.scrollLeft; };
      bodyScroll.onscroll = () => { headerScroll.scrollLeft = bodyScroll.scrollLeft; };
    }
  }, 0);
}

function renderMemo() {
  const proj = getCurrentProject();
  let html = `<div class="memo-section">
    <h3>メモ</h3>
    <div style="margin-bottom:12px;">
      登録先イベント:
      <select id="memoProjectSelect" onchange="changeMemoProject()" style="min-width:200px; margin-left:8px;">
        ${projects.map(p => `<option value="${p.id}" ${p.id == currentProjectId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
      </select>
    </div>
    <textarea id="memoText" rows="18" style="width:100%; font-size:14px;" oninput="saveMemo()">${escapeHtml(proj.memo || '')}</textarea>
    <p style="font-size:12px;color:#777;margin-top:8px;">自動保存されます</p>
  </div>`;
  const memoView = document.getElementById('memoView');
  if (memoView) memoView.innerHTML = html;
}

function changeMemoProject() {
  currentProjectId = parseInt(document.getElementById('memoProjectSelect').value);
  saveData();
  updateProjectSelect();
  applyThemeColor();
  renderMemo();
}

function saveMemo() {
  const proj = projects.find(p => p.id == currentProjectId);
  if (proj) {
    const memoText = document.getElementById('memoText');
    if (memoText) proj.memo = memoText.value;
    saveData();
  }
}

function openNewTaskModal() {
  editingTicketId = null;
  isFullEditMode = true;
  renderTaskModal();
  document.getElementById('taskModal').style.display = 'block';
}

function openTaskView(id) {
  editingTicketId = id;
  isFullEditMode = false;
  renderTaskModal();
  document.getElementById('taskModal').style.display = 'block';
}

function closeTaskModal() {
  document.getElementById('taskModal').style.display = 'none';
  editingTicketId = null;
}

function switchToFullEdit() {
  isFullEditMode = true;
  renderTaskModal();
}

function createFromReference() {
  if (!editingTicketId) return;
  const original = tickets.find(t => t.id === editingTicketId);
  if (!original) return;
  editingTicketId = null;
  isFullEditMode = true;
  window._tempReference = { ...original, id: undefined };
  renderTaskModal();
}

function buildAssigneeRows(proj, selectedAssignees = []) {
  const list = selectedAssignees.length > 0 ? selectedAssignees : [''];
  return list.map((sel, idx) => `
    <div class="assignee-row" style="display:flex; gap:6px; margin-bottom:6px; align-items:center;">
      <select class="assignee-select" style="flex:1;">
        <option value="">未設定</option>
        ${(proj.assignees || []).map(a => `<option value="${escapeHtml(a)}" ${sel === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
      </select>
      <button type="button" class="secondary" style="padding:4px 10px;" onclick="removeAssigneeRow(this)">－</button>
      ${idx === list.length - 1 ? `<button type="button" style="padding:4px 10px;" onclick="addAssigneeRow()">＋</button>` : ''}
    </div>
  `).join('');
}

function renderTaskModal() {
  const isNew = editingTicketId === null;
  let t = isNew ? (window._tempReference || {}) : tickets.find(x => x.id === editingTicketId) || {};
  if (window._tempReference && isNew) {
    t = window._tempReference;
    delete window._tempReference;
  }
  const targetProjectId = isNew ? (t.projectId || currentProjectId) : t.projectId;
  const proj = projects.find(p => p.id == targetProjectId) || { assignees: [] };
  const possibleParents = tickets.filter(x => 
    x.projectId == targetProjectId && 
    x.id !== editingTicketId && 
    !x.parentId
  );

  document.getElementById('taskModalTitle').textContent = isNew ? '新規タスク' : (isFullEditMode ? 'タスク編集' : 'タスク照会');

  const assigneeRowsHtml = buildAssigneeRows(proj, t.assignees || []);

  let bodyHtml = '';
  if (isFullEditMode || isNew) {
    bodyHtml = `
      <div class="form-group"><label>登録先イベント *</label>
        <select id="targetProject" onchange="updateAssigneeOnProjectChange()">
          ${projects.map(p => `<option value="${p.id}" ${p.id == targetProjectId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>親タスク</label>
        <select id="parentId">
          <option value="">（親タスクなし）</option>
          ${possibleParents.map(p => `<option value="${p.id}" ${t.parentId == p.id ? 'selected' : ''}>#${p.id} ${escapeHtml(p.title)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>タイトル *</label><input type="text" id="title" value="${escapeHtml(t.title || '')}" required></div>
      <div class="form-group"><label>説明</label><textarea id="description" rows="4">${escapeHtml(t.description || '')}</textarea></div>
      <div class="form-group"><label>担当者</label>
        <div id="assigneeContainer">${assigneeRowsHtml}</div>
      </div>
      <div class="form-group"><label>ステータス</label>
        <select id="status">
          <option value="todo" ${t.status==='todo'?'selected':''}>未着手</option>
          <option value="inprogress" ${t.status==='inprogress'?'selected':''}>進行中</option>
          <option value="done" ${t.status==='done'?'selected':''}>完了</option>
          <option value="hold" ${t.status==='hold'?'selected':''}>保留</option>
        </select>
      </div>
      <div class="form-group"><label>優先度</label>
        <select id="priority">
          <option value="low" ${t.priority==='low'?'selected':''}>低</option>
          <option value="medium" ${t.priority==='medium'?'selected':''}>中</option>
          <option value="high" ${t.priority==='high'?'selected':''}>高</option>
        </select>
      </div>
      <div class="form-group"><label>開始日</label><input type="date" id="startDate" value="${t.startDate || ''}"></div>
      <div class="form-group"><label>期限</label><input type="date" id="dueDate" value="${t.dueDate || ''}"></div>
      <div class="form-group"><label>進捗率 (%)</label><input type="number" id="progress" min="0" max="100" value="${t.progress || 0}"></div>
    `;
  } else {
    bodyHtml = `
      <div class="form-group"><label>タイトル</label><div class="view-only">${escapeHtml(t.title || '')}</div></div>
      <div class="form-group"><label>説明</label><div class="view-only" style="white-space:pre-wrap;">${escapeHtml(t.description || '') || '-'}</div></div>
      <div class="form-group"><label>担当者</label>
        <div id="assigneeContainer">${assigneeRowsHtml}</div>
      </div>
      <div class="form-group"><label>ステータス</label>
        <select id="status">
          <option value="todo" ${t.status==='todo'?'selected':''}>未着手</option>
          <option value="inprogress" ${t.status==='inprogress'?'selected':''}>進行中</option>
          <option value="done" ${t.status==='done'?'selected':''}>完了</option>
          <option value="hold" ${t.status==='hold'?'selected':''}>保留</option>
        </select>
      </div>
      <div class="form-group"><label>優先度</label>
        <select id="priority">
          <option value="low" ${t.priority==='low'?'selected':''}>低</option>
          <option value="medium" ${t.priority==='medium'?'selected':''}>中</option>
          <option value="high" ${t.priority==='high'?'selected':''}>高</option>
        </select>
      </div>
      <div class="form-group"><label>開始日</label><input type="date" id="startDate" value="${t.startDate || ''}"></div>
      <div class="form-group"><label>期限</label><input type="date" id="dueDate" value="${t.dueDate || ''}"></div>
      <div class="form-group"><label>進捗率 (%)</label><input type="number" id="progress" min="0" max="100" value="${t.progress || 0}"></div>
    `;
  }

  document.getElementById('taskModalBody').innerHTML = bodyHtml;

  let actions = '';
  if (isNew || isFullEditMode) {
    actions = `
      <button type="button" class="secondary" onclick="closeTaskModal()">キャンセル</button>
      ${!isNew ? `<button type="button" class="danger" onclick="deleteCurrent()">削除</button>` : ''}
      <button type="button" onclick="saveTicketFromModal()">保存</button>
    `;
  } else {
    actions = `
      <button type="button" class="secondary" onclick="closeTaskModal()">閉じる</button>
      <button type="button" class="danger" onclick="deleteCurrent()">削除</button>
      <button type="button" onclick="createFromReference()">参照作成</button>
      <button type="button" onclick="switchToFullEdit()">編集</button>
      <button type="button" onclick="savePartialFromModal()">更新</button>
    `;
  }
  document.getElementById('taskModalActions').innerHTML = actions;
}

function addAssigneeRow() {
  const container = document.getElementById('assigneeContainer');
  if (!container) return;
  const proj = getCurrentProject();
  const div = document.createElement('div');
  div.className = 'assignee-row';
  div.style.cssText = 'display:flex; gap:6px; margin-bottom:6px; align-items:center;';
  div.innerHTML = `
    <select class="assignee-select" style="flex:1;">
      <option value="">未設定</option>
      ${(proj.assignees || []).map(a => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('')}
    </select>
    <button type="button" class="secondary" style="padding:4px 10px;" onclick="removeAssigneeRow(this)">－</button>
    <button type="button" style="padding:4px 10px;" onclick="addAssigneeRow()">＋</button>
  `;
  const lastBtn = container.querySelector('.assignee-row:last-child button:last-child');
  if (lastBtn && lastBtn.textContent === '＋') lastBtn.remove();
  container.appendChild(div);
}

function removeAssigneeRow(btn) {
  const row = btn.closest('.assignee-row');
  if (row) row.remove();
  const container = document.getElementById('assigneeContainer');
  if (!container) return;
  const rows = container.querySelectorAll('.assignee-row');
  if (rows.length === 0) {
    addAssigneeRow();
    return;
  }
  const lastRow = rows[rows.length - 1];
  if (!lastRow.querySelector('button:last-child') || lastRow.querySelector('button:last-child').textContent !== '＋') {
    const plus = document.createElement('button');
    plus.type = 'button';
    plus.style.padding = '4px 10px';
    plus.textContent = '＋';
    plus.onclick = addAssigneeRow;
    lastRow.appendChild(plus);
  }
}

function getSelectedAssignees() {
  const selects = document.querySelectorAll('.assignee-select');
  const result = [];
  selects.forEach(sel => {
    if (sel.value) result.push(sel.value);
  });
  return [...new Set(result)];
}

function updateAssigneeOnProjectChange() {
  const projId = document.getElementById('targetProject')?.value;
  if (!projId) return;
  const proj = projects.find(p => p.id == projId) || { assignees: [] };
  const container = document.getElementById('assigneeContainer');
  if (!container) return;
  const current = getSelectedAssignees();
  container.innerHTML = '';
  const list = current.length > 0 ? current : [''];
  list.forEach((sel, idx) => {
    const div = document.createElement('div');
    div.className = 'assignee-row';
    div.style.cssText = 'display:flex; gap:6px; margin-bottom:6px; align-items:center;';
    div.innerHTML = `
      <select class="assignee-select" style="flex:1;">
        <option value="">未設定</option>
        ${(proj.assignees || []).map(a => `<option value="${escapeHtml(a)}" ${sel === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
      </select>
      <button type="button" class="secondary" style="padding:4px 10px;" onclick="removeAssigneeRow(this)">－</button>
      ${idx === list.length - 1 ? `<button type="button" style="padding:4px 10px;" onclick="addAssigneeRow()">＋</button>` : ''}
    `;
    container.appendChild(div);
  });
}

function saveTicketFromModal() {
  const targetProjectId = parseInt(document.getElementById('targetProject')?.value || currentProjectId);
  const parentIdVal = document.getElementById('parentId')?.value;
  const data = {
    title: document.getElementById('title')?.value.trim() || '',
    description: document.getElementById('description')?.value.trim() || '',
    assignees: getSelectedAssignees(),
    status: document.getElementById('status')?.value || 'todo',
    priority: document.getElementById('priority')?.value || 'medium',
    startDate: document.getElementById('startDate')?.value || '',
    dueDate: document.getElementById('dueDate')?.value || '',
    progress: parseInt(document.getElementById('progress')?.value) || 0,
    projectId: targetProjectId,
    parentId: parentIdVal ? parseInt(parentIdVal) : null
  };
  if (!data.title) {
    alert('タイトルは必須です');
    return;
  }
  if (editingTicketId) {
    const idx = tickets.findIndex(t => t.id == editingTicketId);
    if (idx !== -1) tickets[idx] = { ...tickets[idx], ...data };
  } else {
    tickets.push({ id: nextId++, ...data, createdAt: new Date().toISOString() });
  }
  saveData();
  closeTaskModal();
  renderCurrent();
}

function savePartialFromModal() {
  if (!editingTicketId) return;
  const idx = tickets.findIndex(t => t.id == editingTicketId);
  if (idx === -1) return;
  tickets[idx] = {
    ...tickets[idx],
    assignees: getSelectedAssignees(),
    status: document.getElementById('status')?.value || 'todo',
    priority: document.getElementById('priority')?.value || 'medium',
    startDate: document.getElementById('startDate')?.value || '',
    dueDate: document.getElementById('dueDate')?.value || '',
    progress: parseInt(document.getElementById('progress')?.value) || 0
  };
  saveData();
  closeTaskModal();
  renderCurrent();
}

function deleteCurrent() {
  if (confirm('本当に削除しますか？\n（子タスクがある場合、子タスクの親設定は解除されます）')) {
    tickets.forEach(t => {
      if (t.parentId === editingTicketId) t.parentId = null;
    });
    tickets = tickets.filter(t => t.id !== editingTicketId);
    saveData();
    closeTaskModal();
    renderCurrent();
  }
}

function renderSettings() {
  const proj = projects.find(p => p.id == settingsProjectId) || { assignees: [] };
  let html = `
    <div class="settings-section">
      <h3>担当者管理</h3>
      <div style="margin-bottom:12px;">
        イベント選択:
        <select id="settingsProjectSelect" onchange="changeSettingsProject()" style="min-width:180px;">
          ${projects.map(p => `<option value="${p.id}" ${p.id==settingsProjectId?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="assignee-list">
        ${(proj.assignees || []).map(a => `<span class="assignee-tag">${escapeHtml(a)} <button style="background:none;color:#d32f2f;border:none;cursor:pointer;padding:0 4px;" onclick="removeAssignee('${escapeHtml(a)}')">×</button></span>`).join('') || '<span style="color:#777">担当者が登録されていません</span>'}
      </div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <input type="text" id="newAssignee" placeholder="新しい担当者名" style="flex:1;">
        <button onclick="addAssignee()">追加</button>
      </div>
    </div>
    <div class="settings-section">
      <h3>データ管理</h3>
      <button class="secondary" onclick="exportData()">全データをエクスポート</button>
      <input type="file" id="importFileSettings" accept=".json" style="display:none" onchange="importData(event)">
      <button class="secondary" onclick="document.getElementById('importFileSettings').click()">全データをインポート</button>
    </div>
    <div class="settings-section">
      <h3>データ同期（選択イベント）</h3>
      <p style="font-size:13px; color:#555; margin-top:0;">選択中のイベントのデータをエクスポート／インポートして差分同期します。</p>
      <div style="margin-bottom:12px;">
        対象イベント:
        <select id="syncProjectSelect" onchange="changeSyncProject()" style="min-width:180px;">
          ${projects.map(p => `<option value="${p.id}" ${p.id==settingsProjectId?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>
      <button class="secondary" onclick="exportProjectData()">このイベントをエクスポート</button>
      <input type="file" id="syncImportFile" accept=".json" style="display:none" onchange="importProjectData(event)">
      <button class="secondary" onclick="document.getElementById('syncImportFile').click()">このイベントのデータをインポート（差分確認）</button>
    </div>
    <div class="settings-section">
      <h3>イベント一覧</h3>`;
  projects.forEach(p => {
    html += `<div style="margin:8px 0;">${escapeHtml(p.name)} ${p.id == currentProjectId ? '<strong>（選択中）</strong>' : ''}</div>`;
  });
  html += `</div>`;
  const settingsView = document.getElementById('settingsView');
  if (settingsView) settingsView.innerHTML = html;
}

function changeSettingsProject() {
  settingsProjectId = parseInt(document.getElementById('settingsProjectSelect').value);
  renderSettings();
}

function changeSyncProject() {
  settingsProjectId = parseInt(document.getElementById('syncProjectSelect').value);
  renderSettings();
}

function addAssignee() {
  const name = document.getElementById('newAssignee').value.trim();
  if (!name) return;
  const proj = projects.find(p => p.id == settingsProjectId);
  if (!proj) return;
  if (!proj.assignees) proj.assignees = [];
  if (!proj.assignees.includes(name)) proj.assignees.push(name);
  saveData();
  renderSettings();
}

function removeAssignee(name) {
  const proj = projects.find(p => p.id == settingsProjectId);
  if (proj && proj.assignees) {
    proj.assignees = proj.assignees.filter(a => a !== name);
    saveData();
    renderSettings();
  }
}

function openProjectModal() {
  const nameInput = document.getElementById('projectName');
  if (nameInput) nameInput.value = '';
  const modal = document.getElementById('projectModal');
  if (modal) modal.style.display = 'block';
}
function closeProjectModal() { 
  const modal = document.getElementById('projectModal');
  if (modal) modal.style.display = 'none'; 
}
function saveProject(e) {
  e.preventDefault();
  const name = document.getElementById('projectName').value.trim();
  if (!name) return;
  const newId = nextProjectId++;
  projects.push({ id: newId, name, assignees: [], themeColor: '#1b5e20', memo: '' });
  currentProjectId = newId;
  settingsProjectId = newId;
  saveData();
  updateProjectSelect();
  applyThemeColor();
  closeProjectModal();
  renderHome();
}

function exportData() {
  const blob = new Blob([JSON.stringify({ projects, tickets, nextProjectId, nextId, currentProjectId }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'gumTask-backup.json';
  a.click();
}

function exportProjectData() {
  const proj = projects.find(p => p.id == settingsProjectId);
  if (!proj) {
    alert('イベントが選択されていません');
    return;
  }
  const projTickets = tickets.filter(t => t.projectId == settingsProjectId).map(t => ({...t}));
  const data = {
    type: 'project-sync',
    project: {
      id: proj.id,
      name: proj.name,
      assignees: proj.assignees || [],
      themeColor: proj.themeColor || '#1b5e20',
      memo: proj.memo || ''
    },
    tickets: projTickets
  };
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const safeName = (proj.name || 'event').replace(/[\\/:*?"<>|]/g, '_');
  a.download = `gumTask-${safeName}-sync.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    try {
      const data = JSON.parse(ev.target.result);
      if (Array.isArray(data.projects) && Array.isArray(data.tickets)) {
        projects = data.projects;
        tickets = data.tickets;
        tickets.forEach(t => {
          if (t.assignee && !t.assignees) t.assignees = t.assignee ? [t.assignee] : [];
          if (!t.assignees) t.assignees = [];
        });
        nextProjectId = data.nextProjectId || nextProjectId;
        nextId = data.nextId || nextId;
        currentProjectId = data.currentProjectId || (projects[0]?.id || 0);
        settingsProjectId = currentProjectId;
        saveData();
        updateProjectSelect();
        applyThemeColor();
        renderCurrent();
        alert('インポートしました');
      } else {
        alert('全データ用のファイルではありません');
      }
    } catch (err) {
      alert('ファイルの形式が正しくありません\n' + err.message);
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function importProjectData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    try {
      const text = (ev.target.result || '').trim();
      if (!text) {
        alert('ファイルが空です');
        return;
      }
      const data = JSON.parse(text);
      if (data.type !== 'project-sync' || !data.project || !Array.isArray(data.tickets)) {
        alert('プロジェクト同期用ファイルではありません');
        return;
      }
      showDiffModal(data);
    } catch (err) {
      alert('ファイルの形式が正しくありません\n詳細: ' + err.message);
    }
  };
  reader.readAsText(file, 'UTF-8');
  e.target.value = '';
}

function showDiffModal(imported) {
  const currentProj = projects.find(p => p.id == settingsProjectId);
  const currentTickets = tickets.filter(t => t.projectId == settingsProjectId);
  const importedProj = imported.project;
  const importedTickets = imported.tickets;

  pendingDiffs = [];
  let html = '';

  if (currentProj) {
    if (currentProj.name !== importedProj.name) {
      pendingDiffs.push({ type: 'project', field: 'name', old: currentProj.name, new: importedProj.name, key: 'proj-name' });
      html += `<div class="diff-item diff-modify"><label><input type="checkbox" data-key="proj-name" checked> イベント名: 「${escapeHtml(currentProj.name)}」 → 「${escapeHtml(importedProj.name)}」</label></div>`;
    }
    if ((currentProj.memo || '') !== (importedProj.memo || '')) {
      pendingDiffs.push({ type: 'project', field: 'memo', old: currentProj.memo, new: importedProj.memo, key: 'proj-memo' });
      html += `<div class="diff-item diff-modify"><label><input type="checkbox" data-key="proj-memo" checked> メモを更新</label></div>`;
    }
    if ((currentProj.themeColor || '#1b5e20') !== (importedProj.themeColor || '#1b5e20')) {
      pendingDiffs.push({ type: 'project', field: 'themeColor', old: currentProj.themeColor, new: importedProj.themeColor, key: 'proj-color' });
      html += `<div class="diff-item diff-modify"><label><input type="checkbox" data-key="proj-color" checked> テーマカラーを更新</label></div>`;
    }
    const currAssignees = new Set(currentProj.assignees || []);
    const impAssignees = new Set(importedProj.assignees || []);
    impAssignees.forEach(a => {
      if (!currAssignees.has(a)) {
        pendingDiffs.push({ type: 'assignee-add', value: a, key: `assignee-add-${a}` });
        html += `<div class="diff-item diff-add"><label><input type="checkbox" data-key="assignee-add-${a}" checked> 担当者を追加: ${escapeHtml(a)}</label></div>`;
      }
    });
    currAssignees.forEach(a => {
      if (!impAssignees.has(a)) {
        pendingDiffs.push({ type: 'assignee-remove', value: a, key: `assignee-remove-${a}` });
        html += `<div class="diff-item diff-delete"><label><input type="checkbox" data-key="assignee-remove-${a}"> 担当者を削除: ${escapeHtml(a)}</label></div>`;
      }
    });
  }

  const currMap = new Map(currentTickets.map(t => [t.id, t]));
  const impMap = new Map(importedTickets.map(t => [t.id, t]));

  importedTickets.forEach(imp => {
    const curr = currMap.get(imp.id);
    if (!curr) {
      pendingDiffs.push({ type: 'ticket-add', ticket: imp, key: `ticket-add-${imp.id}` });
      html += `<div class="diff-item diff-add"><label><input type="checkbox" data-key="ticket-add-${imp.id}" checked> タスク追加: #${imp.id} ${escapeHtml(imp.title)}</label></div>`;
    } else {
      const changes = [];
      ['title','description','status','priority','startDate','dueDate','progress','parentId'].forEach(f => {
        if (String(curr[f] || '') !== String(imp[f] || '')) changes.push(f);
      });
      if (JSON.stringify(curr.assignees || []) !== JSON.stringify(imp.assignees || [])) changes.push('assignees');
      if (changes.length > 0) {
        pendingDiffs.push({ type: 'ticket-modify', id: imp.id, ticket: imp, key: `ticket-mod-${imp.id}` });
        html += `<div class="diff-item diff-modify"><label><input type="checkbox" data-key="ticket-mod-${imp.id}" checked> タスク更新: #${imp.id} ${escapeHtml(imp.title)}（${changes.join(', ')}）</label></div>`;
      }
    }
  });

  currentTickets.forEach(curr => {
    if (!impMap.has(curr.id)) {
      pendingDiffs.push({ type: 'ticket-delete', id: curr.id, key: `ticket-del-${curr.id}` });
      html += `<div class="diff-item diff-delete"><label><input type="checkbox" data-key="ticket-del-${curr.id}"> タスク削除: #${curr.id} ${escapeHtml(curr.title)}</label></div>`;
    }
  });

  if (!html) html = '<p>差分はありません</p>';

  const diffContent = document.getElementById('diffContent');
  const diffModal = document.getElementById('diffModal');
  if (diffContent && diffModal) {
    diffContent.innerHTML = html;
    diffModal.style.display = 'block';
  } else {
    alert('差分表示用の要素が見つかりません。ページを再読み込みしてください。');
  }
}

function closeDiffModal() {
  const modal = document.getElementById('diffModal');
  if (modal) modal.style.display = 'none';
  pendingDiffs = [];
}

function applySelectedDiffs() {
  const checked = new Set();
  document.querySelectorAll('#diffContent input[type="checkbox"]:checked').forEach(cb => {
    checked.add(cb.dataset.key);
  });

  const proj = projects.find(p => p.id == settingsProjectId);
  if (!proj) return;

  pendingDiffs.forEach(diff => {
    if (!checked.has(diff.key)) return;
    if (diff.type === 'project') {
      proj[diff.field] = diff.new;
    } else if (diff.type === 'assignee-add') {
      if (!proj.assignees) proj.assignees = [];
      if (!proj.assignees.includes(diff.value)) proj.assignees.push(diff.value);
    } else if (diff.type === 'assignee-remove') {
      proj.assignees = (proj.assignees || []).filter(a => a !== diff.value);
    } else if (diff.type === 'ticket-add') {
      const newTicket = { ...diff.ticket, projectId: settingsProjectId };
      if (!newTicket.assignees) newTicket.assignees = [];
      if (!tickets.some(t => t.id === newTicket.id)) {
        tickets.push(newTicket);
        if (newTicket.id >= nextId) nextId = newTicket.id + 1;
      }
    } else if (diff.type === 'ticket-modify') {
      const idx = tickets.findIndex(t => t.id === diff.id);
      if (idx !== -1) {
        const updated = { ...tickets[idx], ...diff.ticket, projectId: settingsProjectId };
        if (!updated.assignees) updated.assignees = [];
        tickets[idx] = updated;
      }
    } else if (diff.type === 'ticket-delete') {
      tickets = tickets.filter(t => t.id !== diff.id);
    }
  });

  saveData();
  closeDiffModal();
  alert('選択した変更を反映しました');
  renderSettings();
  if (['list', 'gantt', 'board', 'home'].includes(currentView)) renderCurrent();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

// ===== 一括登録関連 =====
let bulkRowCount = 0;

function openBulkModal() {
  const modal = document.getElementById('bulkModal');
  if (!modal) return;
  document.getElementById('bulkTableBody').innerHTML = '';
  bulkRowCount = 0;
  for (let i = 0; i < 5; i++) addBulkRow();
  modal.style.display = 'block';
}

function closeBulkModal() {
  const modal = document.getElementById('bulkModal');
  if (modal) modal.style.display = 'none';
}

function addBulkRow(data = {}) {
  const tbody = document.getElementById('bulkTableBody');
  if (!tbody) return;
  const rowId = bulkRowCount++;
  const proj = getCurrentProject();
  const assignees = proj.assignees || [];
  const topLevelTasks = getCurrentProjectTickets().filter(t => !t.parentId);

  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td style="text-align:center; color:#999;">${rowId + 1}</td>
    <td><input type="text" class="bulk-title" value="${escapeHtml(data.title || '')}" placeholder="タスク名"></td>
    <td>
      <select class="bulk-priority">
        <option value="low" ${data.priority === 'low' ? 'selected' : ''}>低</option>
        <option value="medium" ${!data.priority || data.priority === 'medium' ? 'selected' : ''}>中</option>
        <option value="high" ${data.priority === 'high' ? 'selected' : ''}>高</option>
      </select>
    </td>
    <td>
      <select class="bulk-assignee">
        <option value="">未設定</option>
        ${assignees.map(a => `<option value="${escapeHtml(a)}" ${(data.assignees || []).includes(a) ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
      </select>
    </td>
    <td><input type="date" class="bulk-start" value="${data.startDate || ''}"></td>
    <td><input type="date" class="bulk-due" value="${data.dueDate || ''}"></td>
    <td>
      <select class="bulk-parent">
        <option value="">（なし）</option>
        ${topLevelTasks.map(t => `<option value="${t.id}" ${data.parentId == t.id ? 'selected' : ''}>#${t.id} ${escapeHtml(t.title)}</option>`).join('')}
      </select>
    </td>
    <td style="text-align:center;">
      <button type="button" class="delete-row" onclick="this.closest('tr').remove()">削除</button>
    </td>
  `;
  tbody.appendChild(tr);
}

function clearBulkTable() {
  document.getElementById('bulkTableBody').innerHTML = '';
  bulkRowCount = 0;
  for (let i = 0; i < 5; i++) addBulkRow();
}

function saveBulkTickets() {
  const rows = document.querySelectorAll('#bulkTableBody tr');
  let added = 0;
  rows.forEach(tr => {
    const title = tr.querySelector('.bulk-title')?.value.trim();
    if (!title) return;
    const assignee = tr.querySelector('.bulk-assignee')?.value || '';
    const data = {
      title,
      priority: tr.querySelector('.bulk-priority')?.value || 'medium',
      assignees: assignee ? [assignee] : [],
      startDate: tr.querySelector('.bulk-start')?.value || '',
      dueDate: tr.querySelector('.bulk-due')?.value || '',
      parentId: tr.querySelector('.bulk-parent')?.value ? parseInt(tr.querySelector('.bulk-parent').value) : null,
      status: 'todo',
      progress: 0,
      description: '',
      projectId: currentProjectId
    };
    tickets.push({ id: nextId++, ...data, createdAt: new Date().toISOString() });
    added++;
  });
  if (added > 0) {
    saveData();
    closeBulkModal();
    alert(`${added}件のタスクを登録しました`);
    renderCurrent();
  } else {
    alert('登録するタスクがありません');
  }
}

document.addEventListener('paste', function(e) {
  const modal = document.getElementById('bulkModal');
  if (!modal || modal.style.display !== 'block') return;
  const target = e.target;
  if (!target.closest('#bulkTable')) return;

  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text');
  if (!text) return;

  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length === 0) return;

  document.getElementById('bulkTableBody').innerHTML = '';
  bulkRowCount = 0;

  lines.forEach(line => {
    const cols = line.split('\t');
    const data = {
      title: cols[0] || '',
      priority: (cols[1] || '').toLowerCase().includes('高') ? 'high' : (cols[1] || '').toLowerCase().includes('低') ? 'low' : 'medium',
      assignees: cols[2] ? [cols[2]] : [],
      startDate: cols[3] || '',
      dueDate: cols[4] || ''
    };
    addBulkRow(data);
  });
});

// 初期化
document.getElementById('sidebar')?.classList.toggle('collapsed', sidebarCollapsed);
updateProjectSelect();
applyThemeColor();
renderCurrent();

const projectModal = document.getElementById('projectModal');
if (projectModal) projectModal.onclick = function(e) { if (e.target === this) closeProjectModal(); };
const diffModal = document.getElementById('diffModal');
if (diffModal) diffModal.onclick = function(e) { if (e.target === this) closeDiffModal(); };
const bulkModal = document.getElementById('bulkModal');
if (bulkModal) bulkModal.onclick = function(e) { if (e.target === this) closeBulkModal(); };
const taskModal = document.getElementById('taskModal');
if (taskModal) taskModal.onclick = function(e) { if (e.target === this) closeTaskModal(); };

function checkWidth() {
  const isNarrow = window.innerWidth <= window.screen.width * 0.6;
  document.body.classList.toggle('narrow', isNarrow);
}
window.addEventListener('resize', checkWidth);
checkWidth();