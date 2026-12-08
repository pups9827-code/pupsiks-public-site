---
id: qt-03
module: PyQt6
order: 3
title: "Диалоги, работа с изображениями, QPainter и L-системы"
subtitle: "Показ картинок, системные диалоги, рисование на форме и фрактальная графика"
slug: "pyqt6-dialogs-images-painter"
anchors:
  - id: "sec-pixmap"
    label: "Изображения: QPixmap + QLabel"
  - id: "sec-filedialog"
    label: "Выбор файлов и папок: QFileDialog"
  - id: "sec-input-dialogs"
    label: "QInputDialog, QColorDialog, QFontDialog и QMessageBox"
  - id: "sec-painter"
    label: "Рисование на виджетах: QPainter и paintEvent"
  - id: "sec-lsystem"
    label: "L-системы и фракталы"
widgets:
  - "qt-painter-lsystem-lab"
---

# Диалоги, работа с изображениями, `QPainter` и L-системы

---

## Изображения: `QPixmap` + `QLabel` {#sec-pixmap}

В PyQt6 показ картинки разделён на два объекта:
- **`QPixmap`** — хранит изображение в памяти (как «холст» или «холодильник»). Сам по себе ничего на экране не рисует.
- **`QLabel`** — виджет-«витрина», на который мы кладём `QPixmap` через `.setPixmap()`.

```python
import sys
from PyQt6.QtCore import Qt
from PyQt6.QtGui import QPixmap
from PyQt6.QtWidgets import QApplication, QLabel, QMainWindow

SCREEN_SIZE = [400, 400]


class ScaledImageExample(QMainWindow):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        # Распаковка списка в аргументы — удобно, если размер используется в нескольких местах
        self.setGeometry(400, 400, *SCREEN_SIZE)
        self.setWindowTitle('Масштабирование картинки')

        # Если файл не найден, QPixmap просто окажется пустым (без исключения!)
        self.pixmap = QPixmap('orig.jpg')

        self.image = QLabel(self)
        self.image.move(25, 25)
        self.image.resize(350, 350)

        # KeepAspectRatio сохраняет пропорции, SmoothTransformation сглаживает края
        scaled = self.pixmap.scaled(
            350,
            350,
            Qt.AspectRatioMode.KeepAspectRatio,
            Qt.TransformationMode.SmoothTransformation,
        )
        self.image.setPixmap(scaled)


if __name__ == '__main__':
    app = QApplication(sys.argv)
    ex = ScaledImageExample()
    ex.show()
    sys.exit(app.exec())
```

:::callout{type="tip" title="Масштабирование по одной стороне"}
Если известна только нужная ширина или высота, используйте `.scaledToWidth(width)` или `.scaledToHeight(height)` — вторую сторону Qt вычислит пропорционально.
:::

---

## Выбор файлов и папок: `QFileDialog` {#sec-filedialog}

Чтобы не зашивать пути в код и не заставлять пользователя печатать длинный путь руками, используют системный (нативный) диалог `QFileDialog`:

| Метод `QFileDialog` | Что делает | Что возвращает |
| :--- | :--- | :--- |
| **`getOpenFileName(parent, title, dir, filter)`** | Выбор одного файла для открытия | Кортеж `(путь, выбранный_фильтр)` |
| **`getOpenFileNames(parent, title, dir, filter)`** | Выбор нескольких файлов сразу | Кортеж `(список_путей, выбранный_фильтр)` |
| **`getSaveFileName(parent, title, dir, filter)`** | Диалог сохранения файла | Кортеж `(путь, выбранный_фильтр)` |
| **`getExistingDirectory(parent, title, dir)`** | Выбор папки | Строка с путём (или `""` при отмене) |

Разные фильтры разделяются **двойной точкой с запятой `;;`**.

```python
from PyQt6.QtWidgets import QFileDialog

# Открытие одного файла
fname, _ = QFileDialog.getOpenFileName(
    self,
    'Выбрать картинку',
    '',
    'Картинка (*.jpg);;Картинка (*.png);;Все файлы (*)',
)
if fname:
    self.pixmap = QPixmap(fname)

# Открытие нескольких файлов
files, _ = QFileDialog.getOpenFileNames(
    self, 'Выберите файлы', '', 'Картинки (*.jpg *.png);;Все файлы (*)'
)

# Сохранение файла (обязательно распаковываем кортеж!)
save_path, _ = QFileDialog.getSaveFileName(
    self, 'Сохранить картинку', 'my_picture.png', 'PNG (*.png);;JPEG (*.jpg *.jpeg);;Все файлы (*)'
)
if save_path:
    self.pixmap.save(save_path)

# Выбор директории
folder = QFileDialog.getExistingDirectory(self, 'Выбрать папку с картинками', '')
```

