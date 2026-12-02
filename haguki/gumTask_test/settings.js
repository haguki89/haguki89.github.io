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
  document.getElementById('content').innerHTML = html;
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
        renderCurrent();
        alert('インポートしました');
      }
    } catch { alert('ファイルの形式が正しくありません'); }
  };
  reader.readAsText(file);
  e.target.value = '';
}