export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · PyQt6</span>
      </div>
      <h2 class="lab-title">Потрогаем экранные координаты, setGeometry, move и resize</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="modeTabs">
    <button class="pill-btn active" data-mode="geometry">setGeometry(x, y, w, h)</button>
    <button class="pill-btn" data-mode="child">move(x, y) + resize(w, h)</button>
    <button class="pill-btn" data-mode="sizehint">resize(sizeHint()) vs ручной</button>
  </div>

  <div class="lab-grid-2">
    <div class="canvas-wrap">
      <svg id="geo-svg" viewBox="0 0 560 400" xmlns="http://www.w3.org/2000/svg"></svg>
    </div>

    <div class="controls-col">
      <div class="panel-box" id="slidersBox"></div>

      <div class="panel-box" id="textBox" data-lab-layout="layout-1">
        <div class="panel-label"><span>Надпись на кнопке</span><span id="hintSizeLabel">sizeHint: —</span></div>
        <input type="text" class="text-input-mini" id="btnTextInput" value="Нажми на меня, я длинная кнопка">
        <div data-lab-layout="layout-2">
          <label data-lab-layout="layout-3">
            <input type="checkbox" id="useSizeHintChk" checked>
            Использовать <code data-lab-layout="layout-4">self.btn.sizeHint()</code>
          </label>
        </div>
      </div>

      <div class="code-box">
        <div class="code-box-head">
          <span>Python · Живой код</span>
          <button class="copy-mini" id="copyCodeBtn">Копировать</button>
        </div>
        <pre id="codeOut"></pre>
      </div>

      <div class="status-strip neutral" id="cursorReadout">
        Наведите курсор на холст: (x, y)
      </div>

      <div class="callout-card" id="explainCard">
        <div class="callout-card-title" id="explainTitle">SETGEOMETRY</div>
        <p id="explainText"></p>
      </div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  const DEFAULTS = {
    geometry: { x: 140, y: 80, w: 260, h: 200 },
    child: { x: 90, y: 100, w: 120, h: 48 },
    sizehint: { w: 110, h: 36 }
  };

  let state = {
    mode: 'geometry',
    geometry: { ...DEFAULTS.geometry },
    child: { ...DEFAULTS.child },
    sizehint: { ...DEFAULTS.sizehint },
    btnText: 'Нажми на меня, я длинная кнопка',
    useSizeHint: true
  };

  const svg = shadow.getElementById('geo-svg');
  const slidersBox = shadow.getElementById('slidersBox');
  const textBox = shadow.getElementById('textBox');
  const codeOut = shadow.getElementById('codeOut');
  const explainTitle = shadow.getElementById('explainTitle');
  const explainText = shadow.getElementById('explainText');
  const cursorReadout = shadow.getElementById('cursorReadout');
  const btnTextInput = shadow.getElementById('btnTextInput');
  const useSizeHintChk = shadow.getElementById('useSizeHintChk');
  const hintSizeLabel = shadow.getElementById('hintSizeLabel');

  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs = {}, textContent = null) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (textContent !== null) node.textContent = textContent;
    return node;
  }

  function calcSizeHint(str) {
    const w = Math.max(64, Math.min(340, 26 + str.length * 7.6));
    return { w: Math.round(w), h: 34 };
  }

  function drawGrid(originX, originY, maxW, maxH, step = 50, unitLabel = '') {
    const g = el('g');
    for (let x = 0; x <= maxW; x += step) {
      const px = originX + x;
      g.appendChild(el('line', { x1: px, y1: originY, x2: px, y2: originY + maxH, stroke: x === 0 ? '#3f3f4e' : '#191922', 'stroke-width': 1 }));
      if (x > 0 && x % 100 === 0) {
        g.appendChild(el('text', { x: px, y: originY - 6, fill: '#71717a', 'font-size': 10, 'font-family': 'monospace', 'text-anchor': 'middle' }, `${x}${unitLabel}`));
      }
    }
    for (let y = 0; y <= maxH; y += step) {
      const py = originY + y;
      g.appendChild(el('line', { x1: originX, y1: py, x2: originX + maxW, y2: py, stroke: y === 0 ? '#3f3f4e' : '#191922', 'stroke-width': 1 }));
      if (y > 0 && y % 100 === 0) {
        g.appendChild(el('text', { x: originX - 6, y: py + 3, fill: '#71717a', 'font-size': 10, 'font-family': 'monospace', 'text-anchor': 'end' }, `${y}`));
      }
    }
    // Origin marker (0, 0) in TOP-LEFT!
    g.appendChild(el('circle', { cx: originX, cy: originY, r: 4, fill: '#fb7185' }));
    g.appendChild(el('text', { x: originX + 7, y: originY - 7, fill: '#fb7185', 'font-size': 11, 'font-family': 'monospace', 'font-weight': '700' }, '(0, 0)'));
    // Axis arrows
    g.appendChild(el('text', { x: originX + maxW - 22, y: originY - 7, fill: '#818cf8', 'font-size': 11, 'font-family': 'monospace', 'font-weight': '700' }, 'X →'));
    g.appendChild(el('text', { x: originX - 24, y: originY + maxH - 6, fill: '#818cf8', 'font-size': 11, 'font-family': 'monospace', 'font-weight': '700' }, '↓ Y'));
    return g;
  }

  function renderSVG() {
    svg.innerHTML = '';
    const OX = 42, OY = 30, W = 500, H = 350;
    svg.appendChild(drawGrid(OX, OY, W, H, 50));

    if (state.mode === 'geometry') {
      const { x, y, w, h } = state.geometry;
      // Screen border
      svg.appendChild(el('rect', { x: OX, y: OY, width: W, height: H, fill: 'none', stroke: '#32323d', 'stroke-width': 1.5, rx: 4 }));
      svg.appendChild(el('text', { x: OX + W - 8, y: OY + H - 8, fill: '#52525b', 'font-size': 10, 'font-family': 'monospace', 'text-anchor': 'end' }, 'Монитор (экран)'));

      // Distance guide lines
      svg.appendChild(el('line', { x1: OX, y1: OY + y, x2: OX + x, y2: OY + y, stroke: '#fbbf24', 'stroke-dasharray': '4 3', 'stroke-width': 1.2 }));
      svg.appendChild(el('line', { x1: OX + x, y1: OY, x2: OX + x, y2: OY + y, stroke: '#fbbf24', 'stroke-dasharray': '4 3', 'stroke-width': 1.2 }));
      svg.appendChild(el('text', { x: OX + x / 2, y: OY + y - 5, fill: '#fbbf24', 'font-size': 10, 'font-family': 'monospace', 'text-anchor': 'middle' }, `x=${x}`));
      svg.appendChild(el('text', { x: OX + x + 6, y: OY + y / 2, fill: '#fbbf24', 'font-size': 10, 'font-family': 'monospace' }, `y=${y}`));

      // PyQt Window
      const wx = OX + x, wy = OY + y;
      svg.appendChild(el('rect', { x: wx, y: wy, width: w, height: h, fill: 'rgba(129, 140, 248, 0.12)', stroke: '#818cf8', 'stroke-width': 2, rx: 6 }));
      svg.appendChild(el('rect', { x: wx, y: wy, width: w, height: 24, fill: '#1e1e2a', rx: 6 }));
      svg.appendChild(el('text', { x: wx + 10, y: wy + 16, fill: '#e4e4e7', 'font-size': 11, 'font-family': 'sans-serif' }, 'Первая программа'));
      svg.appendChild(el('circle', { cx: wx, cy: wy, r: 4.5, fill: '#34d399' }));
      svg.appendChild(el('text', { x: wx + 8, y: wy + h - 8, fill: '#34d399', 'font-size': 10.5, 'font-family': 'monospace' }, `${w} × ${h} px`));
    } else if (state.mode === 'child') {
      // Parent window occupies (50, 30, 360, 290) on screen
      const PX = OX + 60, PY = OY + 25, PW = 360, PH = 280;
      svg.appendChild(el('rect', { x: PX, y: PY, width: PW, height: PH, fill: 'rgba(24,24,32,0.9)', stroke: '#52525b', 'stroke-width': 1.5, rx: 6 }));
      svg.appendChild(el('rect', { x: PX, y: PY, width: PW, height: 24, fill: '#1d1d26', rx: 6 }));
      svg.appendChild(el('text', { x: PX + 10, y: PY + 16, fill: '#d4d4d8', 'font-size': 11, 'font-family': 'sans-serif' }, 'Родитель: Example (QWidget) 360×280'));
      // Parent local origin marker
      svg.appendChild(el('circle', { cx: PX, cy: PY + 24, r: 4, fill: '#34d399' }));
      svg.appendChild(el('text', { x: PX + 7, y: PY + 38, fill: '#34d399', 'font-size': 10, 'font-family': 'monospace' }, '(0, 0) родителя'));

      const { x, y, w, h } = state.child;
      const bx = PX + x, by = PY + 24 + y;
      const clipped = (x + w > PW) || (24 + y + h > PH);

      svg.appendChild(el('line', { x1: PX, y1: by, x2: bx, y2: by, stroke: '#fbbf24', 'stroke-dasharray': '4 3', 'stroke-width': 1.2 }));
      svg.appendChild(el('line', { x1: bx, y1: PY + 24, x2: bx, y2: by, stroke: '#fbbf24', 'stroke-dasharray': '4 3', 'stroke-width': 1.2 }));

      svg.appendChild(el('rect', {
        x: bx, y: by, width: w, height: h,
        fill: clipped ? 'rgba(251, 113, 133, 0.2)' : 'rgba(52, 211, 153, 0.16)',
        stroke: clipped ? '#fb7185' : '#34d399',
        'stroke-width': 2, rx: 6
      }));
      svg.appendChild(el('text', {
        x: bx + w / 2, y: by + h / 2 + 4,
        fill: '#f4f4f5', 'font-size': 12, 'font-family': 'sans-serif', 'text-anchor': 'middle'
      }, 'Кнопка'));
      if (clipped) {
        svg.appendChild(el('text', { x: PX + PW - 8, y: PY + PH - 10, fill: '#fb7185', 'font-size': 11, 'font-family': 'monospace', 'text-anchor': 'end' }, '⚠ Кнопка вылезла за край родителя!'));
      }
    } else {
      const PX = OX + 60, PY = OY + 35, PW = 380, PH = 240;
      svg.appendChild(el('rect', { x: PX, y: PY, width: PW, height: PH, fill: 'rgba(24,24,32,0.9)', stroke: '#52525b', 'stroke-width': 1.5, rx: 6 }));
      svg.appendChild(el('rect', { x: PX, y: PY, width: PW, height: 24, fill: '#1d1d26', rx: 6 }));
      svg.appendChild(el('text', { x: PX + 10, y: PY + 16, fill: '#d4d4d8', 'font-size': 11, 'font-family': 'sans-serif' }, 'Окно теста sizeHint()'));

      const hint = calcSizeHint(state.btnText);
      hintSizeLabel.textContent = `sizeHint: ${hint.w}×${hint.h}`;
      const bw = state.useSizeHint ? hint.w : state.sizehint.w;
      const bh = state.useSizeHint ? hint.h : state.sizehint.h;
      const bx = PX + 25, by = PY + 90;
      const tooSmall = bw < hint.w;

      const clipId = 'btnClip';
      const defs = el('defs');
      const cp = el('clipPath', { id: clipId });
      cp.appendChild(el('rect', { x: bx, y: by, width: bw, height: bh, rx: 6 }));
      defs.appendChild(cp);
      svg.appendChild(defs);

      svg.appendChild(el('rect', {
        x: bx, y: by, width: bw, height: bh,
        fill: tooSmall ? 'rgba(251, 113, 133, 0.16)' : 'rgba(52, 211, 153, 0.16)',
        stroke: tooSmall ? '#fb7185' : '#34d399',
        'stroke-width': 2, rx: 6
      }));
      svg.appendChild(el('text', {
        x: bx + bw / 2, y: by + bh / 2 + 4,
        fill: '#f4f4f5', 'font-size': 12.5, 'font-family': 'sans-serif', 'text-anchor': 'middle',
        'clip-path': `url(#${clipId})`
      }, state.btnText));

      if (tooSmall) {
        svg.appendChild(el('text', { x: bx, y: by + bh + 22, fill: '#fb7185', 'font-size': 11, 'font-family': 'monospace' },
          `⚠ Текст обрезан! Нужно минимум ${hint.w}px, а задано ${bw}px.`));
      } else {
        svg.appendChild(el('text', { x: bx, y: by + bh + 22, fill: '#34d399', 'font-size': 11, 'font-family': 'monospace' },
          `✓ Поместилось целиком (${bw}×${bh} px)`));
      }
    }
  }

  function renderSliders() {
    slidersBox.innerHTML = '';
    textBox.style.display = state.mode === 'sizehint' ? 'block' : 'none';

    if (state.mode === 'geometry') {
      const specs = [
        ['x', 0, 240, state.geometry.x],
        ['y', 0, 150, state.geometry.y],
        ['width', 120, 340, state.geometry.w],
        ['height', 80, 240, state.geometry.h]
      ];
      addSliderRows(specs, (k, v) => {
        const mapKey = k === 'width' ? 'w' : k === 'height' ? 'h' : k;
        state.geometry[mapKey] = v;
        updateAll();
      });
    } else if (state.mode === 'child') {
      const specs = [
        ['move x', 0, 280, state.child.x],
        ['move y', 0, 210, state.child.y],
        ['width', 50, 220, state.child.w],
        ['height', 28, 120, state.child.h]
      ];
      addSliderRows(specs, (k, v) => {
        const mapKey = k === 'move x' ? 'x' : k === 'move y' ? 'y' : k === 'width' ? 'w' : 'h';
        state.child[mapKey] = v;
        updateAll();
      });
    } else {
      if (state.useSizeHint) {
        slidersBox.innerHTML = '<div data-lab-layout="layout-5">Включён <code data-lab-layout="layout-4">sizeHint()</code> — Qt сам вычисляет ширину и высоту под длину текста. Снимите галочку ниже, чтобы задать размер вручную.</div>';
      } else {
        const specs = [
          ['width', 50, 340, state.sizehint.w],
          ['height', 24, 90, state.sizehint.h]
        ];
        addSliderRows(specs, (k, v) => {
          state.sizehint[k === 'width' ? 'w' : 'h'] = v;
          updateAll();
        });
      }
    }
  }

  function addSliderRows(specs, onInput) {
    for (const [name, min, max, val] of specs) {
      const row = document.createElement('div');
      row.className = 'slider-row';
      row.innerHTML = `<span class="slider-name">${name}</span>
        <input type="range" min="${min}" max="${max}" value="${val}">
        <span class="slider-val">${val}</span>`;
      const input = row.querySelector('input');
      const valSpan = row.querySelector('.slider-val');
      input.addEventListener('input', () => {
        const n = Number(input.value);
        valSpan.textContent = n;
        onInput(name, n);
      });
      slidersBox.appendChild(row);
    }
  }

  function renderCodeAndCard() {
    if (state.mode === 'geometry') {
      const { x, y, w, h } = state.geometry;
      codeOut.textContent =
  `def initUI(self):
      self.setGeometry(${x}, ${y}, ${w}, ${h})
      self.setWindowTitle('Первая программа')`;
      explainTitle.textContent = 'SETGEOMETRY(X, Y, WIDTH, HEIGHT)';
      explainText.innerHTML = 'Первые два числа — координаты левого верхнего угла окна на мониторе, вторые два — ширина и высота. В PyQt точка <code>(0, 0)</code> находится в <b>ЛЕВОМ ВЕРХНЕМ</b> углу, а ось Y растёт <b>вниз</b>!';
    } else if (state.mode === 'child') {
      const { x, y, w, h } = state.child;
      codeOut.textContent =
  `self.btn = QPushButton('Кнопка', self)
  self.btn.resize(${w}, ${h})
  self.btn.move(${x}, ${y})`;
      explainTitle.textContent = 'MOVE + RESIZE ВНУТРИ РОДИТЕЛЯ';
      explainText.innerHTML = 'Передавая <code>self</code> в <code>QPushButton(\'Кнопка\', self)</code>, мы привязываем кнопку к окну-родителю. Теперь <code>move(x, y)</code> отсчитывается от левого верхнего угла рабочей области родителя, а не от края монитора.';
    } else {
      const hint = calcSizeHint(state.btnText);
      if (state.useSizeHint) {
        codeOut.textContent =
  `self.btn = QPushButton('${state.btnText.replace(/'/g, "\\'")}', self)
  self.btn.resize(self.btn.sizeHint())  # ≈ (${hint.w}, ${hint.h})
  self.btn.move(25, 90)`;
      } else {
        codeOut.textContent =
  `self.btn = QPushButton('${state.btnText.replace(/'/g, "\\'")}', self)
  self.btn.resize(${state.sizehint.w}, ${state.sizehint.h})  # жёсткий размер
  self.btn.move(25, 90)`;
      }
      explainTitle.textContent = 'SIZEHINT() — УМНЫЙ РАЗМЕР';
      explainText.innerHTML = '<code>sizeHint()</code> просит Qt рассчитать рекомендуемый размер виджета по его тексту и шрифту. Попробуйте ввести длинный текст и сравните с ручным <code>resize()</code>!';
    }
  }

  function updateAll() {
    renderSVG();
    renderCodeAndCard();
  }

  shadow.querySelectorAll('#modeTabs .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      shadow.querySelectorAll('#modeTabs .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      renderSliders();
      updateAll();
    });
  });

  btnTextInput.addEventListener('input', () => {
    state.btnText = btnTextInput.value || ' ';
    updateAll();
  });

  useSizeHintChk.addEventListener('change', () => {
    state.useSizeHint = useSizeHintChk.checked;
    renderSliders();
    updateAll();
  });

  shadow.getElementById('resetBtn').addEventListener('click', () => {
    state.geometry = { ...DEFAULTS.geometry };
    state.child = { ...DEFAULTS.child };
    state.sizehint = { ...DEFAULTS.sizehint };
    state.btnText = 'Нажми на меня, я длинная кнопка';
    btnTextInput.value = state.btnText;
    state.useSizeHint = true;
    useSizeHintChk.checked = true;
    renderSliders();
    updateAll();
  });

  shadow.getElementById('copyCodeBtn').addEventListener('click', (e) => {
    navigator.clipboard?.writeText(codeOut.textContent);
    e.target.textContent = 'Скопировано!';
    setTimeout(() => e.target.textContent = 'Копировать', 1200);
  });

  svg.addEventListener('mousemove', (e) => {
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 560;
    const sy = ((e.clientY - rect.top) / rect.height) * 400;
    const x = Math.round(sx - 42);
    const y = Math.round(sy - 30);
    if (x >= 0 && x <= 500 && y >= 0 && y <= 350) {
      cursorReadout.textContent = `Курсор на холсте PyQt: x = ${x}, y = ${y}`;
    }
  });

  renderSliders();
  updateAll();
}
