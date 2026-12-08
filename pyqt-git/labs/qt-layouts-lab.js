export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · Компоновка</span>
      </div>
      <h2 class="lab-title">Потяните размер окна — сравните Layout и ручные координаты</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="layoutTabs">
    <button class="pill-btn active" data-layout="fixed">❌ Без Layout (move/resize)</button>
    <button class="pill-btn" data-layout="vbox">QVBoxLayout</button>
    <button class="pill-btn" data-layout="hbox">QHBoxLayout</button>
    <button class="pill-btn" data-layout="grid">QGridLayout</button>
    <button class="pill-btn" data-layout="form">QFormLayout</button>
    <button class="pill-btn" data-layout="nested">Вложенный Layout</button>
  </div>

  <div class="lab-grid-2">
    <div data-lab-layout="layout-1">
      <div class="win-host">
        <div class="sim-win" id="simWin" data-lab-layout="layout-2">
          <div class="mock-titlebar">
            <span id="winDimTitle">Окно (320 × 230)</span>
            <div class="traffic-lights"><span class="tl-red"></span><span class="tl-yellow"></span><span class="tl-green"></span></div>
          </div>
          <div class="sim-body" id="simBody"></div>
        </div>
      </div>

      <div class="panel-box">
        <div class="panel-label"><span>Потяните размер окна</span><span>тест ресайза</span></div>
        <div class="slider-row">
          <span class="slider-name">ширина</span>
          <input type="range" id="wSlider" min="170" max="440" value="320">
          <span class="slider-val" id="wVal">320</span>
        </div>
        <div class="slider-row">
          <span class="slider-name">высота</span>
          <input type="range" id="hSlider" min="140" max="260" value="230">
          <span class="slider-val" id="hVal">230</span>
        </div>
      </div>
    </div>

    <div data-lab-layout="layout-1">
      <div class="code-box">
        <div class="code-box-head">
          <span>Python · Код компоновки</span>
          <button class="copy-mini" id="copyBtn">Копировать</button>
        </div>
        <pre id="codeOut"></pre>
      </div>

      <div class="callout-card" id="explainCard">
        <div class="callout-card-title" id="explainTitle">БЕЗ LAYOUT</div>
        <p id="explainText"></p>
      </div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  let currentLayout = 'fixed';
  let winW = 320, winH = 230;

  const simWin = shadow.getElementById('simWin');
  const simBody = shadow.getElementById('simBody');
  const winDimTitle = shadow.getElementById('winDimTitle');
  const wSlider = shadow.getElementById('wSlider');
  const hSlider = shadow.getElementById('hSlider');
  const wVal = shadow.getElementById('wVal');
  const hVal = shadow.getElementById('hVal');
  const codeOut = shadow.getElementById('codeOut');
  const explainCard = shadow.getElementById('explainCard');
  const explainTitle = shadow.getElementById('explainTitle');
  const explainText = shadow.getElementById('explainText');

  const CODES = {
    fixed:
  `# Жёсткие координаты НЕ реагируют на размер окна!
  btn1 = QPushButton("Кнопка 1", self)
  btn1.move(20, 20); btn1.resize(130, 36)

  btn2 = QPushButton("Дальняя кнопка", self)
  btn2.move(230, 120); btn2.resize(140, 36)  # обрежется при сужении!`,
    vbox:
  `layout = QVBoxLayout()
  layout.addWidget(QPushButton("Кнопка раз"))
  layout.addWidget(QPushButton("Кнопка два"))
  layout.addWidget(QPushButton("Кнопка три"))

  central_widget.setLayout(layout)`,
    hbox:
  `layout = QHBoxLayout()
  layout.addWidget(QPushButton("Влево"))
  layout.addWidget(QPushButton("Прямо"))
  layout.addWidget(QPushButton("Вправо"))

  central_widget.setLayout(layout)`,
    grid:
  `layout = QGridLayout()
  layout.addWidget(QPushButton("(0, 0)"), 0, 0)
  layout.addWidget(QPushButton("(0, 1)"), 0, 1)
  layout.addWidget(QPushButton("(1, 0)"), 1, 0)
  layout.addWidget(QPushButton("(1, 1)"), 1, 1)
  # Растянем на 1 строку и 2 столбца:
  layout.addWidget(QPushButton("Я БОЛЬШАЯ"), 2, 0, 1, 2)`,
    form:
  `layout = QFormLayout()
  layout.addRow("Имя кота:", QLineEdit())
  layout.addRow("Возраст:", QSpinBox())
  layout.addRow("Характер:", QComboBox())`,
    nested:
  `main_layout = QVBoxLayout()
  main_layout.addWidget(QLabel("Мой супер-чат"))
  main_layout.addWidget(QTextEdit())

  btn_layout = QHBoxLayout()
  btn_layout.addWidget(QPushButton("Отправить"))
  btn_layout.addWidget(QPushButton("Удалить всё"))

  main_layout.addLayout(btn_layout)  # addLayout, не addWidget!`
  };

  const EXPLAINS = {
    fixed: ['err', 'ФИКСИРОВАННЫЕ КООРДИНАТЫ (ЛОМАЮТСЯ)', 'Уменьшите ширину до ~220px или высоту до 150px — «Дальняя кнопка» уедет за пределы окна! Поэтому в реальных программах вместо ручных координат используют Layout.'],
    vbox: ['tip', 'QVBOXLAYOUT (СТОЛБИК)', 'Выстраивает виджеты вертикально один под другим и автоматически растягивает их по ширине окна.'],
    hbox: ['tip', 'QHBOXLAYOUT (РЯД)', 'Выстраивает виджеты слева направо в одну строку и делит ширину между ними при растягивании окна.'],
    grid: ['tip', 'QGRIDLAYOUT (СЕТКА)', 'Раскладывает элементы по координатам (row, col). Аргументы rowSpan и colSpan позволяют растянуть виджет на несколько ячеек — идеально для калькуляторов.'],
    form: ['tip', 'QFORMLAYOUT (ФОРМА ИЗ 2 КОЛОНОК)', 'Удобная двухколоночная сетка: слева подпись, справа поле ввода (<code>addRow("Имя:", QLineEdit())</code>).'],
    nested: ['tip', 'ВЛОЖЕННЫЕ LAYOUT (МАТРЁШКА)', 'В вертикальный <code>main_layout</code> сверху кладём заголовок и текстовое поле, а вниз через <code>addLayout()</code> вкладываем горизонтальный ряд кнопок!']
  };

  function render() {
    simWin.style.width = winW + 'px';
    simWin.style.height = winH + 'px';
    winDimTitle.textContent = `Окно (${winW} × ${winH})`;

    simBody.innerHTML = '';
    if (currentLayout === 'fixed') {
      simBody.style.display = 'block';
      simBody.innerHTML = `
        <div class="sim-w" data-lab-layout="layout-3">Кнопка 1</div>
        <div class="sim-w accent" data-lab-layout="layout-4">Дальняя кнопка</div>`;
    } else if (currentLayout === 'vbox') {
      simBody.style.display = 'flex';
      simBody.style.flexDirection = 'column';
      simBody.style.gap = '8px';
      ['Кнопка раз', 'Кнопка два', 'Кнопка три'].forEach(t => {
        const d = document.createElement('div');
        d.className = 'sim-w';
        d.style.flex = '1';
        d.textContent = t;
        simBody.appendChild(d);
      });
    } else if (currentLayout === 'hbox') {
      simBody.style.display = 'flex';
      simBody.style.flexDirection = 'row';
      simBody.style.gap = '8px';
      simBody.style.alignItems = 'center';
      ['Влево', 'Прямо', 'Вправо'].forEach(t => {
        const d = document.createElement('div');
        d.className = 'sim-w';
        d.style.flex = '1';
        d.style.height = '42px';
        d.textContent = t;
        simBody.appendChild(d);
      });
    } else if (currentLayout === 'grid') {
      simBody.style.display = 'grid';
      simBody.style.gridTemplateColumns = '1fr 1fr';
      simBody.style.gridTemplateRows = '1fr 1fr 1fr';
      simBody.style.gap = '7px';
      ['(0, 0)', '(0, 1)', '(1, 0)', '(1, 1)'].forEach(t => {
        const d = document.createElement('div');
        d.className = 'sim-w';
        d.textContent = t;
        simBody.appendChild(d);
      });
      const big = document.createElement('div');
      big.className = 'sim-w accent';
      big.style.gridColumn = '1 / span 2';
      big.textContent = 'Я БОЛЬШАЯ (colSpan=2)';
      simBody.appendChild(big);
    } else if (currentLayout === 'form') {
      simBody.style.display = 'grid';
      simBody.style.gridTemplateColumns = 'auto 1fr';
      simBody.style.gap = '9px 12px';
      simBody.style.alignContent = 'start';
      const rows = [
        ['Имя кота:', 'Барсик'],
        ['Возраст:', '4 (SpinBox)'],
        ['Характер:', 'Очень ленивый ▾']
      ];
      rows.forEach(([l, v]) => {
        const lbl = document.createElement('div');
        lbl.className = 'sim-form-lbl';
        lbl.textContent = l;
        const inp = document.createElement('div');
        inp.className = 'sim-w inp';
        inp.textContent = v;
        simBody.appendChild(lbl);
        simBody.appendChild(inp);
      });
    } else if (currentLayout === 'nested') {
      simBody.style.display = 'flex';
      simBody.style.flexDirection = 'column';
      simBody.style.gap = '7px';
      simBody.innerHTML = `
        <div data-lab-layout="layout-5">Мой супер-чат (QLabel)</div>
        <div class="sim-w inp" data-lab-layout="layout-6">QTextEdit...</div>
        <div data-lab-layout="layout-7">
          <div class="sim-w accent" data-lab-layout="layout-8">Отправить</div>
          <div class="sim-w" data-lab-layout="layout-8">Удалить всё</div>
        </div>`;
    }

    codeOut.textContent = CODES[currentLayout];
    const [kind, title, text] = EXPLAINS[currentLayout];
    explainCard.className = 'callout-card' + (kind === 'err' ? ' err' : '');
    explainTitle.textContent = title;
    explainText.innerHTML = text;
  }

  shadow.querySelectorAll('#layoutTabs .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      shadow.querySelectorAll('#layoutTabs .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentLayout = btn.dataset.layout;
      render();
    });
  });

  wSlider.addEventListener('input', () => {
    winW = Number(wSlider.value);
    wVal.textContent = winW;
    render();
  });

  hSlider.addEventListener('input', () => {
    winH = Number(hSlider.value);
    hVal.textContent = winH;
    render();
  });

  shadow.getElementById('resetBtn').addEventListener('click', () => {
    winW = 320; winH = 230;
    wSlider.value = 320; hSlider.value = 230;
    wVal.textContent = 320; hVal.textContent = 230;
    render();
  });

  shadow.getElementById('copyBtn').addEventListener('click', (e) => {
    navigator.clipboard?.writeText(codeOut.textContent);
    e.target.textContent = 'Скопировано!';
    setTimeout(() => e.target.textContent = 'Копировать', 1200);
  });

  render();
}
