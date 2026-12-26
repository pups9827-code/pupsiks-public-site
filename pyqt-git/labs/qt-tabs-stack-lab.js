import './copy.js';

export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · Организация UI и Таблицы</span>
      </div>
      <h2 class="lab-title">QTabWidget vs QStackedWidget и фильтрация QTableView</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="modeTabs">
    <button class="pill-btn active" data-mode="tabs">1. QTabWidget (вкладки)</button>
    <button class="pill-btn" data-mode="stack">2. QStackedWidget (стопка страниц)</button>
    <button class="pill-btn" data-mode="proxy">3. QTableView + QSortFilterProxyModel</button>
  </div>

  <div class="lab-grid-2">
    <div class="mock-window">
      <div class="mock-titlebar">
        <span id="winTitle">Вкладкомания 2.0</span>
        <div class="traffic-lights"><span class="tl-red"></span><span class="tl-yellow"></span><span class="tl-green"></span></div>
      </div>
      <div id="winBody" data-lab-layout="layout-1"></div>
    </div>

    <div data-lab-layout="layout-2">
      <div class="code-box">
        <div class="code-box-head">
          <span>Python · Активный фрагмент</span>
          <button class="copy-mini" id="copyBtn">Копировать</button>
        </div>
        <pre tabindex="0" id="codeOut"></pre>
      </div>

      <div class="callout-card" id="explainCard">
        <div class="callout-card-title" id="explainTitle">QTABWIDGET</div>
        <p id="explainText"></p>
      </div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  let mode = 'tabs';
  let tabIdx = 0;
  let stackIdx = 0;
  let filterStr = '';
  let sortAsc = true;

  const SAMPLE_ROWS = [
    ['1', 'Матрица', '1999', 'true'],
    ['2', 'Интерстеллар', '2014', 'true'],
    ['3', 'Начало', '2010', 'true'],
    ['4', 'Зелёный слоник', '1999', 'false']
  ];

  const winBody = shadow.getElementById('winBody');
  const winTitle = shadow.getElementById('winTitle');
  const codeOut = shadow.getElementById('codeOut');
  const explainTitle = shadow.getElementById('explainTitle');
  const explainText = shadow.getElementById('explainText');

  function render() {
    winBody.innerHTML = '';
    if (mode === 'tabs') {
      winTitle.textContent = 'QTabWidget — Вкладкомания 2.0';
      const bar = document.createElement('div');
      bar.className = 'qt-tab-bar';
      const names = ['📊 Данные', '📈 Графики', '⚙️ Настройки'];
      names.forEach((n, i) => {
        const t = document.createElement('button');
        t.type = 'button';
        t.setAttribute('aria-pressed', String(tabIdx === i));
        t.className = 'qt-tab' + (tabIdx === i ? ' active' : '');
        t.textContent = n;
        t.onclick = () => { tabIdx = i; render(); winBody.querySelector('.qt-tab.active').focus(); };
        bar.appendChild(t);
      });
      const content = document.createElement('div');
      content.dataset.labLayout = 'layout-10';
      const bodies = [
        '<div data-lab-layout="layout-3">currentIndex() == 0</div><div>Здесь живёт QTableView с вашими данными.</div>',
        '<div data-lab-layout="layout-4">currentIndex() == 1</div><div>Здесь можно отобразить график или аналитику.</div>',
        '<div data-lab-layout="layout-5">currentIndex() == 2</div><div>Здесь настройки приложения (другие вкладки не мешают!).</div>'
      ];
      content.innerHTML = bodies[tabIdx];
      winBody.appendChild(bar);
      winBody.appendChild(content);

      codeOut.textContent =
  `self.tabs = QTabWidget()
self.tabs.addTab(self.tab_table, "📊 Данные")
self.tabs.addTab(self.tab_chart, "📈 Графики")
self.tabs.addTab(self.tab_settings, "⚙️ Настройки")
# Пользователь сам кликает по ярлыкам сверху
# Текущая вкладка: index = ${tabIdx}`;

      explainTitle.textContent = 'QTABWIDGET — ПАПКИ С ЯРЛЫЧКАМИ';
      explainText.textContent = 'Пользователь сам видит все вкладки сверху и свободно переключается между ними. Идеально для разделения таблицы, графиков и настроек в одном окне.';
    } else if (mode === 'stack') {
      winTitle.textContent = 'QStackedWidget — Мастер шагов';
      const wrap = document.createElement('div');
      wrap.dataset.labLayout = 'layout-11';

      const topInfo = document.createElement('div');
      topInfo.dataset.labLayout = 'layout-12';
      topInfo.innerHTML = `<span data-lab-layout="layout-6">Слой ${stackIdx + 1} из 3 (index=${stackIdx})</span>
        <div class="stack-dots">${[0,1,2].map(i=>`<span class="stack-dot ${i===stackIdx?'active':''}"></span>`).join('')}</div>`;

      const mid = document.createElement('div');
      mid.dataset.labLayout = 'layout-13';
      const pages = [
        '<b>Шаг 1. Приветствие</b><br><span data-lab-layout="layout-7">Пользователь НЕ видит вкладок — переключением управляет ваш код.</span>',
        '<b>Шаг 2. Выбор файла</b><br><span data-lab-layout="layout-7">Вызвано self.stack.setCurrentIndex(1). Остальные страницы скрыты под стопкой.</span>',
        '<b>Шаг 3. Готово!</b><br><span data-lab-layout="layout-8">Отлично подходит для пошаговых установщиков, квизов и экранов меню/игры.</span>'
      ];
      mid.innerHTML = pages[stackIdx];

      const btns = document.createElement('div');
      btns.dataset.labLayout = 'layout-14';
      const prev = document.createElement('button');
      prev.className = 'pill-btn';
      prev.textContent = '← Назад';
      prev.disabled = stackIdx === 0;
      prev.onclick = () => { if (stackIdx > 0) { stackIdx--; render(); } };

      const next = document.createElement('button');
      next.className = 'pill-btn primary';
      next.textContent = stackIdx === 2 ? 'В начало ↺' : 'Далее →';
      next.onclick = () => { stackIdx = (stackIdx + 1) % 3; render(); };

      btns.appendChild(prev);
      btns.appendChild(next);
      wrap.appendChild(topInfo);
      wrap.appendChild(mid);
      wrap.appendChild(btns);
      winBody.appendChild(wrap);

      codeOut.textContent =
  `self.stack = QStackedWidget()
self.stack.addWidget(self.page1)
self.stack.addWidget(self.page2)
self.stack.addWidget(self.page3)

# Переключение только программно по кнопке:
self.stack.setCurrentIndex(${stackIdx})`;

      explainTitle.textContent = 'QSTACKEDWIDGET — СТОПКА ЛИСТОВ';
      explainText.textContent = 'В отличие от QTabWidget, здесь нет панели вкладок сверху. Видна только одна страница, пока программа сама не вызовет setCurrentIndex(i).';
    } else {
      winTitle.textContent = 'QTableView + QSortFilterProxyModel';
      const wrap = document.createElement('div');
      wrap.dataset.labLayout = 'layout-15';

      const bar = document.createElement('div');
      bar.dataset.labLayout = 'layout-16';
      const inp = document.createElement('input');
      inp.value = filterStr;
      inp.setAttribute('aria-label', 'Фильтр фильмов');
      inp.placeholder = 'Фильтр (например, 1999 или Матр)...';
      inp.dataset.labLayout = 'layout-17';
      inp.oninput = () => { filterStr = inp.value; renderTableOnly(tblWrap); updateProxyCode(); };

      const sortBtn = document.createElement('button');
      sortBtn.className = 'pill-btn';
      sortBtn.textContent = sortAsc ? 'Год ↑' : 'Год ↓';
      sortBtn.onclick = () => { sortAsc = !sortAsc; sortBtn.textContent = sortAsc ? 'Год ↑' : 'Год ↓'; renderTableOnly(tblWrap); updateProxyCode(); };

      bar.appendChild(inp);
      bar.appendChild(sortBtn);

      const tblWrap = document.createElement('div');
      tblWrap.tabIndex = 0;
      tblWrap.className = 'table-scroll';
      wrap.appendChild(bar);
      wrap.appendChild(tblWrap);
      winBody.appendChild(wrap);
      renderTableOnly(tblWrap);
      updateProxyCode();

      explainTitle.textContent = 'MODEL / VIEW + PROXY';
      explainText.textContent = 'Данные в исходной модели не копируются и не удаляются при поиске! QSortFilterProxyModel работает как прозрачный фильтр между моделью и таблицей.';
    }
  }

  function renderTableOnly(container) {
    const q = filterStr.trim().toLowerCase();
    let rows = SAMPLE_ROWS.filter(r => !q || r.some(c => c.toLowerCase().includes(q)));
    rows = [...rows].sort((a, b) => sortAsc ? Number(a[2]) - Number(b[2]) : Number(b[2]) - Number(a[2]));

    let html = '<table class="mini-tbl"><thead><tr><th>id</th><th>title</th><th>year</th><th>watched</th></tr></thead><tbody>';
    rows.forEach(r => {
      const watched = r[3] === 'true' ? 'watched' : 'unwatched';
      html += `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="${watched}">${r[3]}</td></tr>`;
    });
    if (!rows.length) html += '<tr><td colspan="4" data-lab-layout="layout-9">Ничего не найдено</td></tr>';
    html += '</tbody></table>';
    container.innerHTML = html;
  }

  function updateProxyCode() {
    codeOut.textContent =
  `self.proxy = QSortFilterProxyModel(self)
self.proxy.setSourceModel(self.model)
self.proxy.setFilterCaseSensitivity(Qt.CaseSensitivity.CaseInsensitive)
self.proxy.setFilterKeyColumn(-1)  # по всем колонкам
self.proxy.setFilterFixedString(${JSON.stringify(filterStr)})
self.table.setModel(self.proxy)
self.table.setSortingEnabled(True)`;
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
    tabIdx = 0; stackIdx = 0; filterStr = ''; sortAsc = true;
    render();
  };

  shadow.getElementById('copyBtn').onclick = (e) => {
    globalThis.copyCode(e.currentTarget, codeOut);
  };

  render();
}
