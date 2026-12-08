---
id: qt-08
module: PyQt6
order: 8
title: "Клавиатура, мышь, таймеры и сборка приложения (PyInstaller)"
subtitle: "Перехват событий QKeyEvent и QMouseEvent, горячие клавиши QShortcut, QTimer, SQLite-проектирование, PyInstaller и requirements.txt"
slug: "pyqt6-events-pyinstaller"
anchors:
  - id: "sec-keyboard"
    label: "Клавиатура: keyPressEvent, модификаторы и QShortcut"
  - id: "sec-mouse"
    label: "Мышь: события курсора и setMouseTracking"
  - id: "sec-gameloop"
    label: "Плавное движение на QTimer + isAutoRepeat"
  - id: "sec-pyinstaller"
    label: "Сборка независимого файла через PyInstaller"
  - id: "sec-db-design"
    label: "Создание своей БД и зависимости requirements.txt"
widgets:
  - "qt-events-input-lab"
---

# Клавиатура, мышь, таймеры и сборка приложения (`PyInstaller`)

---

## Клавиатура: `keyPressEvent`, модификаторы и `QShortcut` {#sec-keyboard}

Когда нужно реагировать на нажатия клавиш в играх или редакторах, переопределяют защищённый метод виджета **`keyPressEvent(self, event)`** (виджет должен быть в фокусе/активном окне).

### Основные методы `QKeyEvent` и константы `Qt.Key`

| Константа / Метод | Что означает |
| :--- | :--- |
| `event.key()` | Код клавиши (`Qt.Key.Key_A` .. `Key_Z`, `Key_Space`, `Key_Return`, `Key_Escape`, `Key_Left` .. `Key_Down`, `Key_F1` .. `Key_F12`) |
| `event.text()` | Текстовый символ клавиши (`"f"`, `"Б"`) |
| `event.modifiers()` | Зажатые клавиши-модификаторы (`ControlModifier`, `ShiftModifier`, `AltModifier`) |
| `event.isAutoRepeat()` | `True`, если событие сгенерировано автоповтором ОС при долгом удержании |

```python
from PyQt6.QtCore import Qt


def keyPressEvent(self, event):
    # Комбинация Alt + Shift + Q — объединяем модификаторы побитовым ИЛИ (|)
    if (
        event.modifiers() == (Qt.KeyboardModifier.AltModifier | Qt.KeyboardModifier.ShiftModifier)
        and event.key() == Qt.Key.Key_Q
    ):
        self.close()
    elif event.key() == Qt.Key.Key_Escape:
        self.close()
```

:::callout{type="danger" title="Ловушка: | вместо or"}
Для комбинации модификаторов используйте именно побитовое **`|`** (`AltModifier | ShiftModifier`), а **не** логическое `or`!
:::

### Простой способ для горячих клавиш: `QShortcut`

Если не нужна сложная логика `keyPressEvent`, проще создать `QShortcut`:

```python
from PyQt6.QtGui import QShortcut, QKeySequence

QShortcut(QKeySequence("Ctrl+Q"), self).activated.connect(self.close)
QShortcut(QKeySequence("F5"), self).activated.connect(self.refresh)
```

---

## Мышь: события курсора и `setMouseTracking` {#sec-mouse}

| Метод виджета | Когда вызывается |
| :--- | :--- |
| `mousePressEvent(event)` | Нажата кнопка мыши (`Qt.MouseButton.LeftButton`, `RightButton`, `MiddleButton`) |
| `mouseReleaseEvent(event)` | Кнопка мыши отпущена |
| `mouseMoveEvent(event)` | Курсор двигается внутри виджета |
| `mouseDoubleClickEvent(event)` | Двойной клик |
| `wheelEvent(event)` | Прокрутка колёсика (`event.angleDelta().y() > 0` — вверх) |
| `enterEvent(event)` / `leaveEvent(event)` | Курсор вошёл в виджет / вышел из него |

:::callout{type="info" title="Почему mouseMoveEvent не работает без клика?"}
По умолчанию в целях экономии ресурсов `mouseMoveEvent` срабатывает **только при зажатой кнопке мыши**. Чтобы ловить каждое движение курсора даже без нажатия, включите в `initUI`: `self.setMouseTracking(True)`.
:::

```python
def mousePressEvent(self, event):
    x, y = event.pos().x(), event.pos().y()
    if event.button() == Qt.MouseButton.LeftButton:
        self.btn.setText(f"Левая ({x}, {y})")
    elif event.button() == Qt.MouseButton.RightButton:
        self.btn.setText(f"Правая ({x}, {y})")

# Одновременное удержание нескольких кнопок — множественное число .buttons()!
def mouseMoveEvent(self, event):
    if event.buttons() == (Qt.MouseButton.LeftButton | Qt.MouseButton.RightButton):
        print("Зажаты обе кнопки!")
```

---

## Плавное движение на `QTimer` + `isAutoRepeat` {#sec-gameloop}

Если двигать персонажа прямо внутри `keyPressEvent`, движение будет «дёрганым» из-за задержки автоповтора ОС и нельзя будет нормально двигаться по диагонали. Правильная схема для игр:
1. В `keyPressEvent` (игнорируя `event.isAutoRepeat()`) ставим флаг направления в словаре `self.moving[...] = True`.
2. В `keyReleaseEvent` (тоже игнорируя `isAutoRepeat()`) ставим `False`.
3. Запускаем `QTimer` с интервалом `16` мс (≈ 60 FPS), который обновляет координаты и вызывает `self.update()`.

```python
self.timer = QTimer(self)
self.timer.timeout.connect(self.update_position)
self.timer.start(16)  # ~60 кадров в секунду
self.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
```

:::widget{id="qt-events-input-lab" height="530" title="Интерактивная лаборатория: шпион клавиш, трекинг мыши и конструктор PyInstaller"}
Нажимайте клавиши, проверьте разницу при включении setMouseTracking(True) и соберите готовую команду PyInstaller под вашу ОС.
:::

---

## Сборка независимого файла через `PyInstaller` {#sec-pyinstaller}

Чтобы программу можно было запустить на компьютере, где не установлен Python и PyQt6, проект упаковывают в исполняемый файл (`.exe` на Windows или бинарник/app на macOS/Linux):

```bash
pip install pyinstaller
pyinstaller --onefile --noconsole --name="КиноБаза" main.py
```

| Флаг | Назначение |
| :--- | :--- |
| `--onefile` | Упаковать всё в один исполняемый файл в папке `dist/` |
| `--noconsole` / `--windowed` | Скрыть чёрное окно консоли (при первой отладке лучше убрать, чтобы видеть ошибки!) |
| `--icon=app.ico` | Иконка приложения |
| `--name=MyApp` | Имя итогового файла |
| `--add-data "src;dst"` (Win) / `"src:dst"` (macOS/Linux) | Включить внешние файлы (картинки, `.sqlite`, `.ui`) |

### Важный трюк для путей: `resource_path()` и `sys._MEIPASS`

В режиме `--onefile` PyInstaller при запуске распаковывает вложенные файлы во временную папку `sys._MEIPASS`. Используйте обёртку `resource_path`, чтобы пути работали и при разработке, и после сборки:

```python
import os
import sys


def resource_path(relative_path):
    base_path = getattr(sys, '_MEIPASS', os.path.abspath("."))
    return os.path.join(base_path, relative_path)


db_path = resource_path("films_db.sqlite")
```

---

## Создание своей БД и зависимости `requirements.txt` {#sec-db-design}

### Программное создание SQLite-базы со связями

```python
import sqlite3

con = sqlite3.connect("my_books.sqlite")
cur = con.cursor()

cur.execute("""
CREATE TABLE IF NOT EXISTS authors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author TEXT NOT NULL
)
""")
cur.execute("""
CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author INTEGER NOT NULL,
    year INTEGER,
    FOREIGN KEY (author) REFERENCES authors(id)
)
""")

cur.executemany("INSERT INTO authors(author) VALUES(?)", [("Пушкин А.С.",), ("Толстой Л.Н.",)])
cur.executemany(
    "INSERT INTO books(title, author, year) VALUES(?, ?, ?)",
    [("Евгений Онегин", 1, 1833), ("Война и мир", 2, 1869)],
)
con.commit()
con.close()
```

### Файл зависимостей `requirements.txt`

Если проект распространяется в исходном коде, все сторонние библиотеки фиксируют в `requirements.txt`:

```text
PyQt6==6.7.1
requests>=2.31.0,<3.0
Pillow~=10.1.0
```

| Команда / формат | Что делает |
| :--- | :--- |
| `pip install -r requirements.txt` | Устанавливает все пакеты из файла (и их подзависимости) |
| `pip freeze > requirements.txt` | Выгружает все пакеты текущего виртуального окружения `venv` |
| `requirements-dev.txt` | Отдельный файл для инструментов разработки (`-r requirements.txt` + `pytest`, `flake8`, `black`) |
