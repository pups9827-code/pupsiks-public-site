import './copy.js';

export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · QPainter &amp; L-системы</span>
      </div>
      <h2 class="lab-title">Рисуем примитивами QPainter и растим фракталы L-систем</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="mainTabs">
    <button class="pill-btn active" data-tab="painter">1. QPainter: QPen (обводка) и QBrush (заливка)</button>
    <button class="pill-btn" data-tab="lsystem">2. Симулятор L-систем (Кох, Гильберт, Дерево)</button>
  </div>

  <div class="lab-grid-2">
    <div class="paint-canvas-box">
      <svg id="paint-svg" viewBox="0 0 420 320" xmlns="http://www.w3.org/2000/svg"></svg>
    </div>

    <div data-lab-layout="layout-1">
      <div class="panel-box" id="controlsBox"></div>

      <div class="panel-box" id="lstrPanel" data-lab-layout="layout-2">
        <div class="panel-label"><span>Сгенерированная L-строка</span><span id="lstrLen">длина: —</span></div>
        <div class="lstr-box" id="lstrBox" tabindex="0" role="region" aria-label="Сгенерированная L-строка"></div>
      </div>

      <div class="code-box">
        <div class="code-box-head">
          <span id="codeHead">Python · paintEvent</span>
          <button class="copy-mini" id="copyBtn">Копировать</button>
        </div>
        <pre tabindex="0" id="codeOut"></pre>
      </div>

      <div class="callout-card" id="explainCard">
        <div class="callout-card-title" id="explainTitle">QPEN VS QBRUSH</div>
        <p id="explainText"></p>
      </div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  let tab = 'painter';
  let shape = 'rect';
  let shapeParams = { x: 110, y: 70, w: 200, h: 150, penW: 3, penColor: '#34d399', brushColor: '#1e293b' };
  let lsysPreset = 'koch';
  let lsysDepth = 2;

  const svg = shadow.getElementById('paint-svg');
  const controlsBox = shadow.getElementById('controlsBox');
  const lstrPanel = shadow.getElementById('lstrPanel');
  const lstrBox = shadow.getElementById('lstrBox');
  const lstrLen = shadow.getElementById('lstrLen');
  const codeOut = shadow.getElementById('codeOut');
  const codeHead = shadow.getElementById('codeHead');
  const explainTitle = shadow.getElementById('explainTitle');
  const explainText = shadow.getElementById('explainText');

  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs = {}, text = null) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== null) n.textContent = text;
    return n;
  }

  function hexToRgbTuple(hex) {
    const m = hex.replace('#', '');
    return `(${parseInt(m.slice(0,2),16)}, ${parseInt(m.slice(2,4),16)}, ${parseInt(m.slice(4,6),16)})`;
  }

  function drawShape() {
    lstrPanel.style.display = 'none';
    codeHead.textContent = 'Python · paintEvent(self, event)';
    svg.innerHTML = '';

    // Subtle grid
    for (let x = 0; x <= 420; x += 40) {
      svg.appendChild(el('line', { x1: x, y1: 0, x2: x, y2: 320, stroke: '#151822', 'stroke-width': 1 }));
    }
    for (let y = 0; y <= 320; y += 40) {
      svg.appendChild(el('line', { x1: 0, y1: y, x2: 420, y2: y, stroke: '#151822', 'stroke-width': 1 }));
    }
    svg.appendChild(el('text', { x: 8, y: 16, fill: 'var(--text-muted)', 'font-size': 10, 'font-family': 'monospace' }, '(0, 0)'));

    const { x, y, w, h, penW, penColor, brushColor } = shapeParams;
    if (shape === 'rect') {
      svg.appendChild(el('rect', { x, y, width: w, height: h, fill: brushColor, stroke: penColor, 'stroke-width': penW }));
      svg.appendChild(el('circle', { cx: x, cy: y, r: 4, fill: '#fbbf24' }));
      svg.appendChild(el('text', { x: x + 6, y: y - 6, fill: '#fbbf24', 'font-size': 10, 'font-family': 'monospace' }, `(${x}, ${y})`));
      codeOut.textContent =
  `def paintEvent(self, event):
    qp = QPainter()
    qp.begin(self)
    qp.setPen(QPen(QColor${hexToRgbTuple(penColor)}, ${penW}))
    qp.setBrush(QColor${hexToRgbTuple(brushColor)})
    qp.drawRect(${x}, ${y}, ${w}, ${h})
    qp.end()`;
    } else if (shape === 'ellipse') {
      svg.appendChild(el('rect', { x, y, width: w, height: h, fill: 'none', stroke: '#334155', 'stroke-dasharray': '4 3', 'stroke-width': 1 }));
      svg.appendChild(el('ellipse', { cx: x + w/2, cy: y + h/2, rx: w/2, ry: h/2, fill: brushColor, stroke: penColor, 'stroke-width': penW }));
      svg.appendChild(el('circle', { cx: x, cy: y, r: 4, fill: '#fbbf24' }));
      codeOut.textContent =
  `def paintEvent(self, event):
    qp = QPainter()
    qp.begin(self)
    qp.setPen(QPen(QColor${hexToRgbTuple(penColor)}, ${penW}))
    qp.setBrush(QColor${hexToRgbTuple(brushColor)})
    qp.drawEllipse(${x}, ${y}, ${w}, ${h})
    qp.end()`;
    } else {
      const x2 = x + w, y2 = y + h;
      svg.appendChild(el('line', { x1: x, y1: y, x2, y2, stroke: penColor, 'stroke-width': penW, 'stroke-linecap': 'round' }));
      svg.appendChild(el('circle', { cx: x, cy: y, r: 4, fill: '#fbbf24' }));
      svg.appendChild(el('circle', { cx: x2, cy: y2, r: 4, fill: '#818cf8' }));
      svg.appendChild(el('text', { x: x + 6, y: y - 6, fill: '#fbbf24', 'font-size': 10, 'font-family': 'monospace' }, `(${x}, ${y})`));
      svg.appendChild(el('text', { x: x2 + 6, y: y2 + 4, fill: '#818cf8', 'font-size': 10, 'font-family': 'monospace' }, `(${x2}, ${y2})`));
      codeOut.textContent =
  `def paintEvent(self, event):
    qp = QPainter()
    qp.begin(self)
    qp.setPen(QPen(QColor${hexToRgbTuple(penColor)}, ${penW}))
    qp.drawLine(${x}, ${y}, ${x2}, ${y2})
    qp.end()`;
    }

  }

  function renderPainter() {
    drawShape();
    const { x, y, w, h, penW } = shapeParams;
    controlsBox.innerHTML = `
      <div class="panel-label"><span>Фигура и кисти</span></div>
      <div class="lab-tabs" data-lab-layout="layout-3">
        <button class="pill-btn ${shape==='rect'?'active':''}" data-sh="rect">drawRect</button>
        <button class="pill-btn ${shape==='ellipse'?'active':''}" data-sh="ellipse">drawEllipse</button>
        <button class="pill-btn ${shape==='line'?'active':''}" data-sh="line">drawLine</button>
      </div>
      <div class="slider-row"><label class="slider-name" for="sx">x</label><input type="range" id="sx" min="20" max="200" value="${x}"><span class="slider-val">${x}</span></div>
      <div class="slider-row"><label class="slider-name" for="sy">y</label><input type="range" id="sy" min="20" max="160" value="${y}"><span class="slider-val">${y}</span></div>
      <div class="slider-row"><label class="slider-name" for="sw">w / dx</label><input type="range" id="sw" min="40" max="220" value="${w}"><span class="slider-val">${w}</span></div>
      <div class="slider-row"><label class="slider-name" for="sh">h / dy</label><input type="range" id="sh" min="40" max="160" value="${h}"><span class="slider-val">${h}</span></div>
      <div class="slider-row"><label class="slider-name" for="spw">QPen px</label><input type="range" id="spw" min="1" max="10" value="${penW}"><span class="slider-val">${penW}</span></div>
      <div data-lab-layout="layout-4">
        <div>
          <div data-lab-layout="layout-5">QPen (обводка)</div>
          <div class="color-dot-row" id="penSwatches"></div>
        </div>
        <div>
          <div data-lab-layout="layout-5">QBrush (заливка)</div>
          <div class="color-dot-row" id="brushSwatches"></div>
        </div>
      </div>`;

    const shapes = controlsBox.querySelectorAll('[data-sh]');
    shapes.forEach(button => {
      button.setAttribute('aria-pressed', String(shape === button.dataset.sh));
      button.onclick = () => {
        shape = button.dataset.sh;
        highlight(shapes, button);
        drawShape();
      };
    });
    [['sx','x'], ['sy','y'], ['sw','w'], ['sh','h'], ['spw','penW']].forEach(([id, k]) => {
      const inp = shadow.getElementById(id);
      inp.oninput = () => {
        shapeParams[k] = Number(inp.value);
        inp.nextElementSibling.textContent = inp.value;
        drawShape();
      };
    });

    addSwatches('penSwatches', 'penColor', 'Обводка', ['#34d399', '#818cf8', '#fb7185', '#fbbf24', '#ffffff']);
    addSwatches('brushSwatches', 'brushColor', 'Заливка', ['#1e293b', '#064e3b', '#312e81', '#7f1d1d', '#0b0d14']);

    explainTitle.textContent = 'QPEN (КОНТУР) И QBRUSH (ЗАЛИВКА)';
    explainText.innerHTML = 'Рисовать можно только внутри <code>paintEvent</code> между <code>qp.begin(self)</code> и <code>qp.end()</code>. Обратите внимание: у <code>drawEllipse(x, y, w, h)</code> координаты — это вписывающий прямоугольник, а не центр!';
  }

  function highlight(buttons, current) {
    for (const item of buttons) {
      item.classList.toggle('active', item === current);
      item.setAttribute('aria-pressed', String(item === current));
    }
  }

  function addSwatches(id, key, label, colors) {
    const row = shadow.getElementById(id);
    for (const color of colors) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'swatch';
      button.style.background = color;
      button.setAttribute('aria-label', label + ' ' + color);
      button.onclick = () => {
        shapeParams[key] = color;
        highlight(row.children, button);
        drawShape();
      };
      row.appendChild(button);
    }
    highlight(row.children, row.children[colors.indexOf(shapeParams[key])]);
  }

  const LSYS = {
    koch: {
      name: 'Кривая Коха',
      axiom: 'F',
      rules: { F: 'F-F++F-F' },
      angle: 60,
      maxDepth: 4,
      startAngle: 0,
      desc: 'Аксиома F, правило F -> F-F++F-F, угол 60°. Каждый отрезок делится на 4 звена с треугольным «зубцом».'
    },
    hilbert: {
      name: 'Кривая Гильберта',
      axiom: 'X',
      rules: { X: '-YF+XFX+FY-', Y: '+XF-YFY-FX+' },
      angle: 90,
      maxDepth: 4,
      startAngle: 0,
      desc: 'Символы X и Y нужны только для перезаписи строки — при рисовании они игнорируются, рисует только F!'
    },
    tree: {
      name: 'Фрактальное дерево ([ ])',
      axiom: 'F',
      rules: { F: 'FF+[+F-F-F]-[-F+F+F]' },
      angle: 22.5,
      maxDepth: 3,
      startAngle: -90,
      desc: 'Символ [ сохраняет (x, y, угол) в стек, а ] возвращает черепашку обратно для рисования следующей ветки.'
    }
  };

  function expandLSystem(preset, depth) {
    let s = preset.axiom;
    for (let i = 0; i < depth; i++) {
      let next = '';
      for (const ch of s) next += preset.rules[ch] || ch;
      s = next;
    }
    return s;
  }

  function drawFractal() {
    lstrPanel.style.display = 'block';
    codeHead.textContent = 'Python · Шаг черепашки L-системы';
    const preset = LSYS[lsysPreset];
    if (lsysDepth > preset.maxDepth) lsysDepth = preset.maxDepth;
    const lstr = expandLSystem(preset, lsysDepth);

    lstrLen.textContent = `символов: ${lstr.length}`;
    lstrBox.textContent = lstr.length > 500 ? lstr.slice(0, 500) + ' …' : lstr;

    // Compute polyline segments
    let x = 0, y = 0, ang = preset.startAngle;
    const stack = [];
    const segs = [];
    let minX = 0, maxX = 0, minY = 0, maxY = 0;

    for (const ch of lstr) {
      if (ch === 'F' || ch === 'f') {
        const rad = ang * Math.PI / 180;
        const nx = x + Math.cos(rad);
        const ny = y + Math.sin(rad);
        if (ch === 'F') segs.push([x, y, nx, ny]);
        x = nx; y = ny;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      } else if (ch === '+') {
        ang += preset.angle;
      } else if (ch === '-') {
        ang -= preset.angle;
      } else if (ch === '[') {
        stack.push([x, y, ang]);
      } else if (ch === ']') {
        if (stack.length) [x, y, ang] = stack.pop();
      } else if (ch === '|') {
        ang += 180;
      }
    }

    svg.innerHTML = '';
    const pad = 28;
    const spanX = Math.max(1e-3, maxX - minX);
    const spanY = Math.max(1e-3, maxY - minY);
    const scale = Math.min((420 - pad * 2) / spanX, (320 - pad * 2) / spanY);
    const offX = (420 - spanX * scale) / 2 - minX * scale;
    const offY = (320 - spanY * scale) / 2 - minY * scale;

    if (segs.length === 0) {
      svg.appendChild(el('text', { x: 210, y: 160, fill: '#a1a1aa', 'font-size': 13, 'text-anchor': 'middle' },
        'На шаге 0 в L-строке только X — увеличьте глубину до 1!'));
    } else {
      const d = segs.map(([x1,y1,x2,y2]) =>
        `M${(x1*scale+offX).toFixed(1)},${(y1*scale+offY).toFixed(1)}L${(x2*scale+offX).toFixed(1)},${(y2*scale+offY).toFixed(1)}`
      ).join('');
      svg.appendChild(el('path', {
        d, fill: 'none',
        stroke: lsysPreset === 'tree' ? '#34d399' : '#818cf8',
        'stroke-width': lsysDepth >= 3 ? 1.3 : 2,
        'stroke-linecap': 'round'
      }));
    }

    codeOut.textContent =
  `# Аксиома: '${preset.axiom}', угол: ${preset.angle}°
import math

rad = math.radians(alpha)
x1 = x0 + step * math.cos(rad)
y1 = y0 + step * math.sin(rad)
qp.drawLine(int(x0), int(y0), int(x1), int(y1))`;

    explainTitle.textContent = preset.name.toUpperCase();
    explainText.textContent = preset.desc;
  }

  function renderLSystem() {
    drawFractal();
    const preset = LSYS[lsysPreset];
    controlsBox.innerHTML = `
      <div class="panel-label"><span>Выбор фрактала и глубина</span><span id="angle">угол ${preset.angle}°</span></div>
      <div class="lab-tabs" data-lab-layout="layout-3">
        <button class="pill-btn ${lsysPreset==='koch'?'active':''}" data-ls="koch">Кривая Коха</button>
        <button class="pill-btn ${lsysPreset==='hilbert'?'active':''}" data-ls="hilbert">Кривая Гильберта</button>
        <button class="pill-btn ${lsysPreset==='tree'?'active':''}" data-ls="tree">Дерево ([ ])</button>
      </div>
      <div class="slider-row">
        <label class="slider-name" for="lsDepth">глубина</label>
        <input type="range" id="lsDepth" min="0" max="${preset.maxDepth}" value="${lsysDepth}">
        <span class="slider-val">${lsysDepth}</span>
      </div>`;

    const depth = shadow.getElementById('lsDepth');
    const choices = controlsBox.querySelectorAll('[data-ls]');
    choices.forEach(button => {
      button.setAttribute('aria-pressed', String(lsysPreset === button.dataset.ls));
      button.onclick = () => {
        lsysPreset = button.dataset.ls;
        highlight(choices, button);
        drawFractal();
        const next = LSYS[lsysPreset];
        controlsBox.querySelector('#angle').textContent = 'угол ' + next.angle + '°';
        depth.max = next.maxDepth;
        depth.value = lsysDepth;
        depth.nextElementSibling.textContent = depth.value;
      };
    });
    depth.oninput = () => {
      lsysDepth = Number(depth.value);
      depth.nextElementSibling.textContent = depth.value;
      drawFractal();
    };
  }

  function render() {
    if (tab === 'painter') renderPainter();
    else renderLSystem();
  }

  shadow.querySelectorAll('#mainTabs .pill-btn').forEach(b => {
    b.addEventListener('click', () => {
      shadow.querySelectorAll('#mainTabs .pill-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      tab = b.dataset.tab;
      render();
    });
  });

  shadow.getElementById('resetBtn').addEventListener('click', () => {
    shape = 'rect';
    shapeParams = { x: 110, y: 70, w: 200, h: 150, penW: 3, penColor: '#34d399', brushColor: '#1e293b' };
    lsysPreset = 'koch';
    lsysDepth = 2;
    render();
  });

  shadow.getElementById('copyBtn').addEventListener('click', (e) => {
    globalThis.copyCode(e.currentTarget, codeOut);
  });

  render();
}
