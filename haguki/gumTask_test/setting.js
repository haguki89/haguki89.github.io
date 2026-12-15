function renderSettings() {
  let html = `
    <div class="settings-section">
      <h3>メンバー管理</h3>
      <div style="margin-bottom:12px;">
        イベント選択:
        <select id="settingsProjectSelect" onchange="changeSettingsProject()" style="min-width:180px;">
          ${projects.map(p => `<option value="${p.id}" ${p.id==settingsProjectId?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>`;

  if (currentUserRole === 'creator') {
    html += `
      <div id="memberList">読み込み中...</div>
      <div style="display:flex; gap:8px; margin-top:16px; align-items:flex-end; flex-wrap:wrap;">
        <div style="flex:1; min-width:140px;">
          <label style="font-size:12px; color:#555;">ユーザーID</label>
          <input type="text" id="newMemberId" placeholder="ユーザーID" style="width:100%;">
        </div>
        <div style="flex:1; min-width:140px;">
          <label style="font-size:12px; color:#555;">別名（表示名）</label>
          <input type="text" id="newMemberAlias" placeholder="別名" style="width:100%;">
        </div>
        <div>
          <label style="font-size:12px; color:#555;">ロール</label>
          <select id="newMemberRole" style="min-width:140px;">
            <option value="viewer">閲覧可</option>
            <option value="updater">タスク更新可</option>
            <option value="editor">タスク編集可</option>
            <option value="creator">タスク追加可</option>
          </select>
        </div>
        <button onclick="addMember()">追加</button>
      </div>`;
  } else {
    html += `<p style="color:#777;">メンバー管理はイベント作成者のみ利用できます</p>`;
  }

  html += `</div>`;
  document.getElementById('settingsView').innerHTML = html;
  if (currentUserRole === 'creator') loadMembers();
}

function changeSettingsProject() {
  settingsProjectId = parseInt(document.getElementById('settingsProjectSelect').value);
  renderSettings();
}

async function loadMembers() {
  const { data } = await sb
    .from('project_members')
    .select('user_id, alias, role')
    .eq('project_id', settingsProjectId);

  const container = document.getElementById('memberList');
  if (!container) return;

  container.innerHTML = (data || []).map(m => `
    <div style="display:flex; align-items:center; gap:8px; margin:8px 0; padding:8px; background:#fafafa; border-radius:4px;">
      <div style="flex:1;">
        <div style="font-weight:500;">${escapeHtml(m.alias || m.user_id)}</div>
        <div style="font-size:12px; color:#777;">ID: ${escapeHtml(m.user_id)}</div>
      </div>
      <select onchange="changeMemberRole('${escapeHtml(m.user_id)}', this.value)" style="min-width:140px;">
        <option value="viewer" ${m.role==='viewer'?'selected':''}>閲覧可</option>
        <option value="updater" ${m.role==='updater'?'selected':''}>タスク更新可</option>
        <option value="editor" ${m.role==='editor'?'selected':''}>タスク編集可</option>
        <option value="creator" ${m.role==='creator'?'selected':''}>タスク追加可</option>
      </select>
      <button class="danger" onclick="removeMember('${escapeHtml(m.user_id)}')">削除</button>
    </div>
  `).join('') || '<p style="color:#777">メンバーがいません</p>';
}

async function addMember() {
  const userId = document.getElementById('newMemberId')?.value.trim();
  const alias = document.getElementById('newMemberAlias')?.value.trim() || userId;
  const role = document.getElementById('newMemberRole')?.value;
  if (!userId) return alert('ユーザーIDを入力してください');

  const { error } = await sb.from('project_members').insert([{
    project_id: settingsProjectId,
    user_id: userId,
    alias,
    role
  }]);
  if (error) return alert(error.message);

  document.getElementById('newMemberId').value = '';
  document.getElementById('newMemberAlias').value = '';
  loadMembers();
}

async function changeMemberRole(userId, role) {
  await sb.from('project_members').update({ role }).eq('project_id', settingsProjectId).eq('user_id', userId);
  loadMembers();
}

async function removeMember(userId) {
  if (!confirm('このメンバーを削除しますか？')) return;
  await sb.from('project_members').delete().eq('project_id', settingsProjectId).eq('user_id', userId);
  loadMembers();
}
