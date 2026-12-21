const SUPABASE_URL = 'https://cccepvsclspfimnbvicg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_kWahb2hKN0TrwP86l6xtNA_1UWa4DLY';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const STATUS_LABELS = { todo: '未着手', inprogress: '進行中', done: '完了', hold: '保留' };
const PRIORITY_LABELS = { low: '低', medium: '中', high: '高' };
const STATUS_CLASS = { todo: 'badge-todo', inprogress: 'badge-inprogress', done: 'badge-done', hold: 'badge-hold' };
const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 };

let projects = [];
let tickets = [];
let currentProjectId = 0;
let settingsProjectId = 0;
let currentView = 'list';
let editingTicketId = null;
let sortKey = null;
let sortAsc = true;
let sidebarCollapsed = false;
let isFullEditMode = false;
let bulkRowCount = 0;

let currentUser = null;
let currentUserRole = 'viewer';

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'gumtask_salt_2026');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function showLogin() {
  document.getElementById('authScreen').style.display = 'block';
  document.getElementById('signUpScreen').style.display = 'none';
}
function showSignUp() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('signUpScreen').style.display = 'block';
}

async function doSignUp() {
  const userId = document.getElementById('signUpUserId')?.value.trim();
  const password = document.getElementById('signUpPassword')?.value;
  if (!userId || !/^[a-zA-Z0-9]+$/.test(userId)) return alert('ユーザーIDは英数字のみです');
  if (!password || password.length < 6) return alert('パスワードは6文字以上にしてください');
  const passwordHash = await hashPassword(password);
  const { error } = await sb.from('users').insert([{ user_id: userId, password_hash: passwordHash }]);
  if (error) return alert(error.code === '23505' ? 'このユーザーIDは既に使用されています' : error.message);
  alert('アカウントを作成しました。ログインしてください。');
  showLogin();
}

async function doLogin() {
  const userId = document.getElementById('loginUserId')?.value.trim();
  const password = document.getElementById('loginPassword')?.value;
  if (!userId || !password) return alert('入力してください');
  const passwordHash = await hashPassword(password);
  const { data, error } = await sb.from('users').select('id, user_id').eq('user_id', userId).eq('password_hash', passwordHash).maybeSingle();
  if (error || !data) return alert('ユーザーIDまたはパスワードが違います');
  currentUser = data;
  localStorage.setItem('gumtask_user', JSON.stringify(data));
  onLoginSuccess();
}

function doLogout() {
  currentUser = null;
  localStorage.removeItem('gumtask_user');
  document.getElementById('app').style.display = 'none';
  showLogin();
}

function onLoginSuccess() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('signUpScreen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  updateCurrentUserDisplay();
  loadData();
}

function updateCurrentUserDisplay() {
  const el = document.getElementById('currentUserDisplay');
  if (el && currentUser) el.textContent = currentUser.user_id;
}

function restoreSession() {
  const saved = localStorage.getItem('gumtask_user');
  if (saved) {
    try { currentUser = JSON.parse(saved); onLoginSuccess(); }
    catch { showLogin(); }
  } else showLogin();
}

async function loadCurrentRole() {
  if (!currentUser || !currentProjectId) {
    currentUserRole = 'viewer';
    applyRoleRestrictions();
    return;
  }
  const { data } = await sb.from('project_members').select('role').eq('project_id', currentProjectId).eq('user_id', currentUser.user_id).maybeSingle();
  currentUserRole = data?.role || 'viewer';
  applyRoleRestrictions();
}

function applyRoleRestrictions() {
  const canCreate = currentUserRole === 'creator';
  const btnNew = document.getElementById('btnNewTask');
  const btnBulk = document.getElementById('btnBulk');
  if (btnNew) btnNew.style.display = canCreate ? '' : 'none';
  if (btnBulk) btnBulk.style.display = canCreate ? '' : 'none';
}

