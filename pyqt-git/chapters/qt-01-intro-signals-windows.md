---
id: qt-01
module: PyQt6
order: 1
title: "Введение в PyQt6: окна, виджеты, сигналы и слоты"
subtitle: "От чёрной консоли к интерактивным многооконным GUI-приложениям"
slug: "pyqt6-intro"
anchors:
  - id: "sec-gui-vs-cli"
    label: "GUI vs консоль и модель событий"
  - id: "sec-history-setup"
    label: "Что такое Qt и подготовка среды"
  - id: "sec-first-window"
    label: "Анатомия первого окна PyQt6"
  - id: "sec-coords-widgets"
    label: "Координаты, QPushButton и sizeHint"
  - id: "sec-signals-slots"
    label: "Сигналы и слоты"
  - id: "sec-display-input"
    label: "QLabel, QLCDNumber и QLineEdit"
  - id: "sec-sender"
    label: "Кто отправил сигнал: sender()"
  - id: "sec-multiwin"
    label: "Многооконные приложения"
  - id: "sec-cheatsheet"
    label: "Итоговая шпаргалка"
widgets:
  - "qt-first-app-builder"
  - "qt-geometry-lab"
  - "qt-signals-lab"
---

# Введение в PyQt6: окна, виджеты, сигналы и слоты

До этого ваши программы общались с пользователем через консоль (**CLI** — *Command Line Interface*): чёрный экран, ввод через `input()`, вывод через `print()`. Для разработчика это привычно, но обычному пользователю нужен **GUI** (*Graphical User Interface*) — окна, кнопки, поля ввода и графика.

---

## GUI vs консоль и модель событий {#sec-gui-vs-cli}

Любое современное графическое приложение (не только в Python, но и в браузере или на смартфоне) работает по одной и той же петле: **Событие → Обработчик → Действие**.

```mermaid
flowchart LR
    U["Пользователь (клик, ввод клавиши)"] -->|"Генерирует событие"| E["Цикл событий (app.exec)"]
    E -->|"Передаёт сигнал"| H["Обработчик (слот)"]
    H -->|"Меняет интерфейс"| A["Действие (обновление окна / текста)"]
    A -.->|"Ожидание следующего события"| E
```

В консольной программе `input()` останавливает весь скрипт и ждёт нажатия `Enter`. В GUI-программе всё наоборот: интерфейс **всегда активен**, а программа просто реагирует на события, когда пользователь нажимает кнопку, двигает мышь или печатает символ.

### Популярные GUI-библиотеки для Python

| Библиотека | Плюсы | Минусы | Для чего подходит |
| :--- | :--- | :--- | :--- |
| **`tkinter`** | Встроена в Python («из коробки») | Устаревший внешний вид, бедный набор виджетов | Быстрые простейшие утилиты |
| **`Kivy`** | Заточена под тачскрины и мобильные ОС | Нестандартный внешний вид для десктопа | Мобильные и сенсорные приложения |
| **`PyQt6`** | Мощнейшая обёртка над Qt6, нативный вид, QtDesigner | Нужно устанавливать через `pip`, строгая лицензия GPL/коммерческая | Десктоп-приложения любой сложности |
| **`PySide6`** | Официальная обёртка от разработчиков Qt, лицензия LGPL | Практически та же база, отличия минимальны | Коммерческие и открытые проекты |

---

## Что такое Qt и подготовка среды {#sec-history-setup}

**Qt** (произносится как *cute* — «милый») — это крупная кроссплатформенная библиотека на **C++**, разработка которой началась ещё в 1991 году в Норвегии (компания Trolltech). На Qt написаны такие программы, как **VLC media player** и рабочее окружение **KDE**. **PyQt6** — это Python-обёртка, позволяющая управлять классами Qt прямо из Python.

:::callout{type="info" title="Забавный факт о названии"}
Букву **Q** в названии выбрали просто потому, что она красиво смотрелась в шрифте редактора Emacs у одного из авторов, а **t** означает *toolkit* (набор инструментов).
:::

### Подготовка проекта и установка

1. Создайте отдельный проект в PyCharm или VS Code и обязательно включите **виртуальное окружение (`venv`)**, чтобы библиотеки разных проектов не конфликтовали друг с другом.
2. **Критически важно для путей:** в пути до проекта и Python не должно быть кириллицы и пробелов, иначе Qt может не найти плагины и шрифты.

