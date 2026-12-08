export const markup = `
<div class="lab-shell">
  <div class="lab-header">
    <div>
      <div class="lab-badge-row">
        <span class="lab-dot"></span>
        <span class="lab-kicker">Интерактивная лаборатория · SQL &amp; SQLite</span>
      </div>
      <h2 class="lab-title">ER-связи, JOIN, GROUP BY и HAVING на живой мини-базе</h2>
    </div>
    <span class="lab-pill-tag">films ↔ genres</span>
  </div>

  <div class="er-wrap">
    <div class="er-table">
      <div class="er-head">films (Фильмы)</div>
      <div class="er-row"><span class="er-pk">🔑 id</span><span>INTEGER PK</span></div>
      <div class="er-row"><span>title</span><span>TEXT</span></div>
      <div class="er-row"><span>year</span><span>INTEGER</span></div>
      <div class="er-row"><span class="er-fk">🔗 genre</span><span>INTEGER FK</span></div>
      <div class="er-row"><span>duration</span><span>INTEGER</span></div>
    </div>
    <div data-lab-layout="layout-1">
      films.genre<br>────▶<br>genres.id
    </div>
    <div class="er-table">
      <div class="er-head">genres (Жанры)</div>
      <div class="er-row"><span class="er-pk">🔑 id</span><span>INTEGER PK</span></div>
      <div class="er-row"><span>title</span><span>TEXT</span></div>
    </div>
  </div>

  <div class="lab-tabs" id="queryTabs">
    <button class="pill-btn active" data-q="where">WHERE + BETWEEN</button>
    <button class="pill-btn" data-q="like">LIKE '%звёзд%'</button>
    <button class="pill-btn" data-q="inner">INNER JOIN (строгий)</button>
    <button class="pill-btn" data-q="left">LEFT JOIN (с NULL)</button>
    <button class="pill-btn" data-q="groupby">GROUP BY + HAVING</button>
    <button class="pill-btn" data-q="where_err">❌ Ошибка: WHERE COUNT(*)</button>
  </div>

  <div class="lab-grid-2">
    <div data-lab-layout="layout-2">
      <div class="code-box">
        <div class="code-box-head">
          <span>SQL · Запрос</span>
          <button class="copy-mini" id="copyBtn">Копировать</button>
        </div>
        <pre id="sqlOut"></pre>
      </div>

      <div class="callout-card" id="explainCard">
        <div class="callout-card-title" id="explainTitle">ОБЪЯСНЕНИЕ</div>
        <p id="explainText"></p>
      </div>
    </div>

    <div class="panel-box">
      <div class="panel-label"><span>Результат выполнения (таблица)</span><span id="rowCountLbl">—</span></div>
      <div data-lab-layout="layout-3" id="resWrap"></div>
    </div>
  </div>
</div>
`;

