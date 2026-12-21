function getRolePermissions() {
  return {
    canUpdate: ['updater', 'editor', 'creator'].includes(currentUserRole),
    canEdit: ['editor', 'creator'].includes(currentUserRole),
    canDelete: ['editor', 'creator'].includes(currentUserRole),
    canCreate: currentUserRole === 'creator'
  };
}

function openNewTaskModal() {
  if (!getRolePermissions().canCreate) return alert('タスクの追加権限がありません');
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
  if (!getRolePermissions().canEdit) return;
  isFullEditMode = true;
  renderTaskModal();
}

function createFromReference() {
  if (!editingTicketId) return;
  const original = tickets.find(t => t.id === editingTicketId);
  if (!original) return;
  editingTicketId = null;
  isFullEditMode = true;
  window._tempReference = { ...original };
  renderTaskModal();
}

async function getProjectMembers(projectId) {
  const { data } = await sb
    .from('project_members')
    .select('user_id, alias')
    .eq('project_id', projectId);
  return data || [];
}

function buildAssigneeRows(members, selectedAssignees = []) {
  const list = selectedAssignees.length > 0 ? selectedAssignees : [''];
  return list.map((sel, idx) => `
    <div class="assignee-row" style="display:flex; gap:6px; margin-bottom:6px; align-items:center;">
      <select class="assignee-select" style="flex:1;">
        <option value="">未設定</option>
        ${members.map(m => {
          const value = m.alias || m.user_id;
          return `<option value="${escapeHtml(value)}" ${sel === value ? 'selected' : ''}>${escapeHtml(value)}</option>`;
        }).join('')}
      </select>
      <button type="button" class="secondary" style="padding:4px 10px;" onclick="removeAssigneeRow(this)">－</button>
      ${idx === list.length - 1 ? `<button type="button" style="padding:4px 10px;" onclick="addAssigneeRow()">＋</button>` : ''}
    </div>
  `).join('');
}

