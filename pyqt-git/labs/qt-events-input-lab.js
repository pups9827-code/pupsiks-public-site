import './copy.js';

export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · События и Сборка</span>
      </div>
      <h2 class="lab-title">Шпион клавиатуры, трекинг мыши и команда PyInstaller</h2>
    </div>
  </div>

  <div class="lab-tabs" id="modeTabs">
    <button class="pill-btn active" data-mode="keyboard">1. Клавиатура и модификаторы</button>
    <button class="pill-btn" data-mode="mouse">2. Мышь и setMouseTracking</button>
    <button class="pill-btn" data-mode="pyinstaller">3. Конструктор PyInstaller</button>
  </div>

  <div class="lab-grid-2" id="mainGrid"></div>
</div>
`;

export function initialize(shadow) {
  let mode = 'keyboard';
  let tracking = false;
  let mouseDown = false;
  let pyFlags = { onefile: true, noconsole: true, icon: false, name: true, data: false, os: 'win' };

  const grid = shadow.getElementById('mainGrid');

  function render() {
    const active = shadow.activeElement;
    if (mode === 'keyboard') {
      grid.innerHTML = `
        <div data-lab-layout="layout-1">
          <div class="panel-box" tabindex="0" id="keyZone" data-lab-layout="layout-2" role="group" aria-labelledby="keyHint">
            <div class="panel-label" id="keyHint">Нажмите клавишу. Для выхода используйте Tab или Shift+Tab.</div>
            <div id="keyReadout" data-lab-layout="layout-3" role="status">
              Клавиша: <span data-lab-layout="layout-4">—</span><span></span><br>
              Qt.Key: <span data-lab-layout="layout-5">—</span><br>
              Модификаторы: <span data-lab-layout="layout-6">None</span>
            </div>
            <div data-lab-layout="layout-7" id="virtKeys">
              <button type="button" class="key-cap" data-vk="Key_F" data-txt="f" data-code="70">F (70)</button>
              <button type="button" class="key-cap" data-vk="Key_Space" data-txt=" " data-code="32">Space (32)</button>
              <button type="button" class="key-cap" data-vk="Key_Escape" data-txt="" data-code="16777216">Esc</button>
              <button type="button" class="key-cap" data-vk="Key_S" data-txt="s" data-code="83" data-mod="ControlModifier">Ctrl + S</button>
              <button type="button" class="key-cap" data-vk="Key_Q" data-txt="q" data-code="81" data-mod="AltModifier | ShiftModifier">Alt + Shift + Q</button>
            </div>
          </div>
          <div class="callout-card warn">
            <div class="callout-card-title">ПОБИТОВОЕ | ПРОТИВ OR</div>
            <p>Для проверки нескольких модификаторов (Ctrl + Shift или Alt + Shift) в PyQt6 используется побитовое ИЛИ <code>|</code>, а не ключевое слово <code>or</code>!</p>
          </div>
        </div>
        <div class="code-box">
          <div class="code-box-head"><span>Python · keyPressEvent(self, event)</span><button class="copy-mini" id="copyBtn">Копировать</button></div>
          <pre tabindex="0" id="codeOut">def keyPressEvent(self, event):
    if (event.modifiers() == (Qt.KeyboardModifier.AltModifier
                              | Qt.KeyboardModifier.ShiftModifier)
            and event.key() == Qt.Key.Key_Q):
        self.close()
    elif event.key() == Qt.Key.Key_Escape:
        self.close()</pre>
        </div>`;

      const keyZone = shadow.getElementById('keyZone');
      const [keyLabel, keyCode, keyName, keyMods] = shadow.querySelectorAll('#keyReadout span');
      const showKey = (txt, qtKey, code, mods) => {
        keyLabel.textContent = txt || 'спецклавиша';
        keyCode.textContent = ` (код: ${code})`;
        keyName.textContent = `Qt.Key.${qtKey}`;
        keyMods.textContent = mods || 'NoModifier';
      };
      keyZone.addEventListener('keydown', (e) => {
        if (e.target !== keyZone || e.isComposing || e.key === 'Tab' || e.key === 'Escape') return;
        // Observe shortcuts without taking them away from the browser.
        if (!(e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) &&
            (e.code === 'Space' || e.key.startsWith('Arrow'))) e.preventDefault();
        const mods = [];
        if (e.ctrlKey || e.metaKey) mods.push('ControlModifier');
        if (e.shiftKey) mods.push('ShiftModifier');
        if (e.altKey) mods.push('AltModifier');
        const QT_KEY_MAP = {
          Space: 'Key_Space', Enter: 'Key_Return', Escape: 'Key_Escape',
          Backspace: 'Key_Backspace', Delete: 'Key_Delete',
          ArrowLeft: 'Key_Left', ArrowRight: 'Key_Right', ArrowUp: 'Key_Up', ArrowDown: 'Key_Down'
        };
        let kName = QT_KEY_MAP[e.code] || QT_KEY_MAP[e.key];
        if (!kName) {
          if (e.code && e.code.startsWith('Key')) kName = 'Key_' + e.code.slice(3);
          else if (e.code && e.code.startsWith('Digit')) kName = 'Key_' + e.code.slice(5);
          else kName = 'Key_' + (e.key || 'Unknown');
        }
        showKey(e.key === ' ' ? 'Space' : e.key, kName, e.keyCode, mods.join(' | '));
      });
      shadow.querySelectorAll('#virtKeys .key-cap').forEach(el => {
        el.onclick = () => showKey(el.dataset.txt, el.dataset.vk, el.dataset.code, el.dataset.mod || '');
      });

    }
    else if (mode === 'mouse') {
      grid.innerHTML = `
        <div data-lab-layout="layout-1">
          <div class="panel-box">
            <div data-lab-layout="layout-8">
              <label data-lab-layout="layout-9">
                <input type="checkbox" id="trkChk" ${tracking ? 'checked' : ''}>
                <code>self.setMouseTracking(${tracking ? 'True' : 'False'})</code>
              </label>
            </div>
          </div>
          <div class="mouse-pad" id="mousePad">
            <div id="mouseText">${tracking ? 'Водите мышкой: координаты обновляются всегда!' : 'Зажмите кнопку мыши и двигайте (трекинг выключен)'}</div>
          </div>
          <div class="status-strip neutral" id="mouseStatus">event.pos(): (—, —) | button: None</div>
        </div>
        <div data-lab-layout="layout-1">
          <div class="code-box">
            <div class="code-box-head"><span>Python · События мыши</span><button class="copy-mini" id="copyBtn">Копировать</button></div>
            <pre tabindex="0" id="codeOut">def initUI(self):
    self.setMouseTracking(${tracking ? 'True' : 'False'})

