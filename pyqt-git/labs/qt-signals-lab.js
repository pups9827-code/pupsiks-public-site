import './copy.js';

export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · Сигналы и Слоты</span>
      </div>
      <h2 class="lab-title">Как сигналы «радиоволной» доходят до слотов</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="modeTabs">
    <button class="pill-btn active" data-mode="parens">1. Ловушка со скобками: self.hello vs self.hello()</button>
    <button class="pill-btn" data-mode="textchanged">2. Живой сигнал textChanged</button>
    <button class="pill-btn" data-mode="sender">3. Один слот на две кнопки: self.sender()</button>
  </div>

  <div class="flow-diagram" id="flowDiagram">
    <div class="flow-node" id="nodeSig">
      <div class="flow-node-title">Сигнал (Радиостанция)</div>
      <div class="flow-node-val" id="sigLabel">self.btn.clicked</div>
    </div>
    <div class="flow-arrow">→</div>
    <div class="flow-node" id="nodeConn">
      <div class="flow-node-title">Подключение (.connect)</div>
      <div class="flow-node-val" id="connLabel">ссылка на метод</div>
    </div>
    <div class="flow-arrow">→</div>
    <div class="flow-node" id="nodeSlot">
      <div class="flow-node-title">Слот (Радиоприёмник)</div>
      <div class="flow-node-val" id="slotLabel">self.hello</div>
    </div>
  </div>

  <div class="lab-grid-2">
    <div data-lab-layout="layout-1">
      <div class="mock-window">
        <div class="mock-titlebar">
          <span id="winTitle">Окно эксперимента</span>
          <div class="traffic-lights"><span class="tl-red"></span><span class="tl-yellow"></span><span class="tl-green"></span></div>
        </div>
        <div id="stage" data-lab-layout="layout-2"></div>
      </div>

      <div class="panel-box">
        <div class="panel-label"><span>Журнал событий (Event Log)</span><span>в реальном времени</span></div>
        <div class="log-feed" id="logFeed" tabindex="0" role="log" aria-label="Журнал событий"></div>
      </div>
    </div>

    <div data-lab-layout="layout-1">
      <div class="panel-box" id="controlsBox"></div>

      <div class="code-box">
        <div class="code-box-head">
          <span>Python · Активный фрагмент</span>
          <button class="copy-mini" id="copyBtn">Копировать</button>
        </div>
        <pre tabindex="0" id="codeOut"></pre>
      </div>

      <div class="callout-card" id="explainCard">
        <div class="callout-card-title" id="explainTitle">ПРИНЦИП</div>
        <p id="explainText"></p>
      </div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  let mode = 'parens';
  let useParensBug = false;
  let clickCount = 0;

  const stage = shadow.getElementById('stage');
  const controlsBox = shadow.getElementById('controlsBox');
  const codeOut = shadow.getElementById('codeOut');
  const logFeed = shadow.getElementById('logFeed');
  const explainCard = shadow.getElementById('explainCard');
  const explainTitle = shadow.getElementById('explainTitle');
  const explainText = shadow.getElementById('explainText');

  function addLog(msg, color = '#a1a1aa') {
    const row = document.createElement('div');
    row.style.color = color;
    row.textContent = msg;
    logFeed.prepend(row);
  }

  function pulseNodes(isErr = false) {
    const nodes = ['nodeSig', 'nodeConn', 'nodeSlot'];
    nodes.forEach((id, i) => {
      const el = shadow.getElementById(id);
      setTimeout(() => {
        el.classList.add(isErr ? 'err-pulse' : 'pulse');
        setTimeout(() => el.classList.remove('pulse', 'err-pulse'), 450);
      }, i * 110);
    });
  }

  function render() {
    logFeed.innerHTML = '';
    if (mode === 'parens') {
      shadow.getElementById('winTitle').textContent = 'Счётчик нажатий';
      shadow.getElementById('sigLabel').textContent = 'self.btn.clicked';
      shadow.getElementById('connLabel').textContent = useParensBug ? '.connect(None) ❌' : '.connect(self.count) ✓';
      shadow.getElementById('slotLabel').textContent = useParensBug ? 'вызвано сразу!' : 'ожидает клика';

      controlsBox.innerHTML = `
        <div class="panel-label"><span>Режим записи connect()</span></div>
        <div data-lab-layout="layout-3">
          <button class="pill-btn ${!useParensBug ? 'active' : ''}" id="noParensBtn">Правильно: без скобок</button>
          <button class="pill-btn ${useParensBug ? 'active' : ''}" id="withParensBtn">Ошибка: со скобками ()</button>
        </div>`;
      shadow.getElementById('noParensBtn').onclick = () => { useParensBug = false; clickCount = 0; render(); };
      shadow.getElementById('withParensBtn').onclick = () => { useParensBug = true; clickCount = 0; render(); };

      stage.innerHTML = '';
      const btn = document.createElement('button');
      btn.className = 'qt-btn';
      btn.textContent = useParensBug ? '1 (выполнилось при запуске!)' : `Нажатий: ${clickCount}`;
      const info = document.createElement('div');
      info.dataset.labLayout = 'layout-6';

      if (useParensBug) {
        info.innerHTML = '<span data-lab-layout="layout-4">TypeError: argument 1 has unexpected type \'NoneType\'</span> — метод вызвался в момент запуска, вернул None, и слот не привязался!';
        addLog('[initUI] Вызван self.count() сразу -> вернул None!', '#fb7185');
        addLog('[Qt] TypeError: в connect() передан None вместо функции', '#fb7185');
        pulseNodes(true);
      } else {
        info.textContent = 'Кликайте на кнопку — каждый клик посылает сигнал в слот self.count.';
        addLog('[initUI] Слот self.count подписан на сигнал clicked.', '#34d399');
      }

      btn.onclick = () => {
        if (useParensBug) {
          addLog('[click] Кнопка нажата, но обработчик НЕ подключён!', '#fbbf24');
          return;
        }
        clickCount += 1;
        btn.textContent = `Нажатий: ${clickCount}`;
        addLog(`[signal: clicked] -> вызван self.count() -> текст: "${clickCount}"`, '#34d399');
        pulseNodes(false);
      };

      stage.appendChild(btn);
      stage.appendChild(info);

      codeOut.textContent = useParensBug
        ? `# ❌ ОШИБКА: скобки () вызывают функцию прямо сейчас!
self.btn.clicked.connect(self.count())`
        : `# ✓ ВЕРНО: передаём ссылку на метод без скобок
self.btn.clicked.connect(self.count)`;

      explainCard.className = useParensBug ? 'callout-card err' : 'callout-card';
      explainTitle.textContent = useParensBug ? 'ЧАСТАЯ ОШИБКА НОВИЧКОВ' : 'ПРАВИЛЬНАЯ ПЕРЕДАЧА СЛОТА';
      explainText.innerHTML = useParensBug
        ? 'Когда вы ставите <code>()</code> внутри <code>connect(...)</code>, Python немедленно выполняет метод и передаёт в Qt его результат (<code>None</code>). А Qt ждёт саму функцию, чтобы вызывать её позже при клике.'
        : 'Мы передаём <code>self.count</code> как объект функции — без круглых скобок. Qt запоминает адрес метода и вызывает его только в момент нажатия кнопки.';
    }
    else if (mode === 'textchanged') {
      shadow.getElementById('winTitle').textContent = 'Живое приветствие';
      shadow.getElementById('sigLabel').textContent = 'textChanged(str)';
      shadow.getElementById('connLabel').textContent = 'передаёт аргумент text';
      shadow.getElementById('slotLabel').textContent = 'update_greeting(text)';

      controlsBox.innerHTML = `<div class="panel-label"><span>Подсказка</span></div>
        <div data-lab-layout="layout-5">Печатайте в поле ввода в окне слева: <code>textChanged</code> срабатывает на каждую клавишу, в отличие от <code>clicked</code>.</div>`;

      stage.innerHTML = '';
      const lbl = document.createElement('div');
      lbl.dataset.labLayout = 'layout-7';
      lbl.textContent = 'Привет, ... напиши уже своё имя!';

      const inp = document.createElement('input');
      inp.className = 'qt-input';
      inp.setAttribute('aria-label', 'Имя для приветствия');
      inp.placeholder = 'Введите имя...';
      inp.addEventListener('input', () => {
        const text = inp.value;
        lbl.textContent = text ? `Привет, ${text}!` : 'Привет, ... напиши уже своё имя!';
        shadow.getElementById('sigLabel').textContent = `textChanged("${text}")`;
        addLog(`[signal: textChanged] arg="${text}" -> update_greeting()`, '#818cf8');
        pulseNodes(false);
      });

      stage.appendChild(lbl);
      stage.appendChild(inp);

      codeOut.textContent =
  `self.name_input.textChanged.connect(self.update_greeting)

def update_greeting(self, text):
    if text:
        self.label.setText(f"Привет, {text}!")
    else:
        self.label.setText("Привет, ... напиши уже своё имя!")`;

      explainCard.className = 'callout-card';
      explainTitle.textContent = 'СИГНАЛ С ДАННЫМИ';
      explainText.innerHTML = 'Сигнал <code>textChanged</code> сам передаёт текущую строку поля ввода первым аргументом <code>text</code> в функцию-слот. Вам не нужно вручную вызывать <code>self.name_input.text()</code>.';
      addLog('[ready] Ожидаем ввод в QLineEdit...', '#a1a1aa');
    }
    else {
      shadow.getElementById('winTitle').textContent = 'Кто отправил сигнал?';
      shadow.getElementById('sigLabel').textContent = 'button_1 / button_2';
      shadow.getElementById('connLabel').textContent = 'оба → self.run';
      shadow.getElementById('slotLabel').textContent = 'self.sender().text()';

      controlsBox.innerHTML = `<div class="panel-label"><span>Отладка sender()</span></div>
        <div data-lab-layout="layout-5">Обе кнопки подключены к одному методу <code>self.run</code>. Нажмите любую, чтобы узнать, кого вернёт <code>self.sender()</code>.</div>`;

      stage.innerHTML = '';
      const row = document.createElement('div');
      row.dataset.labLayout = 'layout-8';
      const out = document.createElement('div');
      out.dataset.labLayout = 'layout-9';
      out.textContent = 'Пока никто не отправлял';

      ['Кнопка 1', 'Кнопка 2'].forEach((name, idx) => {
        const b = document.createElement('button');
        b.className = 'qt-btn';
        b.textContent = name;
        b.onclick = () => {
          const objName = idx === 0 ? 'self.button_1' : 'self.button_2';
          out.textContent = `Нажата: ${name} (отправитель: ${objName})`;
          shadow.getElementById('sigLabel').textContent = `${objName}.clicked`;
          addLog(`[slot: run] self.sender() -> ${objName} | .text() == "${name}"`, '#fbbf24');
          pulseNodes(false);
        };
        row.appendChild(b);
      });

      stage.appendChild(row);
      stage.appendChild(out);

      codeOut.textContent =
  `self.button_1.clicked.connect(self.run)
self.button_2.clicked.connect(self.run)

def run(self):
    btn = self.sender()  # ссылка на нажатый виджет
    self.label.setText(btn.text())`;

      explainCard.className = 'callout-card warn';
      explainTitle.textContent = 'КОГДА ИСПОЛЬЗОВАТЬ SENDER()';
      explainText.innerHTML = 'Если 10 кнопок (например, цифры калькулятора) делают однотипное действие, <code>self.sender()</code> избавляет от 10 копий метода. Если действия разные — лучше сделать отдельные слоты.';
      addLog('[ready] Две кнопки слушают один слот self.run', '#a1a1aa');
    }
  }

  shadow.querySelectorAll('#modeTabs .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      shadow.querySelectorAll('#modeTabs .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      useParensBug = false;
      clickCount = 0;
      render();
    });
  });

  shadow.getElementById('resetBtn').addEventListener('click', () => {
    useParensBug = false;
    clickCount = 0;
    render();
  });

  shadow.getElementById('copyBtn').addEventListener('click', (e) => {
    globalThis.copyCode(e.currentTarget, codeOut);
  });

  render();
}
