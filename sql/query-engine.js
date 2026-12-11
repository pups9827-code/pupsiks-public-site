'use strict';

const runSqlPracticeQuery = (() => {
  const inWorker = typeof document === 'undefined';
  const base = new URL('.', inWorker ? self.location.href : document.currentScript.src);
  let engine;

  function loadScript(name) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(name, base).href;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  async function loadEngine() {
    try {
      if (inWorker) {
        importScripts('catalog.js?v=2', 'sql-wasm.js');
      } else {
        await loadScript('sql-wasm.js');
      }
      if (base.protocol === 'file:') {
        await loadScript('sqlite-bytes.js');
        const wasmBinary = window.pupsiksSqliteBytes();
        delete window.pupsiksSqliteBytes;
        return await initSqlJs({ wasmBinary });
      }
      return await initSqlJs({ locateFile: name => new URL(name, base).href });
    } catch {
      throw new Error('Не удалось загрузить SQLite. Обнови страницу и попробуй снова.');
    }
  }

  function createDatabase(SQL, tables, additionalRows = {}) {
    const db = new SQL.Database();
    try {
      db.run('BEGIN;');
      for (const [name, { fields, rows }] of Object.entries(tables)) {
        const definition = fields.map(field => {
          const constraints = { PK: ' PRIMARY KEY', FK: ` REFERENCES ${field.references}` };
          return `${field.name} ${field.type}${constraints[field.key] || ''}`;
        });
        db.run(`CREATE TABLE ${name} (${definition.join(', ')});`);
        const placeholders = fields.map(() => '?').join(', ');
        const insert = db.prepare(`INSERT INTO ${name} VALUES (${placeholders});`);
        try {
          for (const row of rows) insert.run(row);
          for (const row of additionalRows[name] || []) insert.run(row);
        } finally {
          insert.free();
        }
      }
      db.run('COMMIT; PRAGMA query_only = ON;');
      return db;
    } catch (error) {
      db.close();
      throw error;
    }
  }

  function select(db, source) {
    const stripTrivia = text => text.replace(/^(?:[;\s]|--[^\n]*(?:\n|$)|\/\*[\s\S]*?(?:\*\/|$))+/, '');
    if (!/^(select|with)\b/i.test(stripTrivia(source))) {
      throw new Error('Начни запрос с SELECT или WITH.');
    }
    const statements = db.iterateStatements(source);
    const statement = statements.next().value;
    try {
      if (stripTrivia(statements.getRemainingSQL())) throw new Error('Выполни один запрос за раз.');
      const columns = statement.getColumnNames();
      if (!columns.length) throw new Error('Запрос должен возвращать таблицу.');
      const rows = [];
      while (rows.length < 101 && statement.step()) rows.push(statement.get());
      return { columns, rows: rows.slice(0, 100), limited: rows.length > 100 };
    } finally {
      statement.free();
    }
  }

  function matchesAnswer(result, expected, ordered) {
    if (result.limited || expected.limited || result.columns.length !== expected.columns.length) return false;
    const names = result.columns.map(column => column.toLowerCase());
    const columnOrder = expected.columns.map(column => names.indexOf(column.toLowerCase()));
    if (columnOrder.includes(-1) || new Set(columnOrder).size !== names.length) return false;

    function pack(rows, projection) {
      const values = rows.map(row => JSON.stringify(projection(row), (_, value) =>
        typeof value === 'number' && !Number.isFinite(value) ? { number: String(value) } : value));
      return JSON.stringify(ordered ? values : values.sort());
    }
    return pack(result.rows, row => columnOrder.map(index => row[index])) === pack(expected.rows, row => row);
  }

  async function execute(index, source) {
    engine ||= loadEngine();
    const SQL = await engine;
    const { datasets, tasks, checkRows } = sqlCatalog;
    const task = tasks[index];
    const db = createDatabase(SQL, datasets[task.dataset]);
    try {
      const result = select(db, source);
      const expected = select(db, task.answer);
      const sampleMatches = matchesAnswer(result, expected, task.ordered);
      let correct = sampleMatches;
      if (sampleMatches) {
        const check = createDatabase(SQL, datasets[task.dataset], checkRows[task.dataset]);
        try {
          correct = matchesAnswer(select(check, source), select(check, task.answer), task.ordered);
        } catch {
          correct = false;
        } finally {
          check.close();
        }
      }
      return {
        state: correct ? 'correct' : 'review',
        message: correct ? 'Задание решено' : 'Запрос выполнен',
        detail: result.limited
          ? 'Показаны первые 100 строк. Уточни запрос по условию задания.'
          : sampleMatches && !correct ? 'На примере ответ верный. На дополнительных данных результат отличается. Проверь граничные случаи.'
          : `Строк: ${result.rows.length}${correct ? '' : ' · Сверь результат с условием.'}`,
        result,
      };
    } finally {
      db.close();
    }
  }

  if (inWorker) {
    self.addEventListener('message', async ({ data: { index, source } }) => {
      try {
        self.postMessage({ output: await execute(index, source) });
      } catch (error) {
        self.postMessage({ error: error.message });
      }
    });
    // Load SQLite while the learner writes. Report any load error on execution.
    engine = loadEngine();
    engine.catch(() => {});
  }

  return execute;
})();
