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
      <div><strong>${escapeHtml(p.name)}</strong> （タスク数: ${count}）</div>
      <button class="danger" style="padding:4px 10px;font-size:12px;" onclick="event.stopPropagation(); deleteProject(${p.id})">削除</button>
    </div>`;
  });
  html += `</div><div class="home-section"><h3>今週のタスク（全イベント）</h3>`;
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
  document.getElementById('content').innerHTML = html;
}

function selectProjectFromHome(id) {
  currentProjectId = id;
  saveData();
  updateProjectSelect();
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
    renderHome();
  }
}

function openProjectModal() {
  document.getElementById('projectModal').innerHTML = `
    <div class="modal-content">
      <h2 style="margin-top:0;">イベント追加</h2>
      <form onsubmit="saveProject(event)">
        <div class="form-group"><label>イベント名 *</label><input type="text" id="projectName" required></div>
        <div class="modal-actions">
          <button type="button" class="secondary" onclick="closeProjectModal()">キャンセル</button>
          <button type="submit">追加</button>
        </div>
      </form>
    </div>`;
  document.getElementById('projectModal').style.display = 'block';
}
function closeProjectModal() { document.getElementById('projectModal').style.display = 'none'; }
function saveProject(e) {
  e.preventDefault();
  const name = document.getElementById('projectName').value.trim();
  if (!name) return;
  const newId = nextProjectId++;
  projects.push({ id: newId, name, assignees: [] });
  currentProjectId = newId;
  settingsProjectId = newId;
  saveData();
  updateProjectSelect();
  closeProjectModal();
  renderHome();
}