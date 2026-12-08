---
id: qt-02
module: PyQt6
order: 2
title: "QtDesigner, pyuic6, компоновка Layout и группы виджетов"
subtitle: "Визуальное проектирование интерфейса, два способа подключения .ui и адаптивные сетки"
slug: "pyqt6-designer-layouts"
anchors:
  - id: "sec-designer-install"
    label: "QtDesigner: установка и интерфейс"
  - id: "sec-ui-xml"
    label: "Как устроен .ui файл и имена виджетов"
  - id: "sec-connect-ui"
    label: "Два способа подключения: uic.loadUi vs pyuic6"
  - id: "sec-layouts"
    label: "Менеджеры компоновки (Layouts)"
  - id: "sec-groups"
    label: "Группировка RadioButton и QButtonGroup"
  - id: "sec-ide"
    label: "Быстрый запуск из PyCharm и VS Code"
  - id: "sec-singlefile"
    label: "Как сдавать задачи в одном .py файле"
widgets:
  - "qt-layouts-lab"
---

# QtDesigner, pyuic6, компоновка Layout и группы виджетов

Расставлять кнопки руками через `move(x, y)` полезно только в самом начале, чтобы понять механику координат. На практике интерфейсы собирают визуально в **QtDesigner** — как в конструкторе. Он сохраняет описание всех виджетов и их свойств в XML-файл с расширением `.ui`.

---

## QtDesigner: установка и интерфейс {#sec-designer-install}

### Способы установки QtDesigner

| Способ | Команда / источник | Где искать файл запуска |
| :--- | :--- | :--- |
| **`pyqt6-tools`** | `pip install pyqt6-tools` | `pyqt6-tools designer` или `.venv/.../qt6_applications/Qt/bin/designer` |
| **`pyside6`** | `pip install pyside6` | `.venv/Lib/site-packages/PySide6/designer.exe` (Win) / `Designer.app/bin/designer` (macOS) |
| **Отдельный установщик** | [fman Qt Designer builds](https://build-system.fman.io/qt-designer-download) | Устанавливается как обычная программа |

### Стартовые шаблоны форм

| Шаблон | Что создаёт |
| :--- | :--- |
| **Main Window** | Главное окно (`QMainWindow`) со строкой меню и статус-баром |
| **Widget** | Чистый холст (`QWidget`) без меню — удобно для дочерних форм |
| **Dialog with Buttons Bottom / Right** | Диалоговое окно со стандартными кнопками OK / Cancel |
| **Dialog without Buttons** | Пустое диалоговое окно |

### Три главные панели QtDesigner

| Панель | Где расположена | За что отвечает |
| :--- | :--- | :--- |
| **Widget Box** | Слева | Палитра элементов: `Buttons`, `Input Widgets`, `Display Widgets`, `Containers`, `Layouts` |
| **Object Inspector** | Справа сверху | Иерархия всех виджетов на форме (кто в кого вложен, `objectName` и класс) |
| **Property Editor** | Справа снизу | Свойства выбранного виджета (в порядке наследования: `QObject → QWidget → ... → QPushButton`) |

---

## Как устроен `.ui` файл и имена виджетов {#sec-ui-xml}

Файл `.ui` — это обычный текстовый **XML-документ**, где каждый виджет описан тегом `<widget>`, а его параметры — тегами `<property>`.

:::callout{type="danger" title="Не путайте objectName и text!"}
- **`objectName`** — имя переменной в Python (например, `self.btnSubmit`). **Не используйте пробелы и кириллицу** в `objectName`! Лучше применять префиксы по типу виджета: `btnSubmit`, `lblTitle`, `txtInput`, `tblUsers`.
- **`text`** — видимая надпись на экране (здесь можно писать по-русски и с пробелами).
:::

---

## Два способа подключения: `uic.loadUi` vs `pyuic6` {#sec-connect-ui}

```mermaid
flowchart TD
    UI["01.ui (XML из QtDesigner)"] -->|"Способ 1: на лету"| L["uic.loadUi('01.ui', self)"]
    UI -->|"Способ 2: компиляция"| C["pyuic6 01.ui -o ui_01.py"]
    C -->|"Множественное наследование"| M["class MyWidget(QMainWindow, Ui_MainWindow)"]
```

### Способ 1: Загрузка напрямую через `uic.loadUi()` («метод дизайнера»)

Читает `.ui` при каждом запуске программы и сразу добавляет все виджеты в `self`:

```python
import sys
from PyQt6 import uic
from PyQt6.QtWidgets import QApplication, QMainWindow


class MyWidget(QMainWindow):
    def __init__(self):
        super().__init__()
        uic.loadUi('01.ui', self)
        self.pushButton.clicked.connect(self.run)

    def run(self):
        self.label.setText("OK")


if __name__ == '__main__':
    app = QApplication(sys.argv)
    ex = MyWidget()
    ex.show()
    sys.exit(app.exec())
```

### Способ 2: Конвертация через `pyuic6` («метод инженера»)

Утилита `pyuic6` превращает XML в обычный Python-класс `Ui_MainWindow` с методом `setupUi(self, MainWindow)`:

```bash
pyuic6 01.ui -o ui_01.py
```

Затем подключаем сгенерированный класс через **множественное наследование**:

```python
import sys
from PyQt6.QtWidgets import QApplication, QMainWindow
from ui_01 import Ui_MainWindow


class MyWidget(QMainWindow, Ui_MainWindow):
    def __init__(self):
        super().__init__()
        self.setupUi(self)
        self.pushButton.clicked.connect(self.run)

    def run(self):
        self.label.setText("OK")


if __name__ == '__main__':
    app = QApplication(sys.argv)
    ex = MyWidget()
    ex.show()
    sys.exit(app.exec())
```

:::callout{type="warning" title="Главное правило работы с ui_01.py"}
**Никогда не пишите свой код внутри сгенерированного файла `ui_01.py`!** При повторном запуске `pyuic6` все ваши правки сотрутся. Логика всегда живёт в `main.py`, а дизайн — в `.ui`.
:::

### Сравнение двух способов

| Критерий | `uic.loadUi()` | `pyuic6` + наследование |
| :--- | :--- | :--- |
| Удобство при частых правках дизайна | ✅ Изменил `.ui` → сразу работает | ⚠️ Нужно перезапускать `pyuic6` |
| Подсказки имён в IDE (автодополнение) | ❌ IDE не знает атрибуты из XML | ✅ Работает полноценный autocomplete |
| Скорость запуска | ⚠️ Парсит XML при каждом старте | ✅ Готовый Python-код |
| Когда выбирать | Прототипирование и разработка | Финальная сборка (релиз) |

---

## Менеджеры компоновки (Layouts) {#sec-layouts}

Если виджеты расставлены жёстко через `move(x, y)`, при растягивании или сужении окна они не двигаются и обрезаются. **Layout** — это невидимый контейнер, который сам управляет позициями и размерами вложенных виджетов.

| Класс Layout | Как располагает элементы | Главные методы |
| :--- | :--- | :--- |
| **`QVBoxLayout`** | Столбиком сверху вниз | `.addWidget(widget)` |
| **`QHBoxLayout`** | В одну строку слева направо | `.addWidget(widget)` |
| **`QGridLayout`** | Табличная сетка (строки × столбцы) | `.addWidget(w, row, col, rowSpan=1, colSpan=1)` |
| **`QFormLayout`** | Две колонки: подпись + поле ввода | `.addRow("Подпись:", widget)` |

### Примеры в коде (и вложенные Layout)

Сложные интерфейсы строятся как матрёшка — один Layout вкладывается в другой через **`.addLayout()`**:

```python
from PyQt6.QtWidgets import (
    QVBoxLayout, QHBoxLayout, QPushButton, QTextEdit, QLabel, QWidget
)

central = QWidget()
main_layout = QVBoxLayout()

main_layout.addWidget(QLabel("Мой супер-чат"))
main_layout.addWidget(QTextEdit())

# Нижняя панель кнопок в строку
button_layout = QHBoxLayout()
button_layout.addWidget(QPushButton("Отправить"))
button_layout.addWidget(QPushButton("Удалить всё"))

# Вкладываем layout в layout именно через addLayout, а не addWidget!
main_layout.addLayout(button_layout)
central.setLayout(main_layout)
```

:::widget{id="qt-layouts-lab" height="530" title="Интерактивная лаборатория: сравните Layouts и ручные координаты при изменении размера окна"}
Переключайте режимы раскладки и двигайте ползунки ширины/высоты окна, чтобы увидеть адаптивность Layout наглядно.
:::

---

## Группировка `RadioButton` и `QButtonGroup` {#sec-groups}

Радиокнопки (`QRadioButton`) позволяют выбрать **только один** вариант среди «соседей». Если разместить на одной форме переключатели для цвета и для размера без разделения, они будут отключать друг друга все сразу.

### 3 способа разделить независимые группы

1. **Физически положить в разные Layout или `QGroupBox`.**
2. **Объединить логически в `QButtonGroup`** (в QtDesigner: выделить кнопки → ПКМ → *Assign to button group* → *New button group*).

Работа с `QButtonGroup` в Python позволяет повесить один обработчик на всю группу и перебирать её кнопки:

```python
# Один сигнал на клик по любой кнопке внутри группы
self.buttonGroup.buttonClicked.connect(self.on_group_click)

# Перебор всех кнопок группы
for btn in self.buttonGroup.buttons():
    print(f"Кнопка: {btn.text()}, выбрана: {btn.isChecked()}")
```

---

## Быстрый запуск из PyCharm и VS Code {#sec-ide}

### Настройка External Tools в PyCharm (`Settings → Tools → External Tools`)

| Инструмент | Program | Arguments | Working Directory |
| :--- | :--- | :--- | :--- |
| **Qt Designer** | Путь к `designer.exe` / `designer` | `$FileName$` | `$FileDir$` |
| **Pyuic6** | Путь к `.venv/Scripts/pyuic6.exe` | `$FileName$ -o ui_$FileNameWithoutAllExtensions$.py` | `$ProjectFileDir$` |

### Настройка Tasks и горячих клавиш в VS Code

Создайте `.vscode/tasks.json` (`Ctrl+Shift+P` → *Tasks: Configure Task*):

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Open Qt Designer",
      "type": "shell",
      "command": "\"%LOCALAPPDATA%\\Programs\\Python\\Python312\\Lib\\site-packages\\PySide6\\designer.exe\"",
      "problemMatcher": [],
      "presentation": { "reveal": "never" }
    },
    {
      "label": "pyuic6: convert current .ui to .py",
      "type": "shell",
      "command": "\"%LOCALAPPDATA%\\Programs\\Python\\Python312\\Scripts\\pyuic6.exe\" \"${file}\" -o \"${fileDirname}/ui_${fileBasenameNoExtension}.py\"",
      "problemMatcher": [],
      "group": "build",
      "presentation": { "reveal": "always", "panel": "shared" }
    }
  ]
}
```

И привяжите в `keybindings.json` (`Ctrl+K Ctrl+S` → значок `{}`):
- `ctrl+alt+d` → запуск `"Open Qt Designer"`
- `ctrl+alt+u` (при `"when": "editorTextFocus && resourceExtname == '.ui'"`) → конвертация текущего `.ui` в `.py`.

---

## Как сдавать задачи в одном `.py` файле {#sec-singlefile}

Если система проверки требует загрузить **один** `.py` файл, а интерфейс создан в QtDesigner, XML можно встроить прямо в строку и загрузить через `io.StringIO`:

```python
import io
import sys
from PyQt6 import uic
from PyQt6.QtWidgets import QApplication, QMainWindow

template = """<?xml version="1.0" encoding="UTF-8"?>
<ui version="4.0">
  <class>MainWindow</class>
  <widget class="QMainWindow" name="MainWindow">
    ...
  </widget>
</ui>"""


class MyWidget(QMainWindow):
    def __init__(self):
        super().__init__()
        f = io.StringIO(template)
        uic.loadUi(f, self)
        self.pushButton.clicked.connect(self.run)

    def run(self):
        self.label.setText("OK")
```
