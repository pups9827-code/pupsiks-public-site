import './copy.js';

export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Конструктор решения · PyQt6</span>
      </div>
      <h2 class="lab-title">Собираем PyQt6-приложение по частям</h2>
    </div>
    <div class="lab-tabs" id="taskTabs">
      <button class="pill-btn active" data-task="window">1. Первое окно (QWidget)</button>
      <button class="pill-btn" data-task="button">2. Кнопка + сигнал clicked</button>
    </div>
  </div>

  <div class="lab-tabs">
    <button class="pill-btn" id="nextStepBtn">+ Следующий шаг</button>
    <button class="pill-btn primary" id="checkBtn">✓ Проверить сборку</button>
    <button class="pill-btn" id="solveAllBtn">Собрать всё</button>
    <button class="pill-btn" id="copyBtn">Копировать код</button>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="code-box"><pre id="assembledCode" tabindex="0" hidden></pre></div>
  <div class="lab-grid-3">
    <div class="panel-box">
      <div class="panel-label"><span>1. Части решения</span><span>клик добавляет</span></div>
      <div class="pool-list" id="poolList"></div>
    </div>

    <div class="panel-box">
      <div class="panel-label"><span>2. Сборка файла main.py</span><span>порядок важен</span></div>
      <div class="assembly-area" id="assemblyArea"></div>
    </div>

    <div data-lab-layout="layout-1">
      <div class="mock-window">
        <div class="mock-titlebar">
          <span id="winTitlePreview">Окно не создано</span>
          <div class="traffic-lights"><span class="tl-red"></span><span class="tl-yellow"></span><span class="tl-green"></span></div>
        </div>
        <div class="preview-stage" id="previewStage"></div>
      </div>

      <div class="status-strip neutral" id="progressStrip" role="status">Собрано блоков: 0 из 5.</div>

      <div class="callout-card" id="feedbackCard">
        <div class="callout-card-title" id="feedbackTitle">ПОДСКАЗКА</div>
        <p id="feedbackText">Кликайте на блоки слева в правильном порядке сверху вниз, чтобы собрать рабочее PyQt6-приложение.</p>
      </div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  const TASKS = {
    window: {
      winTitle: 'Первая программа',
      blocks: [
        {
          id: 'imp',
          title: 'Импорт QApplication и QWidget',
          code: 'import sys\nfrom PyQt6.QtWidgets import QApplication, QWidget',
          hint: 'Сначала импортируем классы из PyQt6.QtWidgets и sys.'
        },
        {
          id: 'init',
          title: 'Класс Example и super().__init__()',
          code: 'class Example(QWidget):\n    def __init__(self):\n        super().__init__()\n        self.initUI()',
          hint: 'Нельзя забывать super().__init__() — иначе QWidget не инициализируется!'
        },
        {
          id: 'ui',
          title: 'Настройка геометрии и заголовка в initUI()',
          code: '    def initUI(self):\n        self.setGeometry(300, 300, 300, 300)\n        self.setWindowTitle(\'Первая программа\')',
          hint: 'Выносим геометрию и заголовок в метод initUI(self).'
        },
        {
          id: 'app',
          title: 'Создание QApplication и показ окна',
          code: 'if __name__ == \'__main__\':\n    app = QApplication(sys.argv)\n    ex = Example()\n    ex.show()',
          hint: 'Сначала создаётся QApplication(sys.argv), затем экземпляр окна и вызывается .show().'
        },
        {
          id: 'exec',
          title: 'Запуск цикла событий app.exec()',
          code: '    sys.exit(app.exec())',
          hint: 'app.exec() запускает главный цикл обработки событий, пока окно не закроют.'
        }
      ]
    },
    button: {
      winTitle: 'Третья программа',
      blocks: [
        {
          id: 'b_imp',
          title: 'Импорт с QPushButton',
          code: 'import sys\nfrom PyQt6.QtWidgets import QApplication, QWidget, QPushButton',
          hint: 'Добавляем QPushButton к импортам.'
        },
        {
          id: 'b_cls',
          title: 'Инициализация класса окна',
          code: 'class Example(QWidget):\n    def __init__(self):\n        super().__init__()\n        self.initUI()',
          hint: 'Наследуемся от QWidget и вызываем super().__init__() + self.initUI().'
        },
        {
          id: 'b_btn',
          title: 'Создание кнопки self.btn и connect',
          code: '    def initUI(self):\n        self.setGeometry(300, 300, 300, 300)\n        self.setWindowTitle(\'Третья программа\')\n        self.btn = QPushButton(\'Кнопка\', self)\n        self.btn.resize(100, 100)\n        self.btn.move(100, 100)\n        self.btn.clicked.connect(self.hello)',
          hint: 'Передаём self в QPushButton, сохраняем в self.btn и подключаем слот БЕЗ скобок: .connect(self.hello).'
        },
        {
          id: 'b_slot',
          title: 'Метод-слот hello(self)',
          code: '    def hello(self):\n        self.btn.setText(\'Привет\')',
          hint: 'Слот hello меняет надпись на self.btn при клике.'
        },
        {
          id: 'b_run',
          title: 'Точка входа QApplication + exec()',
          code: 'if __name__ == \'__main__\':\n    app = QApplication(sys.argv)\n    ex = Example()\n    ex.show()\n    sys.exit(app.exec())',
          hint: 'Создаём приложение, показываем окно и запускаем event loop.'
        }
      ]
    }
  };

  let currentTaskKey = 'window';
  let pool = [];
  let placed = [];
  let checked = false;
  let btnClickedOnce = false;

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function initTask(key) {
    currentTaskKey = key;
    const blocks = TASKS[key].blocks;
    // Ensure initial pool is not trivially sorted
    do {
      pool = shuffle(blocks);
    } while (pool.every((b, idx) => b.id === blocks[idx].id));
    placed = [];
    checked = false;
    btnClickedOnce = false;
    render();
  }

  function render() {
    const task = TASKS[currentTaskKey];
    const poolList = shadow.getElementById('poolList');
    const assemblyArea = shadow.getElementById('assemblyArea');
    const previewStage = shadow.getElementById('previewStage');
    const winTitlePreview = shadow.getElementById('winTitlePreview');
    const progressStrip = shadow.getElementById('progressStrip');
    const feedbackCard = shadow.getElementById('feedbackCard');
    const feedbackTitle = shadow.getElementById('feedbackTitle');
    const feedbackText = shadow.getElementById('feedbackText');

    const assembled = shadow.getElementById('assembledCode');
    assembled.hidden = true;
    assembled.textContent = placed.map(block => block.code).join('\n\n');
    shadow.getElementById('copyBtn').disabled = !placed.length;

    // Pool
    poolList.innerHTML = '';
    if (pool.length === 0) {
      poolList.innerHTML = '<div class="assembly-placeholder">Все блоки перенесены в сборку! Нажмите «✓ Проверить сборку».</div>';
    } else {
      pool.forEach((b, index) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.setAttribute('aria-label', 'Добавить блок ' + b.title);
        card.className = 'block-card';
        card.innerHTML = `<span class="block-card-head"><span>${b.title}</span><span>+</span></span><code>${escapeHtml(b.code)}</code>`;
        card.addEventListener('click', () => {
          pool = pool.filter(x => x.id !== b.id);
          placed.push(b);
          checked = false;
          render();
          const next = poolList.querySelectorAll('.block-card')[Math.min(index, pool.length - 1)];
          (next || shadow.getElementById('checkBtn')).focus();
        });
        poolList.appendChild(card);
      });
    }

    // Assembly
    assemblyArea.innerHTML = '';
    if (placed.length === 0) {
      assemblyArea.innerHTML = '<div class="assembly-placeholder">Нажмите на блок слева или кнопку «+ Следующий шаг», чтобы начать сборку.</div>';
    } else {
      placed.forEach((b, idx) => {
        const isRightPos = task.blocks[idx] && task.blocks[idx].id === b.id;
        const item = document.createElement('div');
        item.className = 'placed-item' + (checked ? (isRightPos ? ' good' : ' bad') : '');
        item.innerHTML = `
          <div class="placed-head">
            <span class="placed-title">${idx + 1}. ${b.title}</span>
            <div class="placed-controls">
              <button class="mini-ctrl" data-act="up" title="Вверх" aria-label="Вверх · ${b.title}">↑</button>
              <button class="mini-ctrl" data-act="down" title="Вниз" aria-label="Вниз · ${b.title}">↓</button>
              <button class="mini-ctrl" data-act="del" title="Убрать" aria-label="Убрать · ${b.title}">×</button>
            </div>
          </div>
          <pre>${escapeHtml(b.code)}</pre>`;
        item.querySelector('[data-act="up"]').addEventListener('click', () => {
          if (idx > 0) {
            [placed[idx - 1], placed[idx]] = [placed[idx], placed[idx - 1]];
            checked = false;
            render();
            assemblyArea.querySelectorAll('[data-act="up"]')[idx - 1].focus();
          }
        });
        item.querySelector('[data-act="down"]').addEventListener('click', () => {
          if (idx < placed.length - 1) {
            [placed[idx + 1], placed[idx]] = [placed[idx], placed[idx + 1]];
            checked = false;
            render();
            assemblyArea.querySelectorAll('[data-act="down"]')[idx + 1].focus();
          }
        });
        item.querySelector('[data-act="del"]').addEventListener('click', () => {
          placed.splice(idx, 1);
          pool.push(b);
          checked = false;
          render();
          poolList.lastElementChild.focus();
        });
        assemblyArea.appendChild(item);
      });
    }

    // Live Preview based on placed blocks
    const placedIds = new Set(placed.map(b => b.id));
    const allCorrect = placed.length === task.blocks.length &&
      placed.every((b, i) => b.id === task.blocks[i].id);

    if (currentTaskKey === 'window') {
      const hasTitle = placedIds.has('ui');
      const hasApp = placedIds.has('app') && placedIds.has('exec');
      winTitlePreview.textContent = hasTitle ? 'Первая программа (300×300)' : 'Окно PyQt6';
      if (placed.length === 0) {
        previewStage.innerHTML = '<span data-lab-layout="layout-2">Добавьте блоки слева,<br>чтобы увидеть окно</span>';
      } else if (allCorrect) {
        previewStage.innerHTML = '<div data-lab-layout="layout-3">✓ Окно QWidget запущено<br><span data-lab-layout="layout-4">Event loop app.exec() активен</span></div>';
      } else {
        previewStage.innerHTML = `<div data-lab-layout="layout-5">${hasApp ? 'Каркас почти готов — проверьте порядок блоков' : 'Добавьте создание QApplication и app.exec() для показа окна'}</div>`;
      }
    } else {
      const hasBtn = placedIds.has('b_btn');
      winTitlePreview.textContent = hasBtn ? 'Третья программа (300×300)' : 'Окно PyQt6';
      if (allCorrect) {
        previewStage.innerHTML = '';
        const simBtn = document.createElement('button');
        simBtn.className = 'qt-sim-btn';
        simBtn.textContent = btnClickedOnce ? 'Привет' : 'Кнопка';
        simBtn.addEventListener('click', () => {
          btnClickedOnce = true;
          render();
        });
        const cap = document.createElement('div');
        cap.dataset.labLayout = 'layout-8';
        cap.textContent = btnClickedOnce ? 'Слот hello() сработал!' : 'Нажмите на кнопку — проверим слот!';
        previewStage.appendChild(simBtn);
        previewStage.appendChild(cap);
      } else if (hasBtn) {
        previewStage.innerHTML = '<button class="qt-sim-btn" disabled data-lab-layout="layout-6">Кнопка</button><div data-lab-layout="layout-7">Соберите остальные блоки, чтобы кнопка ожила</div>';
      } else {
        previewStage.innerHTML = '<span data-lab-layout="layout-2">Добавьте блоки слева,<br>чтобы увидеть кнопку</span>';
      }
    }

    progressStrip.textContent = `Собрано блоков: ${placed.length} из ${task.blocks.length}.`;
    progressStrip.className = 'status-strip ' + (allCorrect && checked ? '' : 'neutral');

    if (!checked) {
      feedbackCard.className = 'callout-card';
      feedbackTitle.textContent = 'ИНСТРУКЦИЯ';
      feedbackText.textContent = 'Переносите блоки в правильном порядке сверху вниз, затем нажмите «✓ Проверить сборку».';
    } else if (allCorrect) {
      feedbackCard.className = 'callout-card';
      feedbackTitle.textContent = 'ИДЕАЛЬНАЯ СБОРКА!';
      feedbackText.textContent = 'Порядок верный: импорты → класс с super().__init__() → настройка интерфейса → QApplication → show() → app.exec().';
    } else {
      feedbackCard.className = 'callout-card err';
      feedbackTitle.textContent = placed.length === 0 ? 'СБОРКА ПУСТА' : 'ОШИБКА ПОРЯДКА';
      const firstBad = placed.findIndex((b, i) => !task.blocks[i] || b.id !== task.blocks[i].id);
      const expected = task.blocks[firstBad];
      feedbackText.textContent = placed.length === 0
        ? 'Сначала добавьте блоки слева или нажмите «+ Следующий шаг».'
        : expected
          ? `На позиции ${firstBad + 1} ожидается: «${expected.title}». Подсказка: ${expected.hint}`
          : 'Добавьте оставшиеся блоки из левой колонки.';
    }
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  shadow.querySelectorAll('#taskTabs .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      shadow.querySelectorAll('#taskTabs .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      initTask(btn.dataset.task);
    });
  });

  shadow.getElementById('nextStepBtn').addEventListener('click', () => {
    const blocks = TASKS[currentTaskKey].blocks;
    // Find first missing or misplaced position
    for (let i = 0; i < blocks.length; i++) {
      const needed = blocks[i];
      if (!placed[i] || placed[i].id !== needed.id) {
        // Remove needed from pool or placed elsewhere, put at index i
        pool = pool.filter(b => b.id !== needed.id);
        placed = placed.filter(b => b.id !== needed.id);
        placed.splice(i, 0, needed);
        checked = false;
        render();
        return;
      }
    }
  });

  shadow.getElementById('solveAllBtn').addEventListener('click', () => {
    placed = [...TASKS[currentTaskKey].blocks];
    pool = [];
    checked = true;
    render();
  });

  shadow.getElementById('checkBtn').addEventListener('click', () => {
    checked = true;
    render();
  });

  shadow.getElementById('resetBtn').addEventListener('click', () => {
    initTask(currentTaskKey);
  });

  shadow.getElementById('copyBtn').addEventListener('click', (e) => {
    globalThis.copyCode(e.currentTarget, shadow.getElementById('assembledCode'));
  });

  initTask('window');
}
