'use strict';

self.runSqlPracticeQuery = (() => {
  const inWorker = typeof document === 'undefined';
  const base = new URL('.', inWorker ? self.location.href : document.currentScript.src);

  async function loadEngine({ signal, loadScript } = {}) {
    try {
      if (inWorker) {
        importScripts('catalog.js?v=3', 'sql-wasm.js');
      } else {
        await loadScript('sql-wasm.js');
      }
      if (base.protocol === 'file:') {
        await loadScript('sqlite-bytes.js');
        const wasmBinary = window.pupsiksSqliteBytes();
        delete window.pupsiksSqliteBytes;
        return await initSqlJs({ wasmBinary });
      }
      // sql.js caches its initialization promise, including a rejected one.
      // Complete the network step before initializing the module.
      const response = await fetch(new URL('sql-wasm.wasm', base), { signal });
      if (!response.ok) throw new Error('SQLite unavailable');
      const wasmBinary = new Uint8Array(await response.arrayBuffer());
      return await initSqlJs({ wasmBinary });
    } catch {
      throw new Error('Не удалось загрузить SQLite. Проверь соединение и нажми «Выполнить» ещё раз.');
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

  function execute(SQL, index, source) {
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
    // Drop a failed warm-up even if it happens before the first query.
    const ready = loadEngine().catch(error => {
      self.postMessage({ loadError: error.message });
      return null;
    });
    self.addEventListener('message', async ({ data: { id, index, source } }) => {
      const SQL = await ready;
      if (!SQL) return;
      self.postMessage({ id, started: true });
      try {
        self.postMessage({ id, output: execute(SQL, index, source) });
      } catch (error) {
        self.postMessage({ id, error: error.message });
      }
    });
  }

  // Cache only successful initialization in the offline / no-Worker path.
  let engine;
  return async (index, source, options) => {
    const SQL = engine || await loadEngine(options);
    if (options.signal.aborted) return;
    engine = SQL;
    return execute(SQL, index, source);
  };
})();
