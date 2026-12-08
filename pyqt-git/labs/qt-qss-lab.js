export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · QSS</span>
      </div>
      <h2 class="lab-title">Живой редактор стилей PyQt (setStyleSheet)</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="presetTabs">
    <button class="pill-btn active" data-preset="pupsiks">Pupsiks Dark</button>
    <button class="pill-btn" data-preset="jetbrains">Darcula (как в учебнике)</button>
    <button class="pill-btn" data-preset="comic">Яркий (Lightblue + Green)</button>
  </div>

  <div class="lab-grid-2">
    <div data-lab-layout="layout-1">
      <div class="preview-app qss-win" id="previewApp">
        <div class="qmenu-bar qss-menubar">
          <div class="qmenu-item qss-menu-item">Файл</div>
          <div class="qmenu-item qss-menu-item">Правка</div>
          <div class="qmenu-item qss-menu-item">Справка</div>
        </div>
        <div class="qapp-body">
          <div class="qtext-browser qss-browser">
            <div data-lab-layout="layout-2">QTextBrowser + HTML</div>
            <div>Наведите курсор на кнопку ниже (сработает <code>:hover</code>) и нажмите её (сработает <code>:pressed</code>).</div>
          </div>
          <button class="qpush-btn qss-btn" id="testBtn">Нажми меня (QPushButton)</button>
        </div>
      </div>

      <div class="panel-box">
        <div class="panel-label"><span>Параметры QPushButton</span><span>крутите ползунки</span></div>
        <div class="slider-row">
          <span class="slider-name">radius</span>
          <input type="range" id="rSlider" min="0" max="20" value="8">
          <span class="slider-val" id="rVal">8px</span>
        </div>
        <div class="slider-row">
          <span class="slider-name">border</span>
          <input type="range" id="bSlider" min="1" max="5" value="2">
          <span class="slider-val" id="bVal">2px</span>
        </div>
        <div class="slider-row">
          <span class="slider-name">font-size</span>
          <input type="range" id="fSlider" min="11" max="18" value="13">
          <span class="slider-val" id="fVal">13px</span>
        </div>
      </div>
    </div>

    <div data-lab-layout="layout-1">
      <div class="code-box">
        <div class="code-box-head">
          <span>Python · self.setStyleSheet(...)</span>
          <button class="copy-mini" id="copyBtn">Копировать</button>
        </div>
        <pre id="codeOut"></pre>
      </div>

      <div class="callout-card">
        <div class="callout-card-title">ПСЕВДОСОСТОЯНИЯ И ФАЙЛЫ .QSS</div>
        <p>Синтаксис QSS почти как CSS: <code>QPushButton:hover</code> срабатывает при наведении, <code>:pressed</code> — в момент нажатия, а <code>QMenuBar::item:selected</code> — для субконтрола пункта меню.</p>
      </div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  const PRESETS = {
    pupsiks: {
      winBg: '#121215',
      tbBg: '#0e0e11',
      tbColor: '#ececf1',
      tbBorder: '#25252b',
      menuBg: '#18181c',
      menuColor: '#a1a1aa',
      menuHover: '#26262f',
      btnBg: '#18181c',
      btnColor: '#ececf1',
      btnBorder: '#36363f',
      hoverBorder: '#34d399',
      pressedBorder: '#059669'
    },
    jetbrains: {
      winBg: '#2b2b2b',
      tbBg: '#3c3f41',
      tbColor: '#a9b7c6',
      tbBorder: '#555555',
      menuBg: '#3c3f41',
      menuColor: '#a9b7c6',
      menuHover: '#555555',
      btnBg: '#3c3f41',
      btnColor: '#a9b7c6',
      btnBorder: '#555555',
      hoverBorder: '#3498db',
      pressedBorder: '#2980b9'
    },
    comic: {
      winBg: '#add8e6',
      tbBg: '#ffffff',
      tbColor: '#000080',
      tbBorder: '#16a34a',
      menuBg: '#fde047',
      menuColor: '#000000',
      menuHover: '#eab308',
      btnBg: '#ffffff',
      btnColor: '#111827',
      btnBorder: '#16a34a',
      hoverBorder: '#2563eb',
      pressedBorder: '#1d4ed8'
    }
  };

  let presetKey = 'pupsiks';
  let radius = 8, borderW = 2, fontSize = 13;

  const preview = shadow.querySelector('.qss-win');
  const codeOut = shadow.getElementById('codeOut');

  function render() {
    const p = PRESETS[presetKey];
    for (const [name, value] of Object.entries(p)) {
      preview.style.setProperty(`--qss-${name}`, value);
    }
    preview.style.setProperty('--qss-width', `${borderW}px`);
    preview.style.setProperty('--qss-radius', `${radius}px`);
    preview.style.setProperty('--qss-browser-radius', `${Math.max(4, radius - 2)}px`);
    preview.style.setProperty('--qss-size', `${fontSize}px`);

    codeOut.textContent =
  `self.setStyleSheet("""
  QMainWindow {
      background-color: ${p.winBg};
  }
  QTextBrowser {
      background-color: ${p.tbBg};
      color: ${p.tbColor};
      border: ${borderW}px solid ${p.tbBorder};
      font-size: ${fontSize}px;
  }
  QMenuBar {
      background-color: ${p.menuBg};
      color: ${p.menuColor};
  }
  QMenuBar::item:selected {
      background-color: ${p.menuHover};
  }
  QPushButton {
      background-color: ${p.btnBg};
      color: ${p.btnColor};
      border: ${borderW}px solid ${p.btnBorder};
      border-radius: ${radius}px;
      padding: 7px 14px;
  }
  QPushButton:hover {
      border: ${borderW}px solid ${p.hoverBorder};
  }
  QPushButton:pressed {
      border: ${borderW}px solid ${p.pressedBorder};
  }
  """)`;
  }

  shadow.querySelectorAll('#presetTabs .pill-btn').forEach(b => {
    b.addEventListener('click', () => {
      shadow.querySelectorAll('#presetTabs .pill-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      presetKey = b.dataset.preset;
      render();
    });
  });

  shadow.getElementById('rSlider').oninput = (e) => {
    radius = Number(e.target.value);
    shadow.getElementById('rVal').textContent = radius + 'px';
    render();
  };
  shadow.getElementById('bSlider').oninput = (e) => {
    borderW = Number(e.target.value);
    shadow.getElementById('bVal').textContent = borderW + 'px';
    render();
  };
  shadow.getElementById('fSlider').oninput = (e) => {
    fontSize = Number(e.target.value);
    shadow.getElementById('fVal').textContent = fontSize + 'px';
    render();
  };
  shadow.getElementById('resetBtn').onclick = () => {
    presetKey = 'pupsiks'; radius = 8; borderW = 2; fontSize = 13;
    shadow.getElementById('rSlider').value = 8; shadow.getElementById('rVal').textContent = '8px';
    shadow.getElementById('bSlider').value = 2; shadow.getElementById('bVal').textContent = '2px';
    shadow.getElementById('fSlider').value = 13; shadow.getElementById('fVal').textContent = '13px';
    shadow.querySelectorAll('#presetTabs .pill-btn').forEach(x => x.classList.toggle('active', x.dataset.preset === 'pupsiks'));
    render();
  };
  shadow.getElementById('copyBtn').onclick = (e) => {
    navigator.clipboard?.writeText(codeOut.textContent);
    e.target.textContent = 'Скопировано!';
    setTimeout(() => e.target.textContent = 'Копировать', 1200);
  };

  render();
}
