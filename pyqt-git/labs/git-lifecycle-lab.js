export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · Git Базовый цикл</span>
      </div>
      <h2 class="lab-title">3 зоны Git, цвета файлов в PyCharm и синхронизация с SourceCraft</h2>
    </div>
    <button class="pill-btn ghost" id="resetBtn">↺ Сброс</button>
  </div>

  <div class="lab-tabs" id="modeTabs">
    <button class="pill-btn active" data-mode="local">1. Цвета PyCharm: Add → Commit → Edit → Rollback</button>
    <button class="pill-btn" data-mode="remote">2. Local vs Remote: Fetch, Pull и Push</button>
  </div>

  <div id="contentRoot"></div>
</div>
`;

export function initialize(shadow) {
  let mode = 'local';

  // Local state
  let fileState = 'untracked'; // untracked | staged | committed | modified
  let commitCount = 0;
  let lastCmd = 'git init  # VCS → Create Git Repository';

  // Remote state
  let localCommits = [
    { id: 'c1', msg: 'First commit', onRemote: true },
    { id: 'c2', msg: 'New day — new print', onRemote: true }
  ];
  let remoteCommits = [
    { id: 'c1', msg: 'First commit' },
    { id: 'c2', msg: 'New day — new print' }
  ];
  let fetchedRemoteIds = new Set(['c1', 'c2']);
  let remoteSyncMsg = 'Локальный master и origin/master совпадают.';

  const root = shadow.getElementById('contentRoot');

  function renderLocal() {
    const statusMap = {
      untracked: { cls: 'c-untracked', label: 'Красный (Untracked)', py: 'Новый файл, Git за ним ещё не следит' },
      staged:    { cls: 'c-staged', label: 'Зелёный (Staged)', py: 'Добавлен через Git → Add (Ctrl+Alt+A), ждёт коммита' },
      committed: { cls: 'c-committed', label: 'Обычный (Committed)', py: 'Последняя версия сохранена в репозитории (.git)' },
      modified:  { cls: 'c-modified', label: 'Синий (Modified)', py: 'Файл изменён после последнего коммита!' }
    };
    const info = statusMap[fileState];

    root.innerHTML = `
      <div data-lab-layout="layout-1">
        <div class="lab-tabs">
          <button class="pill-btn ${fileState==='untracked'?'primary':''}" id="actAdd" ${fileState!=='untracked'&&fileState!=='modified'?'disabled':''}>1. Git → Add (Ctrl+Alt+A)</button>
          <button class="pill-btn primary" id="actCommit" ${fileState!=='staged'?'disabled':''}>2. Git → Commit (Ctrl+K)</button>
          <button class="pill-btn" id="actEdit" ${fileState!=='committed'?'disabled':''}>3. Изменить program.py</button>
          <button class="pill-btn" id="actRollback" ${fileState!=='modified'?'disabled':''}>↩ Rollback (откат)</button>
        </div>

        <div class="zones-grid">
          <div class="zone-box">
            <div class="zone-head">1. Рабочая папка (PyCharm)</div>
            <div class="file-chip ${info.cls}"><span>program.py</span><span>${info.label.split(' ')[0]}</span></div>
            <div class="file-chip c-ignored"><span>.venv/</span><span>.gitignore</span></div>
            <div data-lab-layout="layout-2">${info.py}</div>
          </div>
          <div class="zone-box">
            <div class="zone-head">2. Индекс (Staging Area)</div>
            ${fileState === 'staged'
              ? '<div class="file-chip c-staged"><span>program.py</span><span>готов к Commit</span></div>'
              : '<div data-lab-layout="layout-3">Нет подготовленных изменений. После правки нажмите Git → Add.</div>'}
          </div>
          <div class="zone-box">
            <div class="zone-head">3. Репозиторий (.git / Log)</div>
            ${commitCount === 0
              ? '<div data-lab-layout="layout-3">История пуста — сделайте первый коммит!</div>'
              : `<div class="commit-node"><span>Коммит #${commitCount}</span><div data-lab-layout="layout-4"><span class="badge-tag tag-head">HEAD</span><span class="badge-tag tag-master">master</span></div></div>`}
          </div>
        </div>

        <div class="lab-grid-2">
          <div class="code-box">
            <div class="code-box-head"><span>Эквивалент в терминале</span><span>CLI</span></div>
            <pre tabindex="0">${lastCmd}</pre>
          </div>
          <div class="callout-card">
            <div class="callout-card-title">ПОДСКАЗКА ПО ЦВЕТАМ PYCHARM</div>
            <p><b>Красный</b> — Git не знает о файле. <b>Зелёный</b> — добавлен в индекс (<code>Add</code>). <b>Обычный</b> — сохранён в коммите. <b>Синий</b> — изменён после коммита. <b>Серый</b> — скрыт в <code>.gitignore</code>.</p>
          </div>
        </div>
      </div>`;

    shadow.getElementById('actAdd').onclick = () => {
      fileState = 'staged';
      lastCmd = 'git add program.py  # PyCharm: Ctrl + Alt + A';
      render();
      shadow.getElementById('actCommit').focus();
    };
    shadow.getElementById('actCommit').onclick = () => {
      if (fileState !== 'staged') return;
      commitCount += 1;
      fileState = 'committed';
      lastCmd = `git commit -m "Commit #${commitCount}"  # PyCharm: Ctrl + K`;
      render();
      shadow.getElementById('actEdit').focus();
    };
    shadow.getElementById('actEdit').onclick = () => {
      fileState = 'modified';
      lastCmd = '# Внесли новую строку print(...) в program.py';
      render();
      shadow.getElementById('actAdd').focus();
    };
    shadow.getElementById('actRollback').onclick = () => {
      fileState = 'committed';
      lastCmd = 'git restore program.py  # PyCharm: Local Changes → Rollback';
      render();
      shadow.getElementById('actEdit').focus();
    };
  }

  function renderRemote() {
    const localIds = new Set(localCommits.map(c => c.id));
    const remoteIds = new Set(remoteCommits.map(c => c.id));
    const lastFetchedRemoteId = [...remoteCommits].reverse().find(c => fetchedRemoteIds.has(c.id))?.id;

    const localHtml = [...localCommits].reverse().map((c, idx) => {
      const tags = [];
      if (idx === 0) tags.push('<span class="badge-tag tag-head">HEAD</span><span class="badge-tag tag-master">master</span>');
      if (c.id === lastFetchedRemoteId) tags.push('<span class="badge-tag tag-origin">origin/master</span>');
      return `<div class="commit-node"><span><b>${c.id}</b> · ${c.msg}</span><div data-lab-layout="layout-4">${tags.join('')}</div></div>`;
    }).join('');

    // Show fetched-but-not-merged remote commits in local Log!
    const fetchedUnmerged = remoteCommits.filter(c => fetchedRemoteIds.has(c.id) && !localIds.has(c.id));
    const fetchedHtml = [...fetchedUnmerged].reverse().map((c, idx) => {
      const isTop = c.id === lastFetchedRemoteId;
      return `<div class="commit-node" data-lab-layout="layout-5">
        <span><b>${c.id}</b> · ${c.msg} <i data-lab-layout="layout-6">(скачано Fetch, не влито!)</i></span>
        ${isTop ? '<span class="badge-tag tag-origin">origin/master</span>' : ''}
      </div>`;
    }).join('');

    const remoteHtml = [...remoteCommits].reverse().map((c, idx) => {
      return `<div class="commit-node"><span><b>${c.id}</b> · ${c.msg}</span>${idx === 0 ? '<span class="badge-tag tag-origin">master (server)</span>' : ''}</div>`;
    }).join('');

    root.innerHTML = `
      <div data-lab-layout="layout-1">
        <div class="lab-tabs">
          <button class="pill-btn" id="rLocalCommit">+ Локальный Commit</button>
          <button class="pill-btn" id="rRemoteCommit">+ Коллега правил в SourceCraft</button>
          <button class="pill-btn" id="rFetch">Git → Fetch</button>
          <button class="pill-btn primary" id="rPull">Git → Pull (Fetch + Merge)</button>
          <button class="pill-btn primary" id="rPush">Git → Push (Ctrl+Shift+K)</button>
        </div>

        <div class="lab-grid-2">
          <div class="panel-box">
            <div class="panel-label"><span>Твой компьютер (Local Log)</span><span>ветка master</span></div>
            ${fetchedHtml}${localHtml}
          </div>
          <div class="panel-box">
            <div class="panel-label"><span>Сервер SourceCraft (origin)</span><span>удалённый репозиторий</span></div>
            ${remoteHtml}
          </div>
        </div>

        <div class="status-strip neutral">${remoteSyncMsg}</div>

        <div class="callout-card">
          <div class="callout-card-title">В ЧЁМ РАЗНИЦА МЕЖДУ FETCH И PULL?</div>
          <p><b>Fetch</b> только скачивает историю с сервера (метка <code>origin/master</code> сдвигается вперёд, но ваш код в <code>master</code> не трогается). <b>Pull</b> делает Fetch и сразу вливает изменения в вашу ветку. <b>Push</b> отправляет ваши коммиты на сервер (если на сервере нет новых чужих коммитов).</p>
        </div>
      </div>`;

    shadow.getElementById('rLocalCommit').onclick = () => {
      const nid = 'c' + (localCommits.length + remoteCommits.length + 1);
      localCommits.push({ id: nid, msg: 'Локальная правка' });
      remoteSyncMsg = `Создан локальный коммит ${nid}. На сервере SourceCraft его ещё нет — нажмите Push!`;
      render();
    };
    shadow.getElementById('rRemoteCommit').onclick = () => {
      const nid = 'r' + (remoteCommits.length + 1);
      remoteCommits.push({ id: nid, msg: 'Правка с SourceCraft' });
      remoteSyncMsg = `На SourceCraft появился новый коммит ${nid}. Попробуйте сначала Fetch, а потом Pull!`;
      render();
    };
    shadow.getElementById('rFetch').onclick = () => {
      remoteCommits.forEach(c => fetchedRemoteIds.add(c.id));
      remoteSyncMsg = 'Fetch выполнен: фиолетовая бирка origin/master обновилась в Log, но файлы на диске ещё старые (нужен Pull).';
      render();
    };
    shadow.getElementById('rPull').onclick = () => {
      remoteCommits.forEach(c => {
        fetchedRemoteIds.add(c.id);
        if (!localIds.has(c.id)) localCommits.push({ id: c.id, msg: c.msg });
      });
      remoteSyncMsg = 'Pull выполнен: изменения с сервера скачаны и влиты в вашу ветку master!';
      render();
    };
    shadow.getElementById('rPush').onclick = () => {
      const unpulled = remoteCommits.some(c => !localIds.has(c.id));
      if (unpulled) {
        remoteSyncMsg = '❌ Push отклонён! На сервере есть коммиты, которых нет у вас. Сначала сделайте Git → Pull!';
        render();
        return;
      }
      localCommits.forEach(c => {
        if (!remoteIds.has(c.id)) remoteCommits.push({ id: c.id, msg: c.msg });
        fetchedRemoteIds.add(c.id);
      });
      remoteSyncMsg = '✓ Push выполнен (Ctrl+Shift+K): все локальные коммиты отправлены на SourceCraft!';
      render();
    };
  }

  function render() {
    if (mode === 'local') renderLocal();
    else renderRemote();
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
    fileState = 'untracked'; commitCount = 0; lastCmd = 'git init  # VCS → Create Git Repository';
    localCommits = [{ id: 'c1', msg: 'First commit' }, { id: 'c2', msg: 'New day — new print' }];
    remoteCommits = [{ id: 'c1', msg: 'First commit' }, { id: 'c2', msg: 'New day — new print' }];
    fetchedRemoteIds = new Set(['c1', 'c2']);
    remoteSyncMsg = 'Локальный master и origin/master совпадают.';
    render();
  };

  render();
}