def mouseMoveEvent(self, event):
    x, y = event.pos().x(), event.pos().y()
    self.coords.setText(f"Координаты: {x}, {y}")

def mousePressEvent(self, event):
    if event.button() == Qt.MouseButton.LeftButton:
        self.btn.setText("Левая")
    elif event.button() == Qt.MouseButton.RightButton:
        self.btn.setText("Правая")</pre>
          </div>
          <div class="callout-card">
            <div class="callout-card-title">ЗАЧЕМ SETMOUSETRACKING(TRUE)?</div>
            <p>По умолчанию Qt экономит ресурсы и вызывает <code>mouseMoveEvent</code> только пока кнопка мыши зажата. Включите галочку, чтобы отслеживать каждое движение.</p>
          </div>
        </div>`;

      shadow.getElementById('trkChk').onchange = (e) => { tracking = e.target.checked; render(); };
      const pad = shadow.getElementById('mousePad');
      const st = shadow.getElementById('mouseStatus');
      pad.oncontextmenu = (e) => e.preventDefault();
      pad.onmousedown = (e) => {
        mouseDown = true;
        const b = e.button === 0 ? 'LeftButton' : e.button === 2 ? 'RightButton' : 'MiddleButton';
        const r = pad.getBoundingClientRect();
        st.textContent = `mousePressEvent: (${Math.round(e.clientX-r.left)}, ${Math.round(e.clientY-r.top)}) | Qt.MouseButton.${b}`;
      };
      pad.onmouseup = pad.onmouseleave = () => { mouseDown = false; };
      pad.onmousemove = (e) => {
        if (!tracking && !mouseDown) return;
        const r = pad.getBoundingClientRect();
        st.textContent = `mouseMoveEvent: (${Math.round(e.clientX-r.left)}, ${Math.round(e.clientY-r.top)})`;
      };
    }
    else {
      const sep = pyFlags.os === 'win' ? ';' : ':';
      const cmdParts = ['pyinstaller'];
      if (pyFlags.onefile) cmdParts.push('--onefile');
      if (pyFlags.noconsole) cmdParts.push('--noconsole');
      if (pyFlags.icon) cmdParts.push('--icon=app.ico');
      if (pyFlags.name) cmdParts.push('--name="MyQtApp"');
      if (pyFlags.data) cmdParts.push(`--add-data "films_db.sqlite${sep}."`);
      cmdParts.push('main.py');

      grid.innerHTML = `
        <div data-lab-layout="layout-1">
          <div class="panel-box">
            <div class="panel-label"><span>Выберите флаги сборки</span><span>ОС: ${pyFlags.os === 'win' ? 'Windows' : 'macOS / Linux'}</span></div>
            <div class="lab-tabs" data-lab-layout="layout-10">
              <button class="pill-btn ${pyFlags.os==='win'?'active':''}" id="osWin">Windows</button>
              <button class="pill-btn ${pyFlags.os==='unix'?'active':''}" id="osUnix">macOS / Linux</button>
            </div>
            <div class="chk-row">
              <label><input type="checkbox" id="f_onefile" ${pyFlags.onefile?'checked':''}> <code>--onefile</code> — упаковать в один исполняемый файл</label>
              <label><input type="checkbox" id="f_noconsole" ${pyFlags.noconsole?'checked':''}> <code>--noconsole</code> — скрыть чёрную консоль (отключите для отладки!)</label>
              <label><input type="checkbox" id="f_name" ${pyFlags.name?'checked':''}> <code>--name="MyQtApp"</code> — своё имя программы</label>
              <label><input type="checkbox" id="f_icon" ${pyFlags.icon?'checked':''}> <code>--icon=app.ico</code> — прикрепить иконку</label>
              <label><input type="checkbox" id="f_data" ${pyFlags.data?'checked':''}> <code>--add-data</code> — положить рядом БД / картинки</label>
            </div>
          </div>
          <div class="callout-card warn">
            <div class="callout-card-title">СЕКРЕТНАЯ ПАПКА _MEIPASS</div>
            <p>При использовании <code>--onefile</code> с <code>--add-data</code> в коде пути к БД и картинкам нужно оборачивать в <code>resource_path(...)</code> с проверкой <code>sys._MEIPASS</code>.</p>
          </div>
        </div>
        <div class="code-box">
          <div class="code-box-head"><span>Терминал · Готовая команда</span><button class="copy-mini" id="copyBtn">Копировать</button></div>
          <pre tabindex="0" id="codeOut">${cmdParts.join(' \\\n  ')}</pre>
        </div>`;

      shadow.getElementById('osWin').onclick = () => { pyFlags.os = 'win'; render(); };
      shadow.getElementById('osUnix').onclick = () => { pyFlags.os = 'unix'; render(); };
      [['f_onefile','onefile'], ['f_noconsole','noconsole'], ['f_name','name'], ['f_icon','icon'], ['f_data','data']].forEach(([id, k]) => {
        shadow.getElementById(id).onchange = (e) => { pyFlags[k] = e.target.checked; render(); };
      });
    }

    if (active?.id && !active.isConnected) shadow.getElementById(active.id)?.focus();
    shadow.getElementById('copyBtn').onclick = (e) => {
      globalThis.copyCode(e.currentTarget, shadow.getElementById('codeOut'));
    };
  }

  shadow.querySelectorAll('#modeTabs .pill-btn').forEach(b => {
    b.addEventListener('click', () => {
      shadow.querySelectorAll('#modeTabs .pill-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      mode = b.dataset.mode;
      render();
    });
  });

  render();
}