| Путь | Статус |
| :--- | :--- |
| `C:\Users\Вася\проекты\мой_pyqt` | ❌ Ошибки запуска и загрузки ресурсов |
| `C:\Users\Vasya\projects\my_pyqt` | ✅ Надёжная работа без сюрпризов |

Установите PyQt6 и проверьте импорт:

```bash
pip install pyqt6
```

```python
from PyQt6.QtWidgets import QApplication

print("PyQt6 установлен успешно!")
```

---

## Анатомия первого окна PyQt6 {#sec-first-window}

Всё в интерфейсе PyQt состоит из **виджетов** (*widgets*): кнопка — виджет, текстовая метка — виджет, и само окно — тоже виджет. Виджеты образуют **дерево иерархии**, где у каждого элемента (кроме главного окна) есть родитель.

Базовые классы лежат в модуле `PyQt6.QtWidgets`. Разберём минимальную рабочую программу:

```python
import sys
from PyQt6.QtWidgets import QApplication, QWidget


class Example(QWidget):
    def __init__(self):
        # 1. Обязательно инициализируем базовый класс QWidget
        super().__init__()
        # 2. Всю настройку интерфейса выносим в отдельный метод
        self.initUI()

    def initUI(self):
        # Координаты (x=300, y=300) и размер окна (300×300)
        self.setGeometry(300, 300, 300, 300)
        self.setWindowTitle('Первая программа')


if __name__ == '__main__':
    # Главный объект приложения — связь с ОС
    app = QApplication(sys.argv)
    ex = Example()
    ex.show()
    # Запуск бесконечного цикла обработки событий до закрытия окна
    sys.exit(app.exec())
```

### Зачем нужна каждая строчка?

| Элемент кода | Что делает и почему без него не работает |
| :--- | :--- |
| `class Example(QWidget)` | Наследуемся от `QWidget` — базового пустого окна. |
| `super().__init__()` | Запускает конструктор `QWidget`. Без него внутренние структуры C++ не создадутся и программа упадёт. |
| `self.initUI()` | Выделенный метод для настройки виджетов (название в `camelCase` оставляют для совместимости со стилем Qt). |
| `app = QApplication(sys.argv)` | Системный менеджер приложения. Передаём `sys.argv` для поддержки флагов командной строки. |
| `ex.show()` | Виджет по умолчанию скрыт в памяти; `.show()` выводит его на экран. |
| `sys.exit(app.exec())` | `app.exec()` запускает главный цикл событий (event loop) и после закрытия окна возвращает код выхода ОС. |

:::widget{id="qt-first-app-builder" height="580" title="Конструктор решения: соберите первое PyQt6-приложение по частям"}
Потренируйтесь собирать каркас окна и кнопку с обработчиком в правильном порядке и проверьте результат в предпросмотре.
:::

---

## Координаты, QPushButton и sizeHint {#sec-coords-widgets}

В экранной системе координат PyQt точка `(0, 0)` всегда находится в **левом верхнем углу** (как экрана, так и родительского виджета): ось `X` идёт вправо, ось `Y` — **вниз**.

```svg
<svg viewBox="0 0 520 200" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:560px;background:#0e0e11;border:1px solid #25252b;border-radius:10px;">
  <circle cx="34" cy="28" r="4" fill="#fb7185"/>
  <text x="44" y="32" fill="#fb7185" font-family="monospace" font-size="12">(0, 0) экрана</text>
  <line x1="34" y1="28" x2="480" y2="28" stroke="#818cf8" stroke-width="1.5"/>
  <text x="462" y="20" fill="#818cf8" font-family="monospace" font-size="12">X →</text>
  <line x1="34" y1="28" x2="34" y2="182" stroke="#818cf8" stroke-width="1.5"/>
  <text x="10" y="178" fill="#818cf8" font-family="monospace" font-size="12">↓ Y</text>

  <rect x="130" y="54" width="290" height="122" rx="6" fill="#18181c" stroke="#34d399" stroke-width="1.5"/>
  <text x="142" y="72" fill="#34d399" font-family="monospace" font-size="11">Окно setGeometry(x, y, w, h)</text>
  <rect x="200" y="98" width="140" height="44" rx="6" fill="#272732" stroke="#fbbf24" stroke-width="1.5"/>
  <text x="270" y="124" fill="#ececf1" font-family="sans-serif" font-size="12" text-anchor="middle">QPushButton</text>
  <text x="200" y="92" fill="#fbbf24" font-family="monospace" font-size="10">move(x, y) от угла окна</text>
</svg>
```

