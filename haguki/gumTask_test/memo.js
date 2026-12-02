function renderMemo() {
  const proj = getCurrentProject();
  document.getElementById('content').innerHTML = `<div class="memo-section">
    <h3>メモ（${escapeHtml(proj.name || '未選択')}）</h3>
    <textarea id="memoText" rows="18" style="width:100%; font-size:14px;" oninput="saveMemo()">${escapeHtml(proj.memo || '')}</textarea>
    <p style="font-size:12px;color:#777;margin-top:8px;">自動保存されます</p>
  </div>`;
}
function saveMemo() {
  const proj = projects.find(p => p.id == currentProjectId);
  if (proj) {
    proj.memo = document.getElementById('memoText').value;
    saveData();
  }
}