async function loadData() {
  if (!currentUser) return;
  try {
    const { data: memberData } = await sb.from('project_members').select('project_id').eq('user_id', currentUser.user_id);
    const projectIds = memberData?.map(m => m.project_id) || [];

    let projQuery = sb.from('projects').select('*').order('id');
    if (projectIds.length > 0) projQuery = projQuery.in('id', projectIds);
    else projQuery = projQuery.eq('id', -1);
    const { data: projData, error: projErr } = await projQuery;
    if (projErr) throw projErr;

    projects = (projData || []).map(p => ({
      id: p.id,
      name: p.name,
      assignees: p.assignees || [],
      themeColor: p.theme_color || '#1b5e20',
      memo: p.memo || '',
      createdAt: p.created_at
    }));

    let ticketQuery = sb.from('tickets').select('*').order('id');
    if (projectIds.length > 0) ticketQuery = ticketQuery.in('project_id', projectIds);
    else ticketQuery = ticketQuery.eq('id', -1);
    const { data: ticketData, error: ticketErr } = await ticketQuery;
    if (ticketErr) throw ticketErr;

    tickets = (ticketData || []).map(t => ({
      id: t.id,
      projectId: t.project_id,
      title: t.title,
      description: t.description || '',
      assignees: t.assignees || [],
      status: t.status || 'todo',
      priority: t.priority || 'medium',
      startDate: t.start_date || '',
      dueDate: t.due_date || '',
      progress: t.progress || 0,
      parentId: t.parent_id,
      createdAt: t.created_at
    }));

    if (!projects.some(p => p.id == currentProjectId)) {
      currentProjectId = projects[0]?.id || 0;
      settingsProjectId = currentProjectId;
    }

    updateProjectSelect();
    applyThemeColor();
    renderCurrent();
    await loadCurrentRole();
  } catch (err) {
    console.error(err);
    alert('データの読み込みに失敗しました: ' + err.message);
  }
}