:::callout{type="danger" title="Не забудьте распаковать кортеж из getOpenFileName / getSaveFileName!"}
Функции `getOpenFileName` и `getSaveFileName` возвращают **кортеж из двух строк** `('', '')` даже при нажатии «Отмена», а не пустую строку! Если забыть `fname, _ = ...` или `[0]`, проверка `if fname:` всегда будет истинной, а `.save(fname)` упадёт.
:::

---

## `QInputDialog`, `QColorDialog`, `QFontDialog` и `QMessageBox` {#sec-input-dialogs}

### 1. Диалоги ввода данных: `QInputDialog`

| Метод | Для чего | Основные параметры | Возвращает |
| :--- | :--- | :--- | :--- |
| **`getText`** | Ввод одной строки | `(self, title, label)` | `(text, ok_pressed)` |
| **`getInt`** | Целое число | `(self, title, label, value, min, max, step)` | `(num, ok_pressed)` |
| **`getDouble`** | Дробное число | `(self, title, label, value, min, max, decimals)` | `(num, ok_pressed)` |
| **`getItem`** | Выбор из списка | `(self, title, label, items, current_idx, editable)` | `(item, ok_pressed)` |

```python
name, ok = QInputDialog.getText(self, 'Знакомство', 'Как тебя зовут?')
age, ok = QInputDialog.getInt(self, 'Возраст', 'Сколько тебе лет?', 18, 0, 150, 1)
rating, ok = QInputDialog.getDouble(self, 'Оценка', 'Оценка (0.0 - 10.0):', 8.5, 0.0, 10.0, 1)
country, ok = QInputDialog.getItem(
    self, 'Страна', 'Выбери страну:', ('Россия', 'Германия', 'Япония'), 0, False
)
```

### 2. Выбор цвета: `QColorDialog` и объект `QColor`

```python
color = QColorDialog.getColor()
if color.isValid():  # False, если пользователь нажал «Отмена»
    # Автоматически подбираем контрастный цвет текста по яркости фона
    text_color = "white" if color.lightness() < 128 else "black"
    self.color_btn.setStyleSheet(
        f'background-color: {color.name()}; color: {text_color};'
    )
```

Полезные методы `QColor`: `.name()` (`'#rrggbb'`), `.red()`, `.green()`, `.blue()` (`0–255`), `.hue()`, `.saturation()`, `.lightness()`, `.alpha()` (прозрачность `0–255`).

### 3. Выбор шрифта: `QFontDialog` и объект `QFont`

```python
font, ok_pressed = QFontDialog.getFont(self.label.font(), self)
if ok_pressed:
    self.label.setFont(font)
    # Доступные свойства: font.family(), font.pointSize(), font.bold(), font.italic()
```

### 4. Сообщения и подтверждения: `QMessageBox`

| Метод | Иконка и назначение | Когда применять |
| :--- | :--- | :--- |
| **`QMessageBox.information(...)`** | ℹ️ Информация | Уведомление об успешном действии |
| **`QMessageBox.warning(...)`** | ⚠️ Предупреждение | Некритичная проблема (например, несохранённые данные) |
| **`QMessageBox.critical(...)`** | 🚨 Критическая ошибка | Сбой открытия файла, ошибка SQL |
| **`QMessageBox.question(...)`** | ❓ Вопрос с кнопками | Подтверждение удаления или опасного действия |

```python
answer = QMessageBox.question(
    self,
    'Подтверждение',
    'Удалить файл навсегда?',
    QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No,
    QMessageBox.StandardButton.No,  # кнопка по умолчанию
)
if answer == QMessageBox.StandardButton.Yes:
    print('Удаляем...')
```

---

## Рисование на виджетах: `QPainter` и `paintEvent` {#sec-painter}

В PyQt6 рисовать прямо на виджете можно **только внутри специального метода `paintEvent(self, event)`**, который Qt вызывает автоматически при создании окна, изменении размера или после вызова **`self.update()`**.

### Кисть (`QBrush`) vs Карандаш (`QPen`)

| Инструмент | За что отвечает | Основные методы рисования `QPainter` |
| :--- | :--- | :--- |
| **`qp.setPen(QPen(...))`** | Цвет, толщина и стиль **контура / линий** | `drawLine(x1, y1, x2, y2)`, `drawArc(...)` |
| **`qp.setBrush(QColor(...))`** | Цвет **заливки** внутри замкнутых фигур | `drawRect(x, y, w, h)`, `drawEllipse(x, y, w, h)`, `drawPolygon(...)`, `drawText(...)` |

### Рисование по нажатию кнопки через `.update()`