Чтобы добавить кнопку `QPushButton` внутрь окна, передаём `self` вторым аргументом — это делает окно **родителем** кнопки:

```python
from PyQt6.QtWidgets import QApplication, QWidget, QPushButton


class Example(QWidget):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        self.setGeometry(300, 300, 300, 300)
        self.setWindowTitle('Вторая программа')

        # self вторым аргументом задаёт родительский виджет
        self.btn = QPushButton('Кнопка', self)
        self.btn.resize(100, 100)  # ширина и высота кнопки
        self.btn.move(100, 100)    # смещение от левого верхнего угла окна
```

:::callout{type="tip" title="Локальная переменная или self.btn?"}
- Если виджет нужен **только при создании** интерфейса (например, статичная подпись), хватит локальной переменной `lbl = QLabel(...)`.
- Если к виджету нужно **обращаться позже** из других методов (менять текст, читать ввод, красить), обязательно сохраняйте его в атрибут: `self.btn = ...`.
:::

Чтобы текст на кнопке не обрезался, можно не угадывать ширину вручную, а передать в `resize()` метод **`sizeHint()`** — Qt сам посчитает оптимальный размер под текст:

```python
self.btn.resize(self.btn.sizeHint())
```

:::widget{id="qt-geometry-lab" height="540" title="Интерактивная лаборатория: координаты PyQt6, setGeometry, move и sizeHint"}
Подвигайте ползунки и посмотрите, как работают экранные координаты `(0, 0)`, смещение кнопки внутри родителя и авторазмер `sizeHint()`.
:::

---

## Сигналы и слоты {#sec-signals-slots}

В Qt механизм «Событие → Обработчик» реализован через **сигналы и слоты**:
- **Сигнал (Signal)** — «радиопередача», которую объект излучает при изменении состояния (клик, ввод текста, закрытие). Объекту всё равно, слушает ли его кто-нибудь.
- **Слот (Slot)** — обычная функция или метод, настроенный на эту «волну».

| Понятие Qt | Аналогия с радио | В коде PyQt6 |
| :--- | :--- | :--- |
| Сигнал (`Signal`) | Трансляция радиостанции | `self.btn.clicked` |
| Слот (`Slot`) | Радиоприёмник | `self.hello` |
| Соединение (`Connect`) | Настройка на нужную частоту | `self.btn.clicked.connect(self.hello)` |

### Свойства системы сигналов и слотов
- К одному сигналу можно подключить **несколько слотов** (и даже один и тот же слот дважды — он вызовется дважды).
- Несколько разных сигналов могут вести к **одному слоту**.
- Сигнал можно подключить даже к **другому сигналу**.

```python
import sys
from PyQt6.QtWidgets import QApplication, QWidget, QPushButton


class Example(QWidget):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        self.setGeometry(300, 300, 300, 300)
        self.setWindowTitle('Счётчик нажатий')

        self.btn = QPushButton('0', self)
        self.btn.resize(100, 100)
        self.btn.move(100, 100)
        self.btn.clicked.connect(self.count)

    def count(self):
        # Простой пример: читаем текст кнопки и увеличиваем на 1
        current = int(self.btn.text())
        self.btn.setText(f"{current + 1}")
```

:::callout{type="danger" title="Самая частая ошибка: круглые скобки в connect()"}
Никогда не пишите `self.btn.clicked.connect(self.hello())`! Круглые скобки вызывают метод **сразу при запуске**, а в `.connect()` передаётся `None`, что вызывает ошибку `TypeError`. Правильно передавать **ссылку на метод без скобок**: `self.btn.clicked.connect(self.hello)`.
:::

:::widget{id="qt-signals-lab" height="530" title="Интерактивный симулятор: сигналы, ловушка со скобками, textChanged и sender()"}
Проверьте на практике разницу между `connect(self.count)` и `connect(self.count())`, ввод в реальном времени и определение кнопки через `sender()`.
:::

