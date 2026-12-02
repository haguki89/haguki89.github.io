function renderList() {
  const list = getFilteredTickets();
  let html = `<div class="toolbar" id="mainToolbar">
    <select id="projectSelect" onchange="changeProject()" style="min-width:180px;"></select>
    <select id="filterStatus" onchange="renderCurrent()">
      <option value="">全ステータス</option>
      <option value="todo">未着手</option>
      <option value="inprogress">進行中</option>
      <option value="done">完了</option>
      <option value="hold">保留</option>
    </select>
  </div>
  <table><thead><tr>
    <th style="width:60px">ID</th><th>件名</th><th style="width:100px">ステータス</th>
    <th style="width:70px">優先度</th><th style="width:120px">担当者</th>
    <th style="width:110px">開始日</th><th style="width:110px">期限</th>
    <th style="width:70px">進捗</th><th style="width:70px"></th>
  </tr></thead><tbody>`;
  list.forEach(t => {
    html += `<tr>
      <td>${t.id}</td>
      <td>${escapeHtml(t.title)}</td>
      <td><span class="badge ${STATUS_CLASS[t.status]}">${STATUS_LABELS[t.status]}</span></td>
      <td class="priority-${t.priority}">${PRIORITY_LABELS[t.priority]}</td>
      <td>${escapeHtml(t.assignee || '-')}</td>
      <td>${t.startDate || '-'}</td>
      <td>${t.dueDate || '-'}</td>
      <td>${t.progress}%</td>
      <td><button onclick="openIssuePage(${t.id})" style="padding:4px 8px;font-size:12px">編集</button></td>
    </tr>`;
  });
  html += '</tbody></table>';
  if (list.length === 0) html = '<p style="color:#777">タスクがありません</p>';
  document.getElementById('content').innerHTML = html;
  updateProjectSelect();
}