function subscribeRealtime() {
  sb.channel('realtime-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => loadData())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, () => loadData())
    .subscribe();
}

function applyThemeColor() {
  const proj = projects.find(p => p.id == currentProjectId);
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.style.background = proj?.themeColor || '#1b5e20';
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
  const result = [];
  sortTickets(topLevel, sortKey).forEach(parent => {
    result.push({ ...parent, isChild: false });
    (childrenMap[parent.id] || []).sort((a, b) => a.id - b.id).forEach(child => {
      result.push({ ...child, isChild: true });
    });
  });
  return result;
}

function formatAssignees(assignees) {
  return (!assignees || assignees.length === 0) ? '-' : assignees.join(', ');
}

function updateProjectSelect() {
  const select = document.getElementById('projectSelect');
  if (!select) return;
  select.innerHTML = projects.map(p => `<option value="${p.id}" ${p.id == currentProjectId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('');
}

function changeProject() {
  currentProjectId = parseInt(document.getElementById('projectSelect').value);
  settingsProjectId = currentProjectId;
  applyThemeColor();
  loadCurrentRole();
  renderCurrent();
}

function toggleSidebar() {
  sidebarCollapsed = !sidebarCollapsed;
  document.getElementById('sidebar')?.classList.toggle('collapsed', sidebarCollapsed);
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(view + 'View')?.classList.add('active');
  document.getElementById('nav-' + view)?.classList.add('active');
  const showToolbar = !['settings', 'home', 'memo', 'mypage'].includes(view);
  document.getElementById('mainToolbar').style.display = showToolbar ? 'flex' : 'none';
  document.getElementById('ganttControls').style.display = view === 'gantt' ? 'inline' : 'none';
  if (view === 'gantt') {
    const el = document.getElementById('ganttStartDate');
    if (el) el.value = new Date().toISOString().slice(0, 10);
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
  else if (currentView === 'mypage') renderMyPage();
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

  let html = `<div class="home-section"><h3>イベント一覧</h3><button onclick="openProjectModal()">＋ イベント追加</button>`;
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
  html += `</div><div class="home-section"><h3>今週のタスク</h3>`;
  if (weekTickets.length === 0) html += '<p style="color:#777">今週のタスクはありません</p>';
  else {
    html += '<table><thead><tr><th>イベント</th><th>件名</th><th>ステータス</th><th>担当者</th><th>期限</th></tr></thead><tbody>';
    weekTickets.forEach(t => {
      const proj = projects.find(p => p.id == t.projectId);
      html += `<tr><td>${escapeHtml(proj?.name || '-')}</td><td>${escapeHtml(t.title)}</td><td><span class="badge ${STATUS_CLASS[t.status]}">${STATUS_LABELS[t.status]}</span></td><td>${escapeHtml(formatAssignees(t.assignees))}</td><td>${t.dueDate || '-'}</td></tr>`;
    });
    html += '</tbody></table>';
  }
  html += '</div>';
  document.getElementById('homeView').innerHTML = html;
}

async function changeThemeColor(id, color) {
  await sb.from('projects').update({ theme_color: color }).eq('id', id);
  loadData();
}

function selectProjectFromHome(id) {
  currentProjectId = id;
  settingsProjectId = id;
  updateProjectSelect();
  applyThemeColor();
  loadCurrentRole();
  switchView('list');
}

async function deleteProject(id) {
  if (!confirm('イベントを削除しますか？')) return;
  await sb.from('projects').delete().eq('id', id);
  loadData();
}

function sortTickets(list, key) {
  if (!key) return [...list].sort((a, b) => a.id - b.id);
  const dir = sortAsc ? 1 : -1;
  return [...list].sort((a, b) => {
    let va = a[key] || '', vb = b[key] || '';
    if (key === 'priority') { va = PRIORITY_ORDER[va] || 0; vb = PRIORITY_ORDER[vb] || 0; }
    if (va < vb) return -1 * dir;
    if (va > vb) return 1 * dir;
    return a.id - b.id;
  });
}
function setSort(key) { if (sortKey === key) sortAsc = !sortAsc; else { sortKey = key; sortAsc = true; } renderList(); }

function isOverdue(t) {
  if (t.status === 'done' || !t.dueDate) return false;
  const due = new Date(t.dueDate); due.setHours(0,0,0,0);
  const today = new Date(); today.setHours(0,0,0,0);
  return due < today;
}

function renderList() {
  let list = getHierarchicalTickets(getFilteredTickets());
  const icon = k => sortKey === k ? (sortAsc ? '▲' : '▼') : '↕';
  let html = `<table><thead><tr>
    <th>ID</th><th onclick="setSort('title')">件名 ${icon('title')}</th>
    <th onclick="setSort('status')">ステータス ${icon('status')}</th>
    <th>優先度</th><th>担当者</th>
    <th onclick="setSort('startDate')">開始日 ${icon('startDate')}</th>
    <th onclick="setSort('dueDate')">期限 ${icon('dueDate')}</th><th>進捗</th>
  </tr></thead><tbody>`;
  list.forEach(t => {
    html += `<tr class="task-row" onclick="openTaskView(${t.id})">
      <td>${t.id}</td>
      <td class="${t.isChild ? 'child-task' : ''}">${t.isChild ? '└ ' : ''}${escapeHtml(t.title)}</td>
      <td><span class="badge ${STATUS_CLASS[t.status]}">${STATUS_LABELS[t.status]}</span></td>
      <td class="priority-${t.priority}">${PRIORITY_LABELS[t.priority]}</td>
      <td>${escapeHtml(formatAssignees(t.assignees))}</td>
      <td>${t.startDate || '-'}</td>
      <td class="${isOverdue(t) ? 'overdue' : ''}">${t.dueDate || '-'}</td>
      <td>${t.progress}%</td>
    </tr>`;
  });
  html += '</tbody></table>';
  if (!list.length) html = '<p style="color:#777">タスクがありません</p>';
  document.getElementById('listView').innerHTML = html;
}

function renderBoard() {
  const statuses = ['todo', 'inprogress', 'done', 'hold'];
  let html = '<div class="board">';
  statuses.forEach(status => {
    const items = getFilteredTickets().filter(t => t.status === status);
    html += `<div class="column" ondragover="event.preventDefault()" ondrop="onDrop(event,'${status}')"><h3>${STATUS_LABELS[status]} (${items.length})</h3>`;
    items.forEach(t => {
      html += `<div class="ticket" draggable="true" ondragstart="onDragStart(event,${t.id})" onclick="openTaskView(${t.id})">
        <div class="ticket-title">${escapeHtml(t.title)}</div>
        <div class="ticket-meta">${escapeHtml(formatAssignees(t.assignees))} ・ ${t.progress}%</div>
      </div>`;
    });
    html += '</div>';
  });
  html += '</div>';
  document.getElementById('boardView').innerHTML = html;
}
function onDragStart(e, id) { e.dataTransfer.setData('text/plain', id); }
async function onDrop(e, newStatus) {
  e.preventDefault();
  const id = parseInt(e.dataTransfer.getData('text/plain'));
  await sb.from('tickets').update({ status: newStatus }).eq('id', id);
  loadData();
}

function renderGantt() {
  const startInput = document.getElementById('ganttStartDate')?.value;
  if (!startInput) return;
  const baseDate = new Date(startInput);
  const weekStart = getWeekRange(baseDate).start;
  const totalDays = 70;
  const minDate = new Date(weekStart);
  const maxDate = new Date(minDate); maxDate.setDate(minDate.getDate() + totalDays - 1);
  const dayWidth = 32;
  const totalWidth = totalDays * dayWidth;

  let monthHeader = '<div class="gantt-header-months">', dayHeader = '<div class="gantt-header-days">', vlines = '';
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(minDate); d.setDate(minDate.getDate() + i);
    if (d.getDate() === 1 || i === 0) monthHeader += `<div class="month-label" style="left:${i*dayWidth}px;">${d.getMonth()+1}月</div>`;
    const cls = d.getDay()===6 ? 'gantt-day-sat' : d.getDay()===0 ? 'gantt-day-sun' : '';
    dayHeader += `<span class="${cls}" style="width:${dayWidth}px;">${d.getDate()}</span>`;
    vlines += `<div class="gantt-vline" style="left:${i*dayWidth}px;"></div>`;
  }
  monthHeader += '</div>'; dayHeader += '</div>';

  let list = getHierarchicalTickets(getFilteredTickets());
  let leftRows = '', rightRows = '';
  list.forEach(t => {
    leftRows += `<div class="gantt-left-row"><div class="gantt-title${t.isChild?' child':''}">${t.isChild?'└ ':''}${escapeHtml(t.title)}</div><div class="gantt-assignee">${escapeHtml(formatAssignees(t.assignees))}</div></div>`;
    let bar = '';
    if (t.startDate && t.dueDate) {
      const start = new Date(t.startDate), end = new Date(t.dueDate);
      if (!(end < minDate || start > maxDate)) {
        let left = Math.max(0, (start - minDate) / 86400000);
        let width = (end - start) / 86400000 + 1;
        if (start < minDate) { width -= (minDate - start)/86400000; left = 0; }
        bar = `<div class="gantt-bar" style="left:${left*dayWidth}px;width:${Math.max(1,width)*dayWidth}px;"><div class="gantt-progress" style="width:${t.progress||0}%"></div></div>`;
      }
    }
    rightRows += `<div class="gantt-bar-row">${bar}</div>`;
  });

  document.getElementById('ganttView').innerHTML = `
    <div class="gantt-container">
      <div class="gantt-period">表示期間: ${minDate.getFullYear()}/${minDate.getMonth()+1}/${minDate.getDate()} から 10週間</div>
      <div class="gantt-header-row">
        <div class="gantt-fixed-header"><div class="title-col">件名</div><div class="assignee-col">担当</div></div>
        <div class="gantt-scroll-header"><div style="min-width:${totalWidth}px;">${monthHeader}${dayHeader}</div></div>
      </div>
      <div class="gantt-body-row">
        <div class="gantt-fixed-body">${leftRows}</div>
        <div class="gantt-scroll-body"><div style="min-width:${totalWidth}px;position:relative;"><div class="gantt-grid">${vlines}</div>${rightRows}</div></div>
      </div>
    </div>`;
}

function renderMemo() {
  const proj = getCurrentProject();
  document.getElementById('memoView').innerHTML = `<div class="memo-section"><h3>メモ</h3><textarea id="memoText" rows="18" style="width:100%;" oninput="saveMemo()">${escapeHtml(proj.memo || '')}</textarea></div>`;
}
let memoSaveTimer = null;
function saveMemo() {
  clearTimeout(memoSaveTimer);
  memoSaveTimer = setTimeout(() => {
    const text = document.getElementById('memoText')?.value || '';
    sb.from('projects').update({ memo: text }).eq('id', currentProjectId);
  }, 800);
}

function renderMyPage() {
  let html = `<div class="home-section"><h3>所属イベント</h3>`;
  if (projects.length === 0) html += '<p style="color:#777">所属しているイベントはありません</p>';
  else {
    projects.forEach(p => {
      html += `<div class="project-card" onclick="selectProjectFromHome(${p.id})"><strong>${escapeHtml(p.name)}</strong></div>`;
    });
  }
  html += `</div><div class="settings-section"><h3>自分の別名（全イベント共通）</h3>
    <div style="display:flex; gap:8px; margin-top:8px;">
      <input type="text" id="myAlias" placeholder="別名" style="flex:1;">
      <button onclick="saveMyAlias()">保存</button>
    </div>
  </div>`;
  document.getElementById('mypageView').innerHTML = html;
}

async function saveMyAlias() {
  const alias = document.getElementById('myAlias')?.value.trim();
  if (!alias) return alert('別名を入力してください');
  const { error } = await sb.from('project_members').update({ alias }).eq('user_id', currentUser.user_id);
  if (error) return alert(error.message);
  alert('保存しました');
}

function openProjectModal() {
  document.getElementById('projectName').value = '';
  document.getElementById('projectModal').style.display = 'block';
}
function closeProjectModal() { document.getElementById('projectModal').style.display = 'none'; }

async function saveProject(e) {
  e.preventDefault();
  const name = document.getElementById('projectName').value.trim();
  if (!name) return;
  const { data, error } = await sb.from('projects').insert([{ name, assignees: [], theme_color: '#1b5e20', memo: '' }]).select().single();
  if (error) return alert(error.message);
  if (currentUser) await sb.from('project_members').insert([{ project_id: data.id, user_id: currentUser.user_id, role: 'creator' }]);
  currentProjectId = data.id;
  closeProjectModal();
  loadData();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

// ===== 一括登録関連 =====
function openBulkModal() {
  if (currentUserRole !== 'creator') return alert('タスクの追加権限がありません');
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

async function saveBulkTickets() {
  const rows = document.querySelectorAll('#bulkTableBody tr');
  const inserts = [];
  rows.forEach(tr => {
    const title = tr.querySelector('.bulk-title')?.value.trim();
    if (!title) return;
    const assignee = tr.querySelector('.bulk-assignee')?.value || '';
    inserts.push({
      title,
      priority: tr.querySelector('.bulk-priority')?.value || 'medium',
      assignees: assignee ? [assignee] : [],
      start_date: tr.querySelector('.bulk-start')?.value || null,
      due_date: tr.querySelector('.bulk-due')?.value || null,
      parent_id: tr.querySelector('.bulk-parent')?.value ? parseInt(tr.querySelector('.bulk-parent').value) : null,
      status: 'todo',
      progress: 0,
      description: '',
      project_id: currentProjectId
    });
  });
  if (inserts.length === 0) return alert('登録するタスクがありません');

  const { error } = await sb.from('tickets').insert(inserts);
  if (error) return alert(error.message);
  closeBulkModal();
  alert(`${inserts.length}件のタスクを登録しました`);
  loadData();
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
restoreSession();
subscribeRealtime();
document.getElementById('projectModal').onclick = e => { if (e.target.id === 'projectModal') closeProjectModal(); };
document.getElementById('bulkModal').onclick = e => { if (e.target.id === 'bulkModal') closeBulkModal(); };
