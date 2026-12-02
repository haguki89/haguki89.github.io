const STATUS_LABELS = { todo: '未着手', inprogress: '進行中', done: '完了', hold: '保留' };
const PRIORITY_LABELS = { low: '低', medium: '中', high: '高' };
const STATUS_CLASS = { todo: 'badge-todo', inprogress: 'badge-inprogress', done: 'badge-done', hold: 'badge-hold' };

let projects = JSON.parse(localStorage.getItem('projects') || '[]');
let tickets = JSON.parse(localStorage.getItem('tickets') || '[]');
let nextProjectId = parseInt(localStorage.getItem('nextProjectId') || '1');
let nextId = parseInt(localStorage.getItem('nextId') || '1');
let currentProjectId = parseInt(localStorage.getItem('currentProjectId') || '0');
let settingsProjectId = currentProjectId;
let currentView = 'list';
let editingTicketId = null;

function saveData() {
  localStorage.setItem('projects', JSON.stringify(projects));
  localStorage.setItem('tickets', JSON.stringify(tickets));
  localStorage.setItem('nextProjectId', nextProjectId);
  localStorage.setItem('nextId', nextId);
  localStorage.setItem('currentProjectId', currentProjectId);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

function getCurrentProject() {
  return projects.find(p => p.id == currentProjectId) || { assignees: [] };
}

function getCurrentProjectTickets() {
  return tickets.filter(t => t.projectId == currentProjectId);
}

function getFilteredTickets() {
  const filter = document.getElementById('filterStatus')?.value || '';
  let list = getCurrentProjectTickets();
  return filter ? list.filter(t => t.status === filter) : list;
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
  renderCurrent();
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const nav = document.getElementById('nav-' + view);
  if (nav) nav.classList.add('active');

  const toolbar = document.getElementById('mainToolbar');
  if (toolbar) toolbar.style.display = ['settings', 'home', 'issueForm', 'memo'].includes(view) ? 'none' : 'flex';

  renderCurrent();
}

function renderCurrent() {
  if (currentView === 'home') renderHome();
  else if (currentView === 'list') renderList();
  else if (currentView === 'board') renderBoard();
  else if (currentView === 'gantt') renderGantt();
  else if (currentView === 'memo') renderMemo();
  else if (currentView === 'settings') renderSettings();
  else if (currentView === 'issueForm') renderIssueForm();
}

function openIssuePage(id = null) {
  editingTicketId = id;
  switchView('issueForm');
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

if (projects.length === 0) {
  projects.push({ id: nextProjectId++, name: 'サンプルイベント', assignees: ['しなの', 'ルルネ', 'まめひなた'] });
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
    tickets.push({ id: nextId++, projectId: 1, description: '', ...s, createdAt: new Date().toISOString() });
  });
  saveData();
}