```python
import sys
from PyQt6.QtGui import QPainter, QColor
from PyQt6.QtWidgets import QWidget, QApplication, QPushButton


class ConditionalPainter(QWidget):
    def __init__(self):
        super().__init__()
        self.initUI()

    def initUI(self):
        self.setGeometry(300, 300, 200, 200)
        self.setWindowTitle('Рисуем по требованию')
        self.btn = QPushButton('Нарисовать флаг!', self)
        self.btn.move(40, 155)
        self.btn.resize(120, 30)
        self.btn.clicked.connect(self.trigger_paint)
        self.do_paint = False

    def trigger_paint(self):
        self.do_paint = True
        # Ставит перерисовку в очередь событий Qt (не рисуем прямо здесь!)
        self.update()

    def paintEvent(self, event):
        if self.do_paint:
            qp = QPainter()
            qp.begin(self)
            self.draw_flag(qp)
            qp.end()
            self.do_paint = False

    def draw_flag(self, qp):
        qp.setBrush(QColor(255, 255, 255))
        qp.drawRect(30, 30, 120, 30)
        qp.setBrush(QColor(0, 57, 166))
        qp.drawRect(30, 60, 120, 30)
        qp.setBrush(QColor(213, 43, 30))
        qp.drawRect(30, 90, 120, 30)
```

### Перевод математических координат в экранные (звезда)

В математике ось `Y` направлена вверх, а в окне PyQt — вниз. При построении геометрических фигур (например, пятиконечной звезды по окружности) удобно написать функции перевода `xs(x)` и `ys(y)`:

```python
from math import cos, pi, sin
from PyQt6.QtCore import Qt
from PyQt6.QtGui import QPainter, QPen

SCREEN_SIZE = [500, 500]
SIDE_LENGTH = 200
SIDES_COUNT = 5


def xs(x):
    return x + SCREEN_SIZE[0] // 2


def ys(y):
    return SCREEN_SIZE[1] // 2 - y


def draw_star(qp):
    nodes = [
        (SIDE_LENGTH * cos(i * 2 * pi / SIDES_COUNT),
         SIDE_LENGTH * sin(i * 2 * pi / SIDES_COUNT))
        for i in range(SIDES_COUNT)
    ]
    nodes2 = [(int(xs(n[0])), int(ys(n[1]))) for n in nodes]

    # Внешний пятиугольник
    for i in range(-1, len(nodes2) - 1):
        qp.drawLine(*nodes2[i], *nodes2[i + 1])

    # Красная звезда (соединяем вершины через одну)
    qp.setPen(QPen(Qt.GlobalColor.red, 2))
    for i in range(-2, len(nodes2) - 2):
        qp.drawLine(*nodes2[i], *nodes2[i + 2])
```

---

## L-системы и фракталы {#sec-lsystem}

**L-система** (система Линденмайера, 1968) строит сложные ветвящиеся фигуры и фракталы за два этапа:
1. **Генерация L-строки:** берём начальную строку (**аксиому**) и заданное число шагов заменяем в ней символы по правилам (**теоремам**).
2. **Отрисовка черепашкой:** идём по символам получившейся строки и выполняем команды карандаша.

| Символ | Действие художника-карандаша |
| :--- | :--- |
| `F` | Нарисовать отрезок длиной шага `l` и переместиться вперёд |
| `f` | Переместиться вперёд **без рисования** |
| `+` | Повернуться на угол $\varphi$ по часовой стрелке |
| `-` | Повернуться на угол $\varphi$ против часовой стрелки |
| `[` | Сохранить текущие координаты и угол в стек (начало ветки) |
| `]` | Вернуться к последнему сохранённому состоянию из стека |
| `\|` | Развернуться на $180^\circ$ |

### Математические формулы шага и поворота

Если карандаш находится в точке $(x_0, y_0)$, угол равен $\alpha$, а длина шага — $l$, то новые координаты вычисляются так:

- **В радианах:**
  $$x_1 = x_0 + l \cdot \cos(\alpha), \qquad y_1 = y_0 + l \cdot \sin(\alpha)$$
- **В градусах** (переводим через `math.radians(alpha)`):
  $$x_1 = x_0 + l \cdot \cos\left(\frac{\alpha \cdot \pi}{180}\right), \qquad y_1 = y_0 + l \cdot \sin\left(\frac{\alpha \cdot \pi}{180}\right)$$
- **Обновление угла:** `alpha = (alpha + phi) % 360`

:::callout{type="info" title="Кривая Коха vs Кривая Гильберта"}
- **Кривая Коха:** аксиома `F`, угол $60^\circ$, теорема `F -> F-F++F-F`.
- **Кривая Гильберта:** аксиома `X`, угол $90^\circ$, теоремы `X -> -YF+XFX+FY-`, `Y -> +XF-YFY-FX+`. Символы `X` и `Y` участвуют только в разрастании строки, а при рисовании игнорируются!
:::

:::widget{id="qt-painter-lsystem-lab" height="560" title="Интерактивная лаборатория: QPainter (Pen vs Brush) и симулятор L-систем"}
Поэкспериментируйте с примитивами QPainter и посмотрите шаг за шагом, как растёт L-строка и рисуется кривая Коха, Гильберта и фрактальное дерево.
:::
