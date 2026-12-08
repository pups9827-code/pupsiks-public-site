---
id: qt-07
module: PyQt6
order: 7
title: "SQL и PyQt6 (Часть 2: Агрегаты, GROUP BY, INSERT, UPDATE, DELETE)"
subtitle: "Агрегирование, HAVING, изменение данных, транзакции commit/rollback и CRUD-интерфейсы в PyQt6"
slug: "pyqt6-sql-crud"
anchors:
  - id: "sec-aggregates"
    label: "Агрегатные функции: COUNT, SUM, AVG, MIN, MAX"
  - id: "sec-groupby-having"
    label: "GROUP BY, HAVING и порядок выполнения SQL"
  - id: "sec-crud-sql"
    label: "INSERT, UPDATE, DELETE и CREATE TABLE"
  - id: "sec-transactions"
    label: "Транзакции: зачем нужен commit() и rollback()"
  - id: "sec-pyqt-edit-delete"
    label: "Редактирование и удаление записей из PyQt6"
widgets:
  - "qt-sql-playground"
---

# SQL и PyQt6 (Часть 2: Агрегаты, `GROUP BY`, `INSERT`, `UPDATE`, `DELETE`)

---

## Агрегатные функции: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX` {#sec-aggregates}

Агрегатные функции «сжимают» множество строк в одно итоговое значение прямо на стороне базы данных:

| Функция | Что вычисляет | Аналог в Python | Важный нюанс |
| :--- | :--- | :--- | :--- |
| **`COUNT(*)` / `COUNT(col)`** | Количество строк | `len(items)` | `COUNT(*)` считает все строки, а `COUNT(col)` пропускает `NULL`; `COUNT(DISTINCT col)` — только уникальные |
| **`SUM(col)`** | Сумма числового столбца | `sum(items)` | Работает с числами |
| **`AVG(col)`** | Среднее арифметическое | `sum / len` | **Игнорирует `NULL`!** Среднее от `(100, 200, NULL, 300)` будет `200`, а не `150` |
| **`MIN(col)` / `MAX(col)`** | Минимум и максимум | `min` / `max` | Работают и с числами, и со строками (по алфавиту) |

```sql
SELECT COUNT(*) AS total_films,
       MIN(year) AS earliest_year,
       MAX(year) AS latest_year,
       ROUND(AVG(duration), 1) AS avg_duration,
       SUM(duration) AS total_minutes
FROM films;
```

---

## `GROUP BY`, `HAVING` и порядок выполнения SQL {#sec-groupby-having}

`GROUP BY` разбивает строки на группы и применяет агрегаты к каждой группе отдельно (например, число фильмов по каждому году или среднюю длительность по жанрам).

```mermaid
flowchart LR
    F["1. FROM (таблицы и JOIN)"] --> W["2. WHERE (фильтр ДО группировки)"]
    W --> G["3. GROUP BY (разбиение на группы)"]
    G --> A["4. COUNT / SUM / AVG (расчёт агрегатов)"]
    A --> H["5. HAVING (фильтр ПОСЛЕ группировки)"]
    H --> S["6. SELECT (вывод колонок)"]
    S --> O["7. ORDER BY + LIMIT"]
```

Именно из-за этого порядка в `WHERE` **нельзя** писать `WHERE COUNT(*) > 100` — на шаге 2 группы ещё не посчитаны! Фильтрацию по результатам агрегатов всегда пишут в **`HAVING`**:

```sql
SELECT year, COUNT(*) AS cnt
FROM films
GROUP BY year
HAVING cnt > 100
ORDER BY cnt DESC;
```

:::callout{type="warning" title="Правило SELECT при использовании GROUP BY"}
В списке `SELECT` вместе с `GROUP BY` можно указывать **только**:
1. Поля, перечисленные в `GROUP BY`;
2. Агрегатные функции (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`).
:::

:::widget{id="qt-sql-playground" height="580" title="Интерактивная лаборатория SQL: проверьте GROUP BY, HAVING и ошибку WHERE COUNT(*)"}
Нажмите вкладки «GROUP BY + HAVING» и «Ошибка: WHERE COUNT(*)», чтобы увидеть результат прямо на мини-базе.
:::

---

## `INSERT`, `UPDATE`, `DELETE` и `CREATE TABLE` {#sec-crud-sql}

### Добавление записей (`INSERT`)

```sql
-- Явное указание полей (лучше всегда перечислять их!)
INSERT INTO genres(title) VALUES('Лекции');

-- Пакетная вставка нескольких строк одним запросом
INSERT INTO genres(title) VALUES ('Мюзикл'), ('Нуар'), ('Вестерн');

-- Обработка конфликта первичного ключа id:
INSERT OR REPLACE INTO genres(id, title) VALUES(1, 'Супержанр'); -- перезапишет
INSERT OR IGNORE INTO genres(id, title) VALUES(1, 'Пропустит');  -- молча пропустит
```

### Обновление (`UPDATE`) и удаление (`DELETE`)

```sql
-- Обновление нескольких полей
UPDATE films SET duration = 162, year = 2009 WHERE title = 'Аватар';

-- Вычисления и конкатенация строк (в SQLite оператор ||)
UPDATE films SET title = title || ' (HD)' WHERE year > 2000;

-- Удаление по условию
DELETE FROM films WHERE id = 248;
```

:::callout{type="danger" title="Катастрофа: UPDATE или DELETE без WHERE!"}
Если забыть условие `WHERE`, `UPDATE` перезапишет **все** строки таблицы, а `DELETE FROM films` мгновенно удалит **все 15 000 записей**. На практике вместо физического удаления часто используют **soft delete** — флаг `is_deleted = 1` через `UPDATE`.
:::

### Создание таблицы (`CREATE TABLE`)

```sql
CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    film_id INTEGER NOT NULL,
    author TEXT NOT NULL,
    text TEXT,
    rating INTEGER CHECK(rating BETWEEN 1 AND 10),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (film_id) REFERENCES films(id)
);
```

---

## Транзакции: зачем нужен `commit()` и `rollback()` {#sec-transactions}

Обычный `SELECT` только читает базу. Но все изменения (`INSERT`, `UPDATE`, `DELETE`) в `sqlite3` сначала живут в оперативной памяти (в **транзакции**) и попадают на диск **только после `con.commit()`**.

```python
try:
    cur.execute("UPDATE accounts SET balance = balance - 100 WHERE id = ?", (a_id,))
    cur.execute("UPDATE accounts SET balance = balance + 100 WHERE id = ?", (b_id,))
    con.commit()    # фиксируем обе операции разом
except Exception:
    con.rollback()  # если вторая упала — откатываем и первую!
```

---

## Редактирование и удаление записей из PyQt6 {#sec-pyqt-edit-delete}

### Паттерн 1: Отслеживание правок в `QTableWidget` через `itemChanged`

Сигнал `self.tableWidget.itemChanged` передаёт изменённую ячейку `item` (`item.row()`, `item.column()`, `item.text()`). Накопив изменения в словаре `self.modified`, по кнопке «Сохранить» формируем безопасный параметризованный `UPDATE`:

```python
def update_result(self):
    cur = self.con.cursor()
    item_id = self.spinBox.value()
    result = cur.execute("SELECT * FROM films WHERE id = ?", (item_id,)).fetchall()
    self.tableWidget.setRowCount(len(result))
    if not result:
        self.statusBar().showMessage('Ничего не нашлось')
        return
    self.tableWidget.setColumnCount(len(result[0]))
    self.titles = [desc[0] for desc in cur.description]
    for i, row in enumerate(result):
        for j, val in enumerate(row):
            self.tableWidget.setItem(i, j, QTableWidgetItem(str(val)))
    self.modified = {}


def item_changed(self, item):
    # Ключ = имя столбца по номеру колонки, значение = новый текст
    self.modified[self.titles[item.column()]] = item.text()


def save_results(self):
    if self.modified:
        cur = self.con.cursor()
        assignments = ", ".join(f"{col} = ?" for col in self.modified)
        values = list(self.modified.values()) + [self.spinBox.value()]
        cur.execute(f"UPDATE films SET {assignments} WHERE id = ?", values)
        self.con.commit()
        self.modified.clear()
```

### Паттерн 2: Удаление выделенных строк с подтверждением

- `self.tableWidget.selectedItems()` возвращает все выделенные **ячейки**, поэтому номера строк собираем через `set(...)`, чтобы убрать дубликаты.
- В БД удаляем по **`id` из нулевого столбца** (а не по номеру строки в таблице!), предварительно спросив пользователя через `QMessageBox.question(...)`.

```python
def delete_elem(self):
    rows = list({i.row() for i in self.tableWidget.selectedItems()})
    ids = [self.tableWidget.item(r, 0).text() for r in rows]
    if not ids:
        return

    valid = QMessageBox.question(
        self,
        'Подтверждение',
        f"Действительно удалить элементы с id {', '.join(ids)}?",
        QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No,
    )
    if valid == QMessageBox.StandardButton.Yes:
        cur = self.con.cursor()
        placeholders = ", ".join('?' * len(ids))
        cur.execute(f"DELETE FROM films WHERE id IN ({placeholders})", ids)
        self.con.commit()
        self.update_result()
```