export function initialize(shadow) {
  const GENRES = [
    { id: 1, title: 'фантастика' },
    { id: 2, title: 'драма' },
    { id: 3, title: 'комедия' }
  ];

  const FILMS = [
    { id: 1, title: 'Звёздные войны', year: 1977, genre: 1, duration: 121 },
    { id: 2, title: 'Интерстеллар', year: 2014, genre: 1, duration: 169 },
    { id: 3, title: 'Начало', year: 2010, genre: 1, duration: 148 },
    { id: 4, title: 'Побег из Шоушенка', year: 1994, genre: 2, duration: 142 },
    { id: 5, title: 'Один дома', year: 1990, genre: 3, duration: 103 },
    { id: 6, title: 'Секретный артхаус', year: 2022, genre: 99, duration: 85 }
  ];

  const QUERIES = {
    where: {
      sql:
  `SELECT title, year, duration
  FROM films
  WHERE year > 2005 AND duration BETWEEN 90 AND 170
  ORDER BY duration DESC;`,
      title: 'WHERE + BETWEEN + ORDER BY',
      kind: 'tip',
      desc: 'BETWEEN 90 AND 170 включает оба края (и 90, и 170). Помните: в SQL нельзя писать двойное сравнение 90 <= duration <= 170 как в Python!',
      run: () => ({
        cols: ['title', 'year', 'duration'],
        rows: FILMS.filter(f => f.year > 2005 && f.duration >= 90 && f.duration <= 170)
          .sort((a,b) => b.duration - a.duration)
          .map(f => [f.title, f.year, f.duration])
      })
    },
    like: {
      sql:
  `SELECT id, title, year
  FROM films
  WHERE title LIKE '%Звёзд%';`,
      title: 'ШАБЛОН LIKE: % И _',
      kind: 'tip',
      desc: 'Символ % заменяет любое количество символов (включая 0), а _ — ровно один любой символ.',
      run: () => ({
        cols: ['id', 'title', 'year'],
        rows: FILMS.filter(f => f.title.toLowerCase().includes('звёзд')).map(f => [f.id, f.title, f.year])
      })
    },
    inner: {
      sql:
  `SELECT films.title, genres.title AS genre_name
  FROM films
  INNER JOIN genres ON films.genre = genres.id;`,
      title: 'INNER JOIN — ТОЛЬКО СОВПАДЕНИЯ',
      kind: 'tip',
      desc: 'Фильм «Секретный артхаус» (genre=99, которого нет в таблице genres) в результат НЕ попал: INNER JOIN отбрасывает строки без пары.',
      run: () => ({
        cols: ['films.title', 'genre_name'],
        rows: FILMS.flatMap(f => {
          const g = GENRES.find(x => x.id === f.genre);
          return g ? [[f.title, g.title]] : [];
        })
      })
    },
    left: {
      sql:
  `SELECT films.title, genres.title AS genre_name
  FROM films
  LEFT JOIN genres ON films.genre = genres.id;`,
      title: 'LEFT JOIN — БЕРЁТ ВСЕ СТРОКИ ЛЕВОЙ ТАБЛИЦЫ',
      kind: 'warn',
      desc: 'Все фильмы из левой таблицы films сохранились! Для «Секретного артхауса» (genre=99) пара не нашлась, поэтому в genre_name подставился NULL.',
      run: () => ({
        cols: ['films.title', 'genre_name'],
        rows: FILMS.map(f => {
          const g = GENRES.find(x => x.id === f.genre);
          return [f.title, g ? g.title : null];
        })
      })
    },
    groupby: {
      sql:
  `SELECT genres.title AS genre_name,
         COUNT(*) AS cnt,
         ROUND(AVG(films.duration), 1) AS avg_dur
  FROM films
  INNER JOIN genres ON films.genre = genres.id
  GROUP BY genres.title
  HAVING cnt >= 2;`,
      title: 'GROUP BY + HAVING',
      kind: 'tip',
      desc: 'Сначала JOIN соединил фильмы с жанрами, затем GROUP BY сгруппировал по жанрам, посчитал COUNT(*) и AVG(), и только потом HAVING отбросил жанры, где меньше 2 фильмов.',
      run: () => {
        const map = {};
        FILMS.forEach(f => {
          const g = GENRES.find(x => x.id === f.genre);
          if (!g) return;
          map[g.title] = map[g.title] || [];
          map[g.title].push(f.duration);
        });
        const rows = Object.entries(map)
          .filter(([, durs]) => durs.length >= 2)
          .map(([name, durs]) => [name, durs.length, (durs.reduce((a,b)=>a+b,0)/durs.length).toFixed(1)]);
        return { cols: ['genre_name', 'cnt', 'avg_dur'], rows };
      }
    },
    where_err: {
      sql:
  `-- ❌ ОШИБКА:
  SELECT genre, COUNT(*) AS cnt
  FROM films
  WHERE COUNT(*) >= 2
  GROUP BY genre;`,
      title: 'ПОЧЕМУ WHERE COUNT(*) ЗАПРЕЩЁН',
      kind: 'err',
      desc: 'Порядок выполнения SQL: FROM → WHERE → GROUP BY → агрегаты → HAVING → SELECT → ORDER BY. На этапе WHERE группы ещё не созданы и COUNT(*) не вычислен! Используйте HAVING.',
      run: () => ({ error: 'OperationalError: misuse of aggregate: COUNT()' })
    }
  };

  let currentQ = 'where';
  const sqlOut = shadow.getElementById('sqlOut');
  const resWrap = shadow.getElementById('resWrap');
  const rowCountLbl = shadow.getElementById('rowCountLbl');
  const explainCard = shadow.getElementById('explainCard');
  const explainTitle = shadow.getElementById('explainTitle');
  const explainText = shadow.getElementById('explainText');

  function render() {
    const q = QUERIES[currentQ];
    sqlOut.textContent = q.sql;
    explainCard.className = 'callout-card' + (q.kind === 'warn' ? ' warn' : q.kind === 'err' ? ' err' : '');
    explainTitle.textContent = q.title;
    explainText.textContent = q.desc;

    const res = q.run();
    if (res.error) {
      rowCountLbl.textContent = 'ошибка SQL';
      resWrap.innerHTML = `<div class="status-strip err">${res.error}</div>`;
      return;
    }
    rowCountLbl.textContent = `строк: ${res.rows.length}`;
    let html = '<table class="sql-res-tbl"><thead><tr>' + res.cols.map(c => `<th>${c}</th>`).join('') + '</tr></thead><tbody>';
    res.rows.forEach(r => {
      html += '<tr>' + r.map(v => v === null ? '<td class="null-cell">NULL</td>' : `<td>${v}</td>`).join('') + '</tr>';
    });
    html += '</tbody></table>';
    resWrap.innerHTML = html;
  }

  shadow.querySelectorAll('#queryTabs .pill-btn').forEach(b => {
    b.addEventListener('click', () => {
      shadow.querySelectorAll('#queryTabs .pill-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      currentQ = b.dataset.q;
      render();
    });
  });

  shadow.getElementById('copyBtn').onclick = (e) => {
    navigator.clipboard?.writeText(sqlOut.textContent);
    e.target.textContent = 'Скопировано!';
    setTimeout(() => e.target.textContent = 'Копировать', 1200);
  };

  render();
}
