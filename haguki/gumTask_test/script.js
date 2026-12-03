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

if (projects.length === 0) {
  projects.push({ id: nextProjectId++, name: 'サンプルイベント', assignees: ['しなの', 'ルルネ', 'まめひなた'], themeColor: '#1b5e20', memo: '' });
  currentProjectId = 1;
  settingsProjectId = 1;
  const today = new Date();
  const fmt = d => d.toISOString().slice(0,10);
  const samples = [
    { title: 'ワールドアセットの選定', status: 'inprogress', priority: 'high', assignee: 'しなの', startDate: fmt(new Date(today.getTime()-3*86400000)), dueDate: fmt(new Date(today.getTime()+4*86400000)), progress: 40 },
    { title: 'RP指導 まお', status: 'todo', priority: 'medium', assignee: 'ルルネ', startDate: fmt(new Date(today.getTime()+1*86400000)), dueDate: fmt(new Date(today.getTime()+7*86400000)), progress: 0 },
    { title: 'どんぐり集め', status: 'inprogress', priority: 'high', assignee: 'まめひなた', startDate: fmt(new Date(today.getTime()-1*86400000)), dueDate: fmt(new Date(today.getTime()+10*86400000)), progress: 60 },
    { title: 'キャスト面接', status: 'todo', priority: 'medium', assignee: 'しなの', startDate: fmt(new Date(today.getTime()+2*86400000)), dueDate: fmt(new Date(today.getTime()+8*86400000)), progress: 0 },
    { title: 'RP指導 泣夜', status: 'done', priority: 'low', assignee: 'ルルネ', startDate: fmt(new Date(today.getTime()-7*86400000)), dueDate: fmt(new Date(today.getTime()-2*86400000)), progress: 100 }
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
  document.getElementById('sidebar').style.background = color;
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
  document.getElementById('sidebar').classList.toggle('collapsed', sidebarCollapsed);
  saveData();
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(view + 'View').classList.add('active');
  const nav = document.getElementById('nav-' + view);
  if (nav) nav.classList.add('active');

  const showToolbar = !['settings', 'home', 'issueForm', 'memo'].includes(view);
  document.getElementById('mainToolbar').style.display = showToolbar ? 'flex' : 'none';
  document.getElementById('ganttControls').style.display = (view === 'gantt') ? 'inline' : 'none';

  if (view === 'gantt') {
    const today = new Date().toISOString().slice(0,10);
    document.getElementById('ganttStartDate').value = today;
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
  else if (currentView === 'issueForm') renderIssueForm();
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
  if (!hasMemo) {
    html += '<p style="color:#777">登録されているメモはありません</p>';
  }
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
        <td>${escapeHtml(t.assignee || '-')}</td>
        <td>${t.dueDate || '-'}</td>
      </tr>`;
    });
    html += '</tbody></table>';
  }
  html += '</div>';
  document.getElementById('homeView').innerHTML = html;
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
    <th style="width:120px" onclick="setSort('assignee')">担当者 <span class="sort-icon">${icon('assignee')}</span></th>
    <th style="width:110px" onclick="setSort('startDate')">開始日 <span class="sort-icon">${icon('startDate')}</span></th>
    <th style="width:110px" onclick="setSort('dueDate')">期限 <span class="sort-icon">${icon('dueDate')}</span></th>
    <th style="width:70px">進捗</th>
    <th style="width:70px"></th>
  </tr></thead><tbody>`;
  list.forEach(t => {
    const overdueClass = isOverdue(t) ? 'overdue' : '';
    const titleClass = t.isChild ? 'child-task' : '';
    const indicator = t.isChild ? '<span class="child-indicator">└</span>' : '';
    html += `<tr>
      <td>${t.id}</td>
      <td class="${titleClass}">${indicator}${escapeHtml(t.title)}</td>
      <td><span class="badge ${STATUS_CLASS[t.status]}">${STATUS_LABELS[t.status]}</span></td>
      <td class="priority-${t.priority}">${PRIORITY_LABELS[t.priority]}</td>
      <td>${escapeHtml(t.assignee || '-')}</td>
      <td>${t.startDate || '-'}</td>
      <td class="${overdueClass}">${t.dueDate || '-'}</td>
      <td>${t.progress}%</td>
      <td><button onclick="openIssuePage(${t.id})" style="padding:4px 8px;font-size:12px">編集</button></td>
    </tr>`;
  });
  html += '</tbody></table>';
  if (list.length === 0) html = '<p style="color:#777">タスクがありません</p>';
  document.getElementById('listView').innerHTML = html;
}

function renderBoard() {
  const statuses = ['todo', 'inprogress', 'done', 'hold'];
  let html = '<div class="board">';
  statuses.forEach(status => {
    const items = getFilteredTickets().filter(t => t.status === status);
    html += `<div class="column" data-status="${status}" ondragover="event.preventDefault()" ondrop="onDrop(event, '${status}')">
      <h3>${STATUS_LABELS[status]} <span style="font-weight:normal;font-size:13px;color:#555">(${items.length})</span></h3>`;
    items.forEach(t => {
      html += `<div class="ticket" draggable="true" ondragstart="onDragStart(event, ${t.id})" onclick="openIssuePage(${t.id})">
        <div class="ticket-title">${escapeHtml(t.title)}</div>
        <div class="ticket-meta">
          <span class="badge ${STATUS_CLASS[t.status]}" style="font-size:11px;padding:1px 8px">${STATUS_LABELS[t.status]}</span>
          &nbsp; ${escapeHtml(t.assignee || '未設定')} ・ ${PRIORITY_LABELS[t.priority]} ・ ${t.progress}%${t.dueDate ? ' ・ ' + t.dueDate : ''}
        </div>
      </div>`;
    });
    html += '</div>';
  });
  html += '</div>';
  document.getElementById('boardView').innerHTML = html;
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
  const startInput = document.getElementById('ganttStartDate').value;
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
        <div class="gantt-assignee">${escapeHtml(t.assignee || '-')}</div>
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

  document.getElementById('ganttView').innerHTML = `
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

  // 左右のスクロールを同期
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
  document.getElementById('memoView').innerHTML = html;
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
    proj.memo = document.getElementById('memoText').value;
    saveData();
  }
}

function renderIssueForm() {
  const isEdit = editingTicketId !== null;
  const t = isEdit ? tickets.find(x => x.id === editingTicketId) : {};
  const targetProjectId = isEdit ? t.projectId : currentProjectId;
  const proj = projects.find(p => p.id == targetProjectId) || { assignees: [] };

  const possibleParents = tickets.filter(x => 
    x.projectId == targetProjectId && 
    x.id !== editingTicketId && 
    !x.parentId
  );

  let html = `<div class="form-page">
    <h2 style="margin-top:0;">${isEdit ? 'タスクの編集' : '新規タスク'}</h2>
    <form onsubmit="saveTicket(event)">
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
        <select id="assignee">
          <option value="">未設定</option>
          ${(proj.assignees || []).map(a => `<option value="${escapeHtml(a)}" ${t.assignee === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
        </select>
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
      <div style="display:flex;gap:8px;margin-top:16px;">
        <button type="button" class="secondary" onclick="switchView('list')">キャンセル</button>
        ${isEdit ? `<button type="button" class="danger" onclick="deleteCurrent()">削除</button>` : ''}
        <button type="submit">保存</button>
      </div>
    </form>
  </div>`;
  document.getElementById('issueFormView').innerHTML = html;
}

function updateAssigneeOnProjectChange() {
  const projId = document.getElementById('targetProject').value;
  const proj = projects.find(p => p.id == projId) || { assignees: [] };
  const select = document.getElementById('assignee');
  const current = select.value;
  select.innerHTML = '<option value="">未設定</option>' +
    (proj.assignees || []).map(a => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
  if (current) select.value = current;
}

function openIssuePage(id = null) {
  editingTicketId = id;
  switchView('issueForm');
  document.getElementById('nav-add').classList.add('active');
}

function saveTicket(e) {
  e.preventDefault();
  const targetProjectId = parseInt(document.getElementById('targetProject').value);
  const parentIdVal = document.getElementById('parentId').value;
  const data = {
    title: document.getElementById('title').value.trim(),
    description: document.getElementById('description').value.trim(),
    assignee: document.getElementById('assignee').value,
    status: document.getElementById('status').value,
    priority: document.getElementById('priority').value,
    startDate: document.getElementById('startDate').value,
    dueDate: document.getElementById('dueDate').value,
    progress: parseInt(document.getElementById('progress').value) || 0,
    projectId: targetProjectId,
    parentId: parentIdVal ? parseInt(parentIdVal) : null
  };
  if (editingTicketId) {
    const idx = tickets.findIndex(t => t.id == editingTicketId);
    if (idx !== -1) tickets[idx] = { ...tickets[idx], ...data };
  } else {
    tickets.push({ id: nextId++, ...data, createdAt: new Date().toISOString() });
  }
  saveData();
  editingTicketId = null;
  switchView('list');
}

function deleteCurrent() {
  if (confirm('本当に削除しますか？\n（子タスクがある場合、子タスクの親設定は解除されます）')) {
    tickets.forEach(t => {
      if (t.parentId === editingTicketId) t.parentId = null;
    });
    tickets = tickets.filter(t => t.id !== editingTicketId);
    saveData();
    editingTicketId = null;
    switchView('list');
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
      <button class="secondary" onclick="exportData()">データをエクスポート</button>
      <input type="file" id="importFileSettings" accept=".json" style="display:none" onchange="importData(event)">
      <button class="secondary" onclick="document.getElementById('importFileSettings').click()">データをインポート</button>
    </div>
    <div class="settings-section">
      <h3>イベント一覧</h3>`;
  projects.forEach(p => {
    html += `<div style="margin:8px 0;">${escapeHtml(p.name)} ${p.id == currentProjectId ? '<strong>（選択中）</strong>' : ''}</div>`;
  });
  html += `</div>`;
  document.getElementById('settingsView').innerHTML = html;
}

function changeSettingsProject() {
  settingsProjectId = parseInt(document.getElementById('settingsProjectSelect').value);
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
  document.getElementById('projectName').value = '';
  document.getElementById('projectModal').style.display = 'block';
}
function closeProjectModal() { document.getElementById('projectModal').style.display = 'none'; }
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
        nextProjectId = data.nextProjectId || nextProjectId;
        nextId = data.nextId || nextId;
        currentProjectId = data.currentProjectId || (projects[0]?.id || 0);
        settingsProjectId = currentProjectId;
        saveData();
        updateProjectSelect();
        applyThemeColor();
        renderCurrent();
        alert('インポートしました');
      }
    } catch { alert('ファイルの形式が正しくありません'); }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

// 初期化
document.getElementById('sidebar').classList.toggle('collapsed', sidebarCollapsed);
updateProjectSelect();
applyThemeColor();
renderCurrent();

document.getElementById('projectModal').onclick = function(e) { if (e.target === this) closeProjectModal(); };

function checkWidth() {
  const isNarrow = window.innerWidth <= window.screen.width * 0.6;
  document.body.classList.toggle('narrow', isNarrow);
}
window.addEventListener('resize', checkWidth);
checkWidth();