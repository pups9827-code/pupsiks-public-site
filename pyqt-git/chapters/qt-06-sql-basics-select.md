---
id: qt-06
module: PyQt6
order: 6
title: "Базы данных, SQL и SQLite в PyQt6 (Часть 1: SELECT и JOIN)"
subtitle: "Реляционная модель, ER-диаграммы, фильтрация SELECT/WHERE/LIKE/JOIN и вывод в QTableWidget"
slug: "pyqt6-sql-select-join"
anchors:
  - id: "sec-db-intro"
    label: "Зачем БД вместо CSV и что такое SQLite"
  - id: "sec-er-model"
    label: "Реляционная модель и ER-диаграммы"
  - id: "sec-select-where"
    label: "SELECT, WHERE, BETWEEN, IN, LIKE"
  - id: "sec-sort-limit"
    label: "ORDER BY, DISTINCT, LIMIT и OFFSET"
  - id: "sec-subquery-join"
    label: "Подзапросы и JOIN (INNER, LEFT, self-join)"
  - id: "sec-sqlite3-python"
    label: "SQLite из Python (PEP 249, ?, SQL-инъекции)"
  - id: "sec-pyqt-explorer"
    label: "SQL-обозреватель в PyQt6 (cursor.description)"
widgets:
  - "qt-sql-playground"
---

# Базы данных, SQL и SQLite в PyQt6 (Часть 1: `SELECT` и `JOIN`)

---

## Зачем БД вместо CSV и что такое SQLite {#sec-db-intro}

Плоские CSV-файлы удобны только для небольших списков: при росте данных они дублируют строки (`"фантастика"` по 15 000 раз), медленно ищутся и не проверяют типы. **Реляционная база данных (БД)** хранит информацию в нескольких связанных таблицах, а управляет ими программа — **СУБД**.

| СУБД | Тип | Где используется | Особенности |
| :--- | :--- | :--- | :--- |
| **SQLite** | Встраиваемая (файл `.sqlite`/`.db`) | Chrome, Telegram, iOS, Android, Python | Не требует сервера, уже встроена в Python (`import sqlite3`) |
| **PostgreSQL** | Серверная | Instagram, Spotify, Reddit | Мощная, бесплатная, строгая |
| **MySQL** | Серверная | YouTube, веб-сервисы | Классика веб-бэкенда |
| **Oracle / MS SQL** | Серверная | Банки, корпорации | Дорогие коммерческие лицензии |
| **MongoDB** | NoSQL (документная) | Uber, eBay | Хранит JSON-документы вместо таблиц |

:::callout{type="info" title="Динамическая типизация в SQLite"}
В SQLite основные типы полей — `INTEGER`, `TEXT`, `REAL`, `BLOB`, но (в отличие от PostgreSQL и MySQL) SQLite не запрещает положить строку в числовой столбец. Тем не менее всегда придерживайтесь выбранных типов!
:::

---

## Реляционная модель и ER-диаграммы {#sec-er-model}

В реляционной БД таблицы (**сущности**) связываются через ключи:
- **Первичный ключ (`PRIMARY KEY`, `id`)** — уникальный номер каждой строки (как номер паспорта).
- **Внешний ключ (`FOREIGN KEY`)** — ссылка на `id` в другой таблице (например, `films.genre` хранит число из `genres.id` вместо повторения текста жанра).

```mermaid
erDiagram
    GENRES ||--o{ FILMS : "genre = id"
    GENRES {
        INTEGER id PK
        TEXT title
    }
    FILMS {
        INTEGER id PK
        TEXT title
        INTEGER year
        INTEGER genre FK
        INTEGER duration
    }
```

Для визуальной работы с `.sqlite` файлами удобны **SQLiteStudio**, **DB Browser for SQLite**, **DBeaver** или веб-инструмент `sqliteonline.com`.

---

## `SELECT`, `WHERE`, `BETWEEN`, `IN`, `LIKE` {#sec-select-where}

Ключевые слова SQL принято писать **ЗАГЛАВНЫМИ** буквами, а имена таблиц и полей — строчными.

```sql
-- Все столбцы (*) фильмов 2010 года
SELECT * FROM films WHERE year = 2010;

-- Конкретные поля с псевдонимами (алиасами) через AS
SELECT title AS название, year AS год FROM films WHERE year = 2010;
```

### Основные операторы фильтрации в `WHERE`

| Оператор | Что делает | Пример |
| :--- | :--- | :--- |
| `AND` / `OR` / `NOT` | Логические связки | `WHERE year > 2005 AND NOT genre = 3` |
| `BETWEEN a AND b` | Диапазон **включительно** `[a, b]` | `WHERE duration BETWEEN 45 AND 90` |
| `IN (...)` | Проверка вхождения в список | `WHERE duration IN (45, 90)` |
| `LIKE` / `NOT LIKE` | Поиск по шаблону строки | `WHERE title LIKE 'А_к%'` |

:::callout{type="danger" title="Не пишите двойные неравенства в SQL!"}
Запись вроде `45 <= duration <= 90` работает в Python, но в SQL даёт **неверный логический результат** без ошибки синтаксиса! Всегда пишите `duration >= 45 AND duration <= 90` или `duration BETWEEN 45 AND 90`.
:::

### Шаблоны в `LIKE`

- **`%`** — любое количество любых символов (в том числе **0 символов**).
- **`_`** — ровно **один** любой символ.

```sql
SELECT * FROM films WHERE title LIKE '%звёзд%'; -- содержит «звёзд» где угодно
SELECT * FROM films WHERE title LIKE '___';     -- ровно 3 символа
SELECT * FROM films WHERE title NOT LIKE '__д%а'; -- 3-я не «д» и не кончается на «а»
```

---

## `ORDER BY`, `DISTINCT`, `LIMIT` и `OFFSET` {#sec-sort-limit}

```sql
-- Уникальные года (без дубликатов)
SELECT DISTINCT year FROM films;

-- Сортировка: сначала по году по убыванию (DESC), затем по названию по возрастанию (ASC)
SELECT title, year FROM films ORDER BY year DESC, title ASC;

-- Пагинация: пропустить первые 20 строк и взять следующие 10
SELECT * FROM films LIMIT 10 OFFSET 20;
```

---

## Подзапросы и `JOIN` (`INNER`, `LEFT`, self-join) {#sec-subquery-join}

### Подзапрос вместо «магического id»

Вместо жёсткого `WHERE genre = 8` лучше найти `id` жанра динамически:

```sql
SELECT title
FROM films
WHERE genre = (
    SELECT id FROM genres WHERE title = 'фантастика'
);
```

### Соединение таблиц: `INNER JOIN` vs `LEFT JOIN`

| Тип соединения | Как склеивает строки | Если пары во второй таблице нет |
| :--- | :--- | :--- |
| **`INNER JOIN`** | Строгое пересечение по условию `ON` | Строка **выбрасывается** из результата |
| **`LEFT JOIN`** | Берёт **все** строки левой таблицы + совпадения из правой | Строка левой таблицы остаётся, а правые колонки заполняются **`NULL`** |

```sql
-- Сборка данных из 4 таблиц (база Chinook)
SELECT Track.Name AS TrackName,
       Genre.Name AS GenreName,
       Album.Title AS AlbumTitle,
       Artist.Name
FROM Track
LEFT JOIN Genre  ON Track.GenreId = Genre.GenreId
LEFT JOIN Album  ON Track.AlbumId = Album.AlbumId
LEFT JOIN Artist ON Album.ArtistId = Artist.ArtistId
WHERE Artist.Name = 'U2'
ORDER BY TrackName;

-- Самосоединение (таблица с самой собой через алиасы emp и mgr)
SELECT emp.Name AS Сотрудник, mgr.Name AS Начальник
FROM employees AS emp
LEFT JOIN employees AS mgr ON emp.ReportsTo = mgr.EmployeeId;
```

:::widget{id="qt-sql-playground" height="580" title="Интерактивная лаборатория SQL: посмотрите разницу INNER JOIN, LEFT JOIN, GROUP BY и HAVING"}
Нажимайте на запросы и смотрите в реальном времени, как меняется итоговая таблица и откуда берутся значения NULL.
:::

---

## SQLite из Python (PEP 249, `?`, SQL-инъекции) {#sec-sqlite3-python}

Работа с любой реляционной БД в Python подчиняется стандарту **PEP 249**: создаём **подключение (`connection`)** и **курсор (`cursor`)** для выполнения запросов.

```python
import sqlite3

con = sqlite3.connect("films_db.sqlite")
cur = con.cursor()

# Способы чтения результата:
all_rows = cur.execute("SELECT * FROM films WHERE year = 2010").fetchall()  # список кортежей
one_row = cur.execute("SELECT * FROM films WHERE id = 1").fetchone()        # 1 кортеж или None
five_rows = cur.execute("SELECT * FROM films").fetchmany(5)                 # первые 5 кортежей

con.close()
```

### Защита от SQL-инъекций: только параметризация `?`

:::callout{type="danger" title="Никогда не подставляйте переменные в SQL через f-строки!"}
Если подставить ввод пользователя через `f"... WHERE year = {year}"`, злоумышленник может ввести `2010; DROP TABLE films; --` и уничтожить таблицу. Используйте плейсхолдер **`?`** — библиотека сама безопасно экранирует данные!
:::

```python
# ✅ Правильно и безопасно:
result = cur.execute(
    "SELECT * FROM films WHERE title LIKE ? AND duration > ?",
    ("А%", 90),
).fetchall()

# ⚠️ Ловушка с кортежем из ОДНОГО элемента — не забудьте запятую!
result = cur.execute("SELECT * FROM films WHERE year = ?", (2009,)).fetchall()
```

### Удобные улучшения: `sqlite3.Row` и `with`

```python
import sqlite3

con = sqlite3.connect("films_db.sqlite")
con.row_factory = sqlite3.Row  # позволяет обращаться к полям по имени: row["title"]

with con:  # автоматически делает commit() при успехе или rollback() при ошибке
    cur = con.cursor()
    for row in cur.execute("SELECT title, year FROM films LIMIT 3").fetchall():
        print(f"{row['title']} ({row['year']})")

con.close()  # контекстный менеджер sqlite3 управляет транзакцией, но НЕ закрывает con!
```

---

## SQL-обозреватель в PyQt6 (`cursor.description`) {#sec-pyqt-explorer}

Атрибут **`cursor.description`** хранит метаданные всех столбцов последнего `SELECT`-запроса (`desc[0]` — имя столбца). Это позволяет автоматически подписывать заголовки `QTableWidget` под любой запрос:

```python
import sqlite3
import sys
from PyQt6 import uic
from PyQt6.QtWidgets import QApplication, QMainWindow, QTableWidgetItem, QMessageBox


class DBExplorer(QMainWindow):
    def __init__(self):
        super().__init__()
        uic.loadUi('UI1.ui', self)
        self.connection = sqlite3.connect("films_db.sqlite")
        self.pushButton.clicked.connect(self.select_data)
        self.textEdit.setPlainText("SELECT * FROM films LIMIT 50")
        self.select_data()

    def select_data(self):
        query = self.textEdit.toPlainText()
        try:
            cursor = self.connection.cursor()
            res = cursor.execute(query).fetchall()
            if cursor.description:
                columns = [desc[0] for desc in cursor.description]
                self.tableWidget.setColumnCount(len(columns))
                self.tableWidget.setHorizontalHeaderLabels(columns)
            self.tableWidget.setRowCount(len(res))
            for i, row in enumerate(res):
                for j, elem in enumerate(row):
                    self.tableWidget.setItem(i, j, QTableWidgetItem(str(elem)))
            self.setWindowTitle(f'SQL Explorer — найдено записей: {len(res)}')
        except Exception as e:
            QMessageBox.critical(self, "Ошибка SQL", f"Проверьте запрос:\n\n{e}")

    def closeEvent(self, event):
        self.connection.close()
```
