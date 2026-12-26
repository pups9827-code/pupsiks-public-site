export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · Ветки и Слияние</span>
      </div>
      <h2 class="lab-title">Merge vs Rebase и разрешение конфликтов в 3 панелях</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="modeTabs">
    <button class="pill-btn active" data-mode="graph">1. Граф веток: Merge vs Rebase</button>
    <button class="pill-btn" data-mode="conflict">2. Симулятор конфликта (conflict_test.py)</button>
  </div>

  <div id="root"></div>
</div>
`;

export function initialize(shadow) {
  let mode = 'graph';
  let graphMode = 'diverged'; // diverged | merged | rebased
  let line1Choice = null; // 'left' | 'right' | null
  let line2Choice = null;
  let conflictApplied = false;

  const root = shadow.getElementById('root');
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs = {}, txt = null) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (txt !== null) n.textContent = txt;
    return n;
  }

  function drawCommit(svg, cx, cy, label, color, sub = '') {
    svg.appendChild(el('circle', { cx, cy, r: 16, fill: '#12151f', stroke: color, 'stroke-width': 2.5 }));
    svg.appendChild(el('text', { x: cx, y: cy + 4, fill: '#f4f4f5', 'font-size': 11, 'font-family': 'monospace', 'font-weight': '700', 'text-anchor': 'middle' }, label));
    if (sub) {
      svg.appendChild(el('rect', { x: cx - 30, y: cy - 38, width: 60, height: 16, rx: 4, fill: 'rgba(52,211,153,0.16)', stroke: color, 'stroke-width': 1 }));
      svg.appendChild(el('text', { x: cx, y: cy - 26, fill: color, 'font-size': 9.5, 'font-family': 'monospace', 'text-anchor': 'middle' }, sub));
    }
  }

  function renderGraph() {
    root.innerHTML = `
      <div data-lab-layout="layout-1">
        <div class="lab-tabs">
          <button class="pill-btn ${graphMode==='diverged'?'active':''}" id="gDiv">1. Ветки разошлись</button>
          <button class="pill-btn ${graphMode==='merged'?'active':''}" id="gMerge">2. Сделать Merge (merge-коммит M)</button>
          <button class="pill-btn ${graphMode==='rebased'?'active':''}" id="gRebase">3. Сделать Rebase (линейная история)</button>
        </div>

        <div class="graph-wrap">
          <svg id="git-svg" viewBox="0 0 640 190" xmlns="http://www.w3.org/2000/svg"></svg>
        </div>

        <div class="lab-grid-2">
          <div class="code-box">
            <div class="code-box-head"><span>Команда Git</span><span>CLI</span></div>
            <pre tabindex="0" id="gCode"></pre>
          </div>
          <div class="callout-card" id="gCard">
            <div class="callout-card-title" id="gTitle"></div>
            <p id="gDesc"></p>
          </div>
        </div>
      </div>`;

    const svg = shadow.getElementById('git-svg');
    // Base master A1 -> A2 -> A3 -> A4
    const mY = 60, fY = 135;
    const xs = [60, 145, 230, 315, 405, 495, 575];

    if (graphMode === 'diverged') {
      svg.appendChild(el('line', { x1: xs[0], y1: mY, x2: xs[3], y2: mY, stroke: '#34d399', 'stroke-width': 2.5 }));
      svg.appendChild(el('path', { d: `M${xs[1]},${mY} C${xs[1]+30},${mY} ${xs[2]-30},${fY} ${xs[2]},${fY} L${xs[3]},${fY}`, fill: 'none', stroke: '#818cf8', 'stroke-width': 2.5 }));
      drawCommit(svg, xs[0], mY, 'A1', '#34d399');
      drawCommit(svg, xs[1], mY, 'A2', '#34d399');
      drawCommit(svg, xs[2], mY, 'A3', '#34d399');
      drawCommit(svg, xs[3], mY, 'A4', '#34d399', 'master');
      drawCommit(svg, xs[2], fY, 'B1', '#818cf8');
      drawCommit(svg, xs[3], fY, 'B2', '#818cf8', 'feature');

      shadow.getElementById('gCode').textContent =
  `# Ветки разошлись от коммита A2:
  # master:  A1 - A2 - A3 - A4
  # feature:       \\ B1 - B2`;
      shadow.getElementById('gTitle').textContent = 'РАСХОЖДЕНИЕ ВЕТОК';
      shadow.getElementById('gDesc').textContent = 'Пока вы делали коммиты B1 и B2 в своей ветке feature, коллеги добавили A3 и A4 в master. Выберите Merge или Rebase выше, чтобы увидеть разницу при слиянии!';
    } else if (graphMode === 'merged') {
      svg.appendChild(el('line', { x1: xs[0], y1: mY, x2: xs[4], y2: mY, stroke: '#34d399', 'stroke-width': 2.5 }));
      svg.appendChild(el('path', { d: `M${xs[1]},${mY} C${xs[1]+30},${mY} ${xs[2]-30},${fY} ${xs[2]},${fY} L${xs[3]},${fY} C${xs[3]+30},${fY} ${xs[4]-30},${mY} ${xs[4]},${mY}`, fill: 'none', stroke: '#818cf8', 'stroke-width': 2.5 }));
      drawCommit(svg, xs[0], mY, 'A1', '#34d399');
      drawCommit(svg, xs[1], mY, 'A2', '#34d399');
      drawCommit(svg, xs[2], mY, 'A3', '#34d399');
      drawCommit(svg, xs[3], mY, 'A4', '#34d399');
      drawCommit(svg, xs[2], fY, 'B1', '#818cf8');
      drawCommit(svg, xs[3], fY, 'B2', '#818cf8');
      drawCommit(svg, xs[4], mY, 'M', '#fbbf24', 'master');

      shadow.getElementById('gCode').textContent =
  `git checkout master
  git merge feature
  # Создаётся отдельный merge-коммит M с двумя родителями (A4 и B2)`;
      shadow.getElementById('gTitle').textContent = 'MERGE — ЧЕСТНАЯ ИСТОРИЯ С УЗЛОМ M';
      shadow.getElementById('gDesc').textContent = 'Сохраняет точную историю ветвления и создаёт новый коммит слияния M. Безопасно для общих веток, но при большом числе разработчиков история становится «ветвистой паутиной».';
    } else {
      svg.appendChild(el('line', { x1: xs[0], y1: mY, x2: xs[5], y2: mY, stroke: '#34d399', 'stroke-width': 2.5 }));
      svg.appendChild(el('path', { d: `M${xs[1]},${mY} C${xs[1]+30},${mY} ${xs[2]-30},${fY} ${xs[2]},${fY} L${xs[3]},${fY}`, fill: 'none', stroke: '#3f3f4e', 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }));
      drawCommit(svg, xs[0], mY, 'A1', '#34d399');
      drawCommit(svg, xs[1], mY, 'A2', '#34d399');
      drawCommit(svg, xs[2], mY, 'A3', '#34d399');
      drawCommit(svg, xs[3], mY, 'A4', '#34d399');
      drawCommit(svg, xs[2], fY, 'B1', '#52525b');
      drawCommit(svg, xs[3], fY, 'B2', '#52525b');
      drawCommit(svg, xs[4], mY, "B1'", '#818cf8');
      drawCommit(svg, xs[5], mY, "B2'", '#818cf8', 'master');

      shadow.getElementById('gCode').textContent =
  `git checkout feature
  git rebase master   # переносит B1, B2 поверх A4 как B1', B2'
  git checkout master && git merge feature`;
      shadow.getElementById('gTitle').textContent = 'REBASE — ЧИСТАЯ ЛИНЕЙНАЯ ИСТОРИЯ';
      shadow.getElementById('gDesc').textContent = 'Коммиты B1 и B2 пересоздаются поверх последнего коммита A4 с новыми хэшами (B1\', B2\'). История читается как ровная линия без лишних merge-коммитов.';
    }

    shadow.getElementById('gDiv').onclick = () => { graphMode = 'diverged'; render(); };
    shadow.getElementById('gMerge').onclick = () => { graphMode = 'merged'; render(); };
    shadow.getElementById('gRebase').onclick = () => { graphMode = 'rebased'; render(); };
  }

  function renderConflict() {
    const l1Res = line1Choice === 'left' ? 'print("hello git!")' : line1Choice === 'right' ? 'print("HELLO GIT!")' : '<<< CONFLICT LINE 1 >>>';
    const l2Res = line2Choice === 'left' ? 'print("hello pycharm!")' : line2Choice === 'right' ? 'print("HELLO PYCHARM!")' : '<<< CONFLICT LINE 2 >>>';
    const ready = line1Choice && line2Choice;

    root.innerHTML = `
      <div data-lab-layout="layout-2">
        <div class="lab-tabs">
          <button class="pill-btn" id="cYours">Accept Yours (взять всё слева)</button>
          <button class="pill-btn" id="cTheirs">Accept Theirs (взять всё справа)</button>
          <button class="pill-btn" id="cMix">Собрать как в уроке (HELLO + hello)</button>
          <button class="pill-btn primary" id="cApply" ${!ready?'disabled':''}>✓ Apply (завершить Merge)</button>
        </div>

        <div class="merge-3col">
          <div class="merge-pane">
            <div class="panel-label"><span>Yours (master + lowercase)</span><span>слева</span></div>
            <div class="merge-line"><span>print("hello git!")</span><button class="arrow-mini" id="l1Left">&gt;&gt;</button></div>
            <div class="merge-line"><span>print("hello pycharm!")</span><button class="arrow-mini" id="l2Left">&gt;&gt;</button></div>
          </div>

          <div class="merge-pane">
            <div class="panel-label"><span>Итог conflict_test.py</span><span>центр</span></div>
            <div class="merge-line ${line1Choice?'resolved':'conflict'}"><span>${l1Res}</span></div>
            <div class="merge-line ${line2Choice?'resolved':'conflict'}"><span>${l2Res}</span></div>
          </div>

          <div class="merge-pane">
            <div class="panel-label"><span>Theirs (uppercase)</span><span>справа</span></div>
            <div class="merge-line"><button class="arrow-mini" id="l1Right">&lt;&lt;</button><span>print("HELLO GIT!")</span></div>
            <div class="merge-line"><button class="arrow-mini" id="l2Right">&lt;&lt;</button><span>print("HELLO PYCHARM!")</span></div>
          </div>
        </div>

        <div class="status-strip ${conflictApplied ? '' : ready ? 'warn' : 'err'}">
          ${conflictApplied
            ? '✓ Конфликт разрешён! Создан merge-коммит — теперь можно делать Git → Push.'
            : ready
              ? 'Все строки выбраны! Нажмите «✓ Apply», чтобы зафиксировать слияние.'
              : '⚠ Конфликт в 2 строках: выберите вариант стрелками >> или << (или кнопками сверху).'}
        </div>
      </div>`;

    shadow.getElementById('l1Left').onclick = () => { line1Choice = 'left'; conflictApplied = false; render(); };
    shadow.getElementById('l1Right').onclick = () => { line1Choice = 'right'; conflictApplied = false; render(); };
    shadow.getElementById('l2Left').onclick = () => { line2Choice = 'left'; conflictApplied = false; render(); };
    shadow.getElementById('l2Right').onclick = () => { line2Choice = 'right'; conflictApplied = false; render(); };
    shadow.getElementById('cYours').onclick = () => { line1Choice = 'left'; line2Choice = 'left'; conflictApplied = false; render(); };
    shadow.getElementById('cTheirs').onclick = () => { line1Choice = 'right'; line2Choice = 'right'; conflictApplied = false; render(); };
    shadow.getElementById('cMix').onclick = () => { line1Choice = 'right'; line2Choice = 'left'; conflictApplied = false; render(); };
    shadow.getElementById('cApply').onclick = () => { if (ready) { conflictApplied = true; render(); } };
  }

  function render() {
    if (mode === 'graph') renderGraph();
    else renderConflict();
  }

  shadow.querySelectorAll('#modeTabs .pill-btn').forEach(b => {
    b.addEventListener('click', () => {
      shadow.querySelectorAll('#modeTabs .pill-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      mode = b.dataset.mode;
      render();
    });
  });

  shadow.getElementById('resetBtn').onclick = () => {
    graphMode = 'diverged';
    line1Choice = null;
    line2Choice = null;
    conflictApplied = false;
    render();
  };

  render();
}