---

## Отображение и ввод: QLabel, QLCDNumber и QLineEdit {#sec-display-input}

Хранить счётчик внутри текста самой кнопки удобно только в микро-примерах. Для текста, чисел и ввода данных есть специализированные виджеты:

| Виджет | Назначение | Как записать данные | Как прочитать данные | Ключевой сигнал |
| :--- | :--- | :--- | :--- | :--- |
| **`QLabel`** | Нередактируемая надпись (или картинка) | `.setText("...")` | `.text()` | — |
| **`QLCDNumber`** | Ретро-дисплей калькулятора | `.display(число_или_строка)` | `.value()` / `.intValue()` | — |
| **`QLineEdit`** | Однострочное поле ввода | `.setText("...")` | `.text()` | `textChanged(str)` |

:::callout{type="info" title="Что умеет показывать QLCDNumber?"}
Помимо цифр, `QLCDNumber` умеет отображать некоторые буквы и знаки: `O` (как 0), `S` (как 5), `g` (как 9), `-`, `.`, `A, B, C, D, E, F, h, H, L, o, P, r, u, U, Y`, пробел — можно вывести слова вроде `Error` или `Help`.
:::

### Пример 1: Счётчик на `QLabel` + `QLCDNumber`

```python
import sys
from PyQt6.QtWidgets import QApplication, QWidget, QPushButton, QLCDNumber, QLabel


class Example(QWidget):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        self.setGeometry(300, 300, 400, 400)
        self.setWindowTitle('Пятая программа')

        self.btn = QPushButton('Кнопка', self)
        self.btn.resize(self.btn.sizeHint())
        self.btn.move(100, 150)
        self.btn.clicked.connect(self.inc_click)

        self.label = QLabel("Количество нажатий на кнопку", self)
        self.label.move(80, 30)

        self.lcd_count = QLCDNumber(self)
        self.lcd_count.move(110, 80)

        self.count = 0  # данные храним в атрибуте, а не в тексте виджета

    def inc_click(self):
        self.count += 1
        self.lcd_count.display(self.count)
```

### Пример 2: Ввод текста по кнопке и в реальном времени (`textChanged`)

Сигнал `textChanged` срабатывает при **каждом** изменении поля `QLineEdit` и автоматически передаёт новую строку первым аргументом в слот:

```python
import sys
from PyQt6.QtWidgets import QApplication, QWidget, QLabel, QLineEdit


class LiveGreeter(QWidget):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        self.setGeometry(300, 300, 400, 200)
        self.setWindowTitle('Живое приветствие')

        self.label = QLabel('Привет, ...', self)
        self.label.move(40, 30)
        self.label.resize(300, 30)

        self.name_input = QLineEdit(self)
        self.name_input.move(40, 80)
        self.name_input.textChanged.connect(self.update_greeting)

    def update_greeting(self, text):
        if text.strip():
            self.label.setText(f"Привет, {text}!")
        else:
            self.label.setText("Привет, ... напиши уже своё имя!")
```

---

## Кто послал сигнал: `self.sender()` {#sec-sender}

Если несколько однотипных кнопок (например, клавиши калькулятора) подключены к одному и тому же слоту, узнать, какая именно кнопка вызвала метод, можно через **`self.sender()`**:

```python
class Example(QWidget):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        self.setGeometry(300, 300, 300, 200)
        self.setWindowTitle('Кто отправил сигнал')

        self.button_1 = QPushButton("Кнопка 1", self)
        self.button_1.move(90, 40)
        self.button_1.clicked.connect(self.run)

        self.button_2 = QPushButton("Кнопка 2", self)
        self.button_2.move(90, 80)
        self.button_2.clicked.connect(self.run)

        self.label = QLabel("Пока никто не отправлял", self)
        self.label.move(50, 120)

    def run(self):
        clicked_button = self.sender()
        self.label.setText(clicked_button.text())
```

:::callout{type="tip" title="Когда использовать sender(), а когда нет"}
Используйте `sender()`, когда логика кнопок почти одинакова и различается только их текстом или параметром. Если кнопки выполняют принципиально разные задачи (например, «Открыть» и «Удалить»), пишите для каждой отдельный понятный слот.
:::

