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
  document.getElementById('content').innerHTML = html;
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