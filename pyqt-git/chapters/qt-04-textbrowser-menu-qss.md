---
id: qt-04
module: PyQt6
order: 4
title: "QTextBrowser, главное меню и стилизация QSS"
subtitle: "Форматированный HTML-текст, иерархия QMenuBar → QMenu → QAction и CSS-стили в PyQt6"
slug: "pyqt6-textbrowser-menu-qss"
anchors:
  - id: "sec-textbrowser"
    label: "QTextBrowser: HTML и работа с файлами"
  - id: "sec-menu"
    label: "Главное меню: QMenuBar, QMenu, QAction"
  - id: "sec-qss"
    label: "Стилизация интерфейса (QSS / setStyleSheet)"
widgets:
  - "qt-qss-lab"
---

# `QTextBrowser`, главное меню и стилизация QSS

---

## `QTextBrowser`: HTML и работа с файлами {#sec-textbrowser}

Обычный `QLabel` подходит для коротких подписей, но не умеет красиво прокручивать большие документы и открывать ссылки. Для этого используют **`QTextBrowser`** — встроенный просмотрщик текста с поддержкой HTML-разметки и автопрокруткой.

### Главные методы `QTextBrowser`

| Метод | Назначение |
| :--- | :--- |
| `.setHtml(html_str)` | Вставить отформатированный HTML-текст (заголовки, цвета, ссылки) |
| `.setPlainText(text)` | Вставить обычный текст без разметки |
| `.toPlainText()` | Получить чистый текст из виджета (для сохранения в `.txt`) |
| `.setOpenExternalLinks(True)` | Разрешить открывать кликнутые ссылки во внешнем браузере системы |
| `.setReadOnly(True)` | Запретить редактирование текста пользователем (в QtDesigner свойство `readOnly`) |

```python
import sys
from PyQt6.QtWidgets import (
    QApplication, QMainWindow, QTextBrowser, QVBoxLayout, QWidget, QPushButton, QFileDialog
)


class MyWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("QTextBrowser в действии!")
        self.setGeometry(100, 100, 600, 400)

        central_widget = QWidget()
        self.setCentralWidget(central_widget)
        layout = QVBoxLayout(central_widget)

        self.text_browser = QTextBrowser()
        self.text_browser.setOpenExternalLinks(True)
        self.text_browser.setHtml("""
            <h1>Привет!</h1>
            <p>Кликни на <a href="https://doc.qt.io/qt-6/qtextbrowser.html">ссылку</a>,
            чтобы открыть документацию Qt.</p>
        """)
        layout.addWidget(self.text_browser)

        open_btn = QPushButton("Открыть файл")
        save_btn = QPushButton("Сохранить файл")
        open_btn.clicked.connect(self.open_file)
        save_btn.clicked.connect(self.save_file)
        layout.addWidget(open_btn)
        layout.addWidget(save_btn)

    def open_file(self):
        file_name, _ = QFileDialog.getOpenFileName(
            self, "Открыть текст", "", "Text Files (*.txt);;All Files (*)"
        )
        if file_name:
            with open(file_name, 'r', encoding='utf-8') as f:
                self.text_browser.setPlainText(f.read())

    def save_file(self):
        file_name, _ = QFileDialog.getSaveFileName(
            self, "Сохранить текст", "", "Text Files (*.txt);;All Files (*)"
        )
        if file_name:
            with open(file_name, 'w', encoding='utf-8') as f:
                f.write(self.text_browser.toPlainText())
```

### Генерация цветного HTML в цикле

Вы можете динамически собирать HTML в Python и передавать его в `setHtml()` (например, окрасить каждую букву в случайный HEX-цвет `#{random.randrange(0, 0xFFFFFF):06x}`):

```python
import random


def color_text(self):
    data = self.inputText.toPlainText()
    html_parts = []
    for ch in data:
        color = f"#{random.randrange(0, 0xFFFFFF):06x}"
        size = random.randrange(1, 8)
        html_parts.append(f"<font color='{color}' size='{size}'>{ch}</font>")
    self.outputText.setHtml("".join(html_parts))
```

:::callout{type="tip" title="О теге <font> и современном подходе"}
Внутренний HTML-движок `QTextBrowser` поддерживает как классические теги вроде `<font color="..." size="...">`, так и более современный вариант со стилями `<span style="color: #...; font-size: 16px;">...</span>`.
:::

---

## Главное меню: `QMenuBar`, `QMenu`, `QAction` {#sec-menu}

Верхнее меню в `QMainWindow` строится из трёх уровней объектов:

```mermaid
flowchart LR
    MB["QMenuBar (Полоска сверху: self.menuBar())"] --> M1["QMenu («Файл»)"]
    MB --> M2["QMenu («Правка»)"]
    M1 --> A1["QAction («Открыть») → .triggered"]
    M1 --> A2["QAction («Сохранить») → .triggered"]
    M2 --> SM["QMenu («Подменю»)"]
    SM --> A3["QAction («Действие») → .triggered"]
```

| Класс | Роль | Как создать в коде | Главный сигнал |
| :--- | :--- | :--- | :--- |
| **`QMenuBar`** | Верхняя панель меню окна | `menu_bar = self.menuBar()` | — |
| **`QMenu`** | Выпадающий список (или вложенное подменю) | `file_menu = menu_bar.addMenu("Файл")` | — |
| **`QAction`** | Кликабельный пункт меню | `act = file_menu.addAction("Открыть")` | `act.triggered.connect(...)` |

```python
menu_bar = self.menuBar()

file_menu = menu_bar.addMenu("Файл")
open_action = file_menu.addAction("Открыть файл")
save_action = file_menu.addAction("Сохранить результат")
exit_action = file_menu.addAction("Выход")

open_action.triggered.connect(self.open_file)
save_action.triggered.connect(self.save_file)
exit_action.triggered.connect(self.close)

# Вложенное подменю
edit_menu = menu_bar.addMenu("Правка")
sub_menu = edit_menu.addMenu("Дополнительно")
sub_menu.addAction("Сбросить всё")
```

:::callout{type="info" title="Нюанс QtDesigner и разных ОС"}
В macOS Qt автоматически выносит `QMenuBar` в глобальную верхнюю строку экрана, а в Windows и Linux — оставляет внутри окна. В QtDesigner каждый новый пункт меню создаётся как `QAction`, но при добавлении внутрь него дочернего элемента он автоматически превращается в `QMenu`.
:::

---

## Стилизация интерфейса (QSS / `setStyleSheet`) {#sec-qss}

**QSS** (*Qt Style Sheets*) — это CSS-подобный язык оформления виджетов. Вы можете задать стиль:
- **всему приложению/окну:** `self.setStyleSheet(...)` (правило наследуется всеми дочерними виджетами);
- **конкретному виджету:** `self.btn.setStyleSheet("background-color: pink;")`.

В крупных проектах стили выносят в отдельные файлы `.qss`, чтобы легко переключать светлую и тёмную темы.

### Шпаргалка по селекторам, субконтролам и псевдосостояниям

| Конструкция QSS | Что означает | Пример |
| :--- | :--- | :--- |
| `QPushButton { ... }` | Селектор по типу виджета | Красит все кнопки в окне |
| `QMenuBar::item` | **Субконтрол** (`::`) — внутренняя часть виджета | Отдельный пункт полосы меню |
| `QPushButton:hover` | **Псевдосостояние** (`:`) — наведение курсора | Подсветка рамки кнопки при наведении |
| `QPushButton:pressed` | Момент удержания клика мыши | Вдавливание / смена цвета при клике |
| `QMenu::item:selected` | Комбинация субконтрола и состояния | Выделенный пункт выпадающего меню |

```python
stylesheet = """
QMainWindow {
    background-color: #121215;
}
QTextBrowser {
    background-color: #0e0e11;
    color: #ececf1;
    border: 2px solid #25252b;
    font-size: 14px;
    font-family: "JetBrains Mono", monospace;
}
QPushButton {
    background-color: #18181c;
    color: #ececf1;
    border: 1px solid #36363f;
    border-radius: 6px;
    padding: 6px 12px;
}
QPushButton:hover {
    border: 2px solid #34d399;
}
QPushButton:pressed {
    border: 2px solid #059669;
}
"""
self.setStyleSheet(stylesheet)
```

:::widget{id="qt-qss-lab" height="530" title="Интерактивная песочница QSS: покрутите стили кнопки и темы окна"}
Меняйте тему, радиус скругления, толщину рамки, наведите курсор на кнопку и нажмите её, чтобы проверить :hover и :pressed.
:::