---

## Многооконные приложения {#sec-multiwin}

В реальных программах помимо главного окна есть окна настроек, ввода данных и «О программе».

### `QWidget` vs `QMainWindow`

| Класс | Особенности | Когда использовать |
| :--- | :--- | :--- |
| **`QWidget`** | Чистое «голое» окно (стены без мебели) | Дочерние окна, формы, диалоги, базовые компоненты |
| **`QMainWindow`** | Окно с каркасом: встроенная строка меню (`QMenuBar`), тулбар, статус-бар (`QStatusBar`) и центральный виджет | Главное окно приложения |

### Передача данных туда и обратно между окнами

```python
import sys
from PyQt6.QtWidgets import (
    QApplication, QWidget, QPushButton, QMainWindow, QLabel, QLineEdit
)


class MainForm(QMainWindow):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        self.setGeometry(300, 300, 350, 200)
        self.setWindowTitle('Главная штаб-квартира')

        self.greeting = QLabel('Имя пока не введено...', self)
        self.greeting.move(20, 20)
        self.greeting.resize(310, 30)

        self.btn = QPushButton('Открыть форму ввода', self)
        self.btn.move(20, 70)
        self.btn.resize(self.btn.sizeHint())
        self.btn.clicked.connect(self.open_input_form)

    def open_input_form(self):
        # Сохраняем в self.input_form! Локальную переменную удалит сборщик мусора.
        self.input_form = InputForm(self)
        self.input_form.show()

    def receive_name(self, name):
        self.greeting.setText(f'Привет, {name}!')


class InputForm(QWidget):
    def __init__(self, parent_form):
        super().__init__()
        self.parent_form = parent_form
        self.initUI()

    def initUI(self):
        self.setGeometry(400, 400, 250, 120)
        self.setWindowTitle('Как вас зовут?')

        self.name_label = QLabel('Имя:', self)
        self.name_label.move(20, 20)

        self.name_input = QLineEdit(self)
        self.name_input.move(70, 20)

        self.ok_btn = QPushButton('OK', self)
        self.ok_btn.move(80, 60)
        self.ok_btn.clicked.connect(self.submit)

    def submit(self):
        name = self.name_input.text().strip()
        if name:
            self.parent_form.receive_name(name)
            self.close()
```

:::callout{type="danger" title="Почему второе окно «мигает и исчезает»?"}
Если написать `form = InputForm(self)` вместо `self.form = InputForm(self)`, локальная переменная `form` уничтожится сразу после завершения метода `open_input_form()`, и сборщик мусора Python тут же закроет окно! Всегда сохраняйте открываемые окна в `self.*`.
:::

Полезные приёмы управления окнами:
- `self.hide()` — скрыть окно (без уничтожения), `self.show()` — показать снова.
- `self.close()` — закрыть окно.
- `self.setEnabled(False)` — заблокировать взаимодействие с формой на время работы дочернего окна.
- **High-DPI экраны:** в старых версиях PyQt5 для чёткого масштабирования применяли атрибуты `AA_EnableHighDpiScaling` и `AA_UseHighDpiPixmaps`. В **PyQt6** High-DPI масштабирование уже включено по умолчанию (эти атрибуты удалены, поэтому в совместимом коде их проверяют через `hasattr(QtCore.Qt, ...)`).

---

## Итоговая шпаргалка {#sec-cheatsheet}

| Класс / Метод | Зачем нужен |
| :--- | :--- |
| `QApplication(sys.argv)` / `app.exec()` | Связь с ОС и главный цикл событий |
| `QWidget` / `QMainWindow` | Базовое окно / главное окно с меню и статус-баром |
| `setGeometry(x, y, w, h)` | Позиция и размеры окна |
| `move(x, y)` / `resize(w, h)` | Позиция и размеры дочернего виджета |
| `sizeHint()` / `adjustSize()` | Рекомендуемый размер виджета по содержимому |
| `QPushButton` + `.clicked.connect(fn)` | Кнопка и подписка слота на нажатие |
| `QLabel` / `QLCDNumber` | Вывод текста и цифрового табло (`.display()`) |
| `QLineEdit` + `textChanged` | Однострочный ввод и реакция на каждую букву |
| `self.sender()` | Определение виджета, который отправил сигнал |