async function renderTaskModal() {
  const isNew = editingTicketId === null;
  let t = isNew ? (window._tempReference || {}) : tickets.find(x => x.id === editingTicketId) || {};
  if (window._tempReference && isNew) {
    t = window._tempReference;
    delete window._tempReference;
  }
  const targetProjectId = isNew ? (t.projectId || currentProjectId) : t.projectId;
  const members = await getProjectMembers(targetProjectId);
  const possibleParents = tickets.filter(x => 
    x.projectId == targetProjectId && 
    x.id !== editingTicketId && 
    !x.parentId
  );
  const perm = getRolePermissions();

  document.getElementById('taskModalTitle').textContent = isNew ? '新規タスク' : (isFullEditMode ? 'タスク編集' : 'タスク照会');

  const assigneeRowsHtml = buildAssigneeRows(members, t.assignees || []);

  let bodyHtml = '';
  if (isFullEditMode || isNew) {
    bodyHtml = `
      <div class="form-group"><label>登録先イベント</label>
        <select id="targetProject" onchange="updateAssigneeOnProjectChange()">
          ${projects.map(p => `<option value="${p.id}" ${p.id == targetProjectId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>親タスク</label>
        <select id="parentId">
          <option value="">（なし）</option>
          ${possibleParents.map(p => `<option value="${p.id}" ${t.parentId == p.id ? 'selected' : ''}>#${p.id} ${escapeHtml(p.title)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>タイトル *</label><input type="text" id="title" value="${escapeHtml(t.title || '')}"></div>
      <div class="form-group"><label>説明</label><textarea id="description" rows="4">${escapeHtml(t.description || '')}</textarea></div>
      <div class="form-group"><label>担当者</label><div id="assigneeContainer">${assigneeRowsHtml}</div></div>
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
      <div class="form-group"><label>担当者</label><div id="assigneeContainer">${assigneeRowsHtml}</div></div>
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
  if (isNew) {
    actions = perm.canCreate
      ? `<button type="button" class="secondary" onclick="closeTaskModal()">キャンセル</button><button type="button" onclick="saveTicketFromModal()">保存</button>`
      : `<button type="button" class="secondary" onclick="closeTaskModal()">閉じる</button>`;
  } else if (isFullEditMode) {
    actions = `
      <button type="button" class="secondary" onclick="closeTaskModal()">キャンセル</button>
      ${perm.canDelete ? `<button type="button" class="danger" onclick="deleteCurrent()">削除</button>` : ''}
      ${perm.canEdit ? `<button type="button" onclick="saveTicketFromModal()">保存</button>` : ''}
    `;
  } else {
    actions = `
      <button type="button" class="secondary" onclick="closeTaskModal()">閉じる</button>
      ${perm.canDelete ? `<button type="button" class="danger" onclick="deleteCurrent()">削除</button>` : ''}
      ${perm.canEdit ? `<button type="button" onclick="switchToFullEdit()">編集</button>` : ''}
      ${perm.canUpdate ? `<button type="button" onclick="savePartialFromModal()">更新</button>` : ''}
    `;
  }
  document.getElementById('taskModalActions').innerHTML = actions;
}

function addAssigneeRow() {
  const container = document.getElementById('assigneeContainer');
  if (!container) return;
  getProjectMembers(currentProjectId).then(members => {
    const div = document.createElement('div');
    div.className = 'assignee-row';
    div.style.cssText = 'display:flex; gap:6px; margin-bottom:6px; align-items:center;';
    div.innerHTML = `
      <select class="assignee-select" style="flex:1;">
        <option value="">未設定</option>
        ${members.map(m => {
          const value = m.alias || m.user_id;
          return `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`;
        }).join('')}
      </select>
      <button type="button" class="secondary" style="padding:4px 10px;" onclick="removeAssigneeRow(this)">－</button>
      <button type="button" style="padding:4px 10px;" onclick="addAssigneeRow()">＋</button>
    `;
    const lastBtn = container.querySelector('.assignee-row:last-child button:last-child');
    if (lastBtn && lastBtn.textContent === '＋') lastBtn.remove();
    container.appendChild(div);
  });
}

function removeAssigneeRow(btn) {
  const row = btn.closest('.assignee-row');
  if (row) row.remove();
  const container = document.getElementById('assigneeContainer');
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
  const result = [];
  document.querySelectorAll('.assignee-select').forEach(sel => {
    if (sel.value) result.push(sel.value);
  });
  return [...new Set(result)];
}

async function updateAssigneeOnProjectChange() {
  const projId = document.getElementById('targetProject')?.value;
  if (!projId) return;
  const members = await getProjectMembers(projId);
  const container = document.getElementById('assigneeContainer');
  if (!container) return;
  const current = getSelectedAssignees();
  container.innerHTML = buildAssigneeRows(members, current.length > 0 ? current : ['']);
}

async function saveTicketFromModal() {
  const targetProjectId = parseInt(document.getElementById('targetProject')?.value || currentProjectId);
  const parentIdVal = document.getElementById('parentId')?.value;
  const data = {
    title: document.getElementById('title')?.value.trim() || '',
    description: document.getElementById('description')?.value.trim() || '',
    assignees: getSelectedAssignees(),
    status: document.getElementById('status')?.value || 'todo',
    priority: document.getElementById('priority')?.value || 'medium',
    start_date: document.getElementById('startDate')?.value || null,
    due_date: document.getElementById('dueDate')?.value || null,
    progress: parseInt(document.getElementById('progress')?.value) || 0,
    project_id: targetProjectId,
    parent_id: parentIdVal ? parseInt(parentIdVal) : null,
    updated_at: new Date().toISOString()
  };
  if (!data.title) return alert('タイトルは必須です');

  if (editingTicketId) {
    const { error } = await sb.from('tickets').update(data).eq('id', editingTicketId);
    if (error) return alert(error.message);
  } else {
    const { error } = await sb.from('tickets').insert([data]);
    if (error) return alert(error.message);
  }
  closeTaskModal();
  loadData();
}

async function savePartialFromModal() {
  if (!editingTicketId) return;
  const data = {
    assignees: getSelectedAssignees(),
    status: document.getElementById('status')?.value || 'todo',
    priority: document.getElementById('priority')?.value || 'medium',
    start_date: document.getElementById('startDate')?.value || null,
    due_date: document.getElementById('dueDate')?.value || null,
    progress: parseInt(document.getElementById('progress')?.value) || 0,
    updated_at: new Date().toISOString()
  };
  const { error } = await sb.from('tickets').update(data).eq('id', editingTicketId);
  if (error) return alert(error.message);
  closeTaskModal();
  loadData();
}

async function deleteCurrent() {
  if (!confirm('本当に削除しますか？\n（子タスクがある場合、親設定は解除されます）')) return;
  await sb.from('tickets').update({ parent_id: null }).eq('parent_id', editingTicketId);
  const { error } = await sb.from('tickets').delete().eq('id', editingTicketId);
  if (error) return alert(error.message);
  closeTaskModal();
  loadData();
}

document.getElementById('taskModal').onclick = function(e) {
  if (e.target.id === 'taskModal') closeTaskModal();
};
