---
id: qt-05
module: PyQt6
order: 5
title: "Таблицы (QTableWidget и QTableView), вкладки и стеки"
subtitle: "Работа с CSV-данными, архитектура Model/View + Proxy и организация многостраничного UI"
slug: "pyqt6-tables-tabs-stack"
anchors:
  - id: "sec-table-choice"
    label: "QTableWidget vs QTableView"
  - id: "sec-tablewidget"
    label: "Быстрый путь: QTableWidget и CSV"
  - id: "sec-model-view"
    label: "Продвинутый путь: QAbstractTableModel + Proxy"
  - id: "sec-tabs-stack"
    label: "Организация UI: QTabWidget и QStackedWidget"
widgets:
  - "qt-tabs-stack-lab"
---

# Таблицы (`QTableWidget` и `QTableView`), вкладки и стеки

---

## `QTableWidget` vs `QTableView` {#sec-table-choice}

| Подход | Как устроен | Плюсы | Когда выбирать |
| :--- | :--- | :--- | :--- |
| **`QTableWidget`** | «Таблица с батарейкой»: хранит ячейки `QTableWidgetItem` прямо внутри себя | Быстрый старт, просто добавлять и красить ячейки | Небольшие таблицы и учебные проекты |
| **`QTableView` + `QAbstractTableModel`** | Разделяет данные (**Model**) и экран (**View**); фильтрация через `QSortFilterProxyModel` | Не дублирует данные, мгновенно фильтрует и сортирует тысячи строк | Промышленные приложения, БД, большие CSV |

---

## Быстрый путь: `QTableWidget` и CSV {#sec-tablewidget}

В `QTableWidget` ячейки хранят не сырые строки и числа, а объекты **`QTableWidgetItem`**. Перед заполнением нужно задать количество строк и столбцов:

```python
import csv
from PyQt6.QtCore import Qt
from PyQt6.QtGui import QColor
from PyQt6.QtWidgets import (
    QApplication, QMainWindow, QWidget, QVBoxLayout,
    QTableWidget, QTableWidgetItem, QPushButton, QFileDialog, QHeaderView
)


class QuickCSV(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("CSV → QTableWidget")
        self.table = QTableWidget()
        self.table.setSortingEnabled(True)  # сортировка по клику на заголовок

        open_btn = QPushButton("Открыть CSV...")
        save_btn = QPushButton("Сохранить как CSV...")
        open_btn.clicked.connect(self.open_csv)
        save_btn.clicked.connect(self.save_csv)

        central = QWidget()
        lay = QVBoxLayout(central)
        lay.addWidget(self.table)
        lay.addWidget(open_btn)
        lay.addWidget(save_btn)
        self.setCentralWidget(central)

    def open_csv(self):
        path, _ = QFileDialog.getOpenFileName(
            self, "Открыть CSV", "", "CSV files (*.csv);;All files (*)"
        )
        if not path:
            return
        with open(path, newline='', encoding="utf-8") as f:
            rows = list(csv.reader(f))
        if not rows:
            return

        self.table.clear()
        self.table.setRowCount(len(rows) - 1)
        self.table.setColumnCount(len(rows[0]))
        self.table.setHorizontalHeaderLabels(rows[0])

        for r, row in enumerate(rows[1:]):
            for c, val in enumerate(row):
                item = QTableWidgetItem(val)
                if val.isdigit():
                    item.setTextAlignment(
                        Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignVCenter
                    )
                if val == 'true':
                    item.setBackground(QColor("#14532d"))
                elif val == 'false':
                    item.setBackground(QColor("#7f1d1d"))
                self.table.setItem(r, c, item)

        header = self.table.horizontalHeader()
        header.setSectionResizeMode(QHeaderView.ResizeMode.ResizeToContents)
        header.setStretchLastSection(True)

    def save_csv(self):
        path, _ = QFileDialog.getSaveFileName(
            self, "Сохранить как", "", "CSV files (*.csv);;All files (*)"
        )
        if not path:
            return
        with open(path, "w", newline='', encoding="utf-8") as f:
            writer = csv.writer(f)
            headers = [
                self.table.horizontalHeaderItem(i).text()
                for i in range(self.table.columnCount())
            ]
            writer.writerow(headers)
            for r in range(self.table.rowCount()):
                row = [
                    "" if (it := self.table.item(r, c)) is None else it.text()
                    for c in range(self.table.columnCount())
                ]
                writer.writerow(row)
```

:::callout{type="warning" title="Почему у QTableWidgetItem не работает setStyleSheet?"}
`QTableWidgetItem` — это **не виджет** (он не наследуется от `QWidget`). Чтобы покрасить отдельную ячейку, используйте `.setBackground(QColor(...))` и `.setForeground(QColor(...))` (передача голого `int` в PyQt6 вызовет `TypeError`).
:::

---

## Продвинутый путь: `QAbstractTableModel` + `QSortFilterProxyModel` {#sec-model-view}

В промышленных проектах данные отделяют от интерфейса:

```mermaid
flowchart LR
    M["CsvTableModel (источник правды: _headers, _rows)"] -->|"setSourceModel()"| P["QSortFilterProxyModel (сортировка и фильтр без копирования)"]
    P -->|"setModel()"| V["QTableView (только отображает и редактирует)"]
```

### Ключевые методы своей модели (`QAbstractTableModel`)

| Метод модели | За что отвечает |
| :--- | :--- |
| **`rowCount` / `columnCount`** | Сообщают `QTableView` размер таблицы |
| **`data(index, role)`** | Возвращает значение ячейки для конкретной роли (`DisplayRole` — показать, `EditRole` — редактировать) |
| **`headerData(section, orientation, role)`** | Подписи горизонтальных и вертикальных заголовков |
| **`flags(index)`** | Разрешения для ячейки (`ItemIsSelectable \| ItemIsEnabled \| ItemIsEditable`) |
| **`setData(index, value, role)`** | Сохраняет отредактированное значение и отправляет сигнал `dataChanged.emit(...)` |
| **`beginResetModel()` / `endResetModel()`** | Сигналят таблице, что массив данных полностью перезагружен |

```python
from PyQt6.QtCore import Qt, QAbstractTableModel, QVariant, QSortFilterProxyModel, QModelIndex


class CsvTableModel(QAbstractTableModel):
    def __init__(self, headers=None, rows=None, parent=None):
        super().__init__(parent)
        self._headers = headers or []
        self._rows = rows or []

    def rowCount(self, parent=None):
        return len(self._rows)

    def columnCount(self, parent=None):
        return len(self._headers)

    def data(self, index, role=Qt.ItemDataRole.DisplayRole):
        if not index.isValid():
            return QVariant()
        if role in (Qt.ItemDataRole.DisplayRole, Qt.ItemDataRole.EditRole):
            return self._rows[index.row()][index.column()]
        return QVariant()

    def headerData(self, section, orientation, role=Qt.ItemDataRole.DisplayRole):
        if role != Qt.ItemDataRole.DisplayRole:
            return QVariant()
        if orientation == Qt.Orientation.Horizontal and 0 <= section < len(self._headers):
            return self._headers[section]
        return section + 1

    def flags(self, index):
        if not index.isValid():
            return Qt.ItemFlag.ItemIsEnabled
        return (
            Qt.ItemFlag.ItemIsSelectable
            | Qt.ItemFlag.ItemIsEnabled
            | Qt.ItemFlag.ItemIsEditable
        )

    def setData(self, index, value, role=Qt.ItemDataRole.EditRole):
        if role == Qt.ItemDataRole.EditRole and index.isValid():
            self._rows[index.row()][index.column()] = str(value)
            self.dataChanged.emit(index, index, [role])
            return True
        return False
```

Чтобы подключить живой поиск по всем столбцам через `QLineEdit` и прокси-модель:

```python
self.model = CsvTableModel()
self.proxy = QSortFilterProxyModel(self)
self.proxy.setSourceModel(self.model)
self.proxy.setFilterCaseSensitivity(Qt.CaseSensitivity.CaseInsensitive)
self.proxy.setFilterKeyColumn(-1)  # искать сразу во всех столбцах

self.table.setModel(self.proxy)
self.table.setSortingEnabled(True)
self.search.textChanged.connect(self.proxy.setFilterFixedString)
```

:::callout{type="tip" title="Сохранение при активном фильтре (mapToSource)"}
Когда таблица отфильтрована или отсортирована через `QSortFilterProxyModel`, индекс строки `r` в `proxy` не совпадает с индексом строки в `model`. Чтобы взять исходную строку с учётом фильтра, используйте `src_row = self.proxy.mapToSource(self.proxy.index(r, 0)).row()`.
:::

---

## Организация UI: `QTabWidget` и `QStackedWidget` {#sec-tabs-stack}

Когда в одном окне нужно разместить разные экраны (таблица, графики, настройки или шаги мастера установки), используют два контейнера:

| Виджет | Аналогия | Кто переключает страницы | Когда применять |
| :--- | :--- | :--- | :--- |
| **`QTabWidget`** | Папки с ярлыками (вкладки браузера) | **Пользователь** кликает по вкладкам сверху (`addTab`) | Независимые разделы одного приложения |
| **`QStackedWidget`** | Стопка листов бумаги (виден только верхний) | **Программа** вызывает `setCurrentIndex(i)` | Пошаговые мастера (wizard), смена экранов меню/игры |

```python
# Пример QTabWidget
self.tabs = QTabWidget()
self.tabs.addTab(self.tab_table, "📊 Данные")
self.tabs.addTab(self.tab_chart, "📈 Графики")
self.setCentralWidget(self.tabs)

# Пример QStackedWidget
self.stack = QStackedWidget()
self.stack.addWidget(self.page1)  # индекс 0
self.stack.addWidget(self.page2)  # индекс 1
self.btn_next.clicked.connect(lambda: self.stack.setCurrentIndex(1))
```

:::widget{id="qt-tabs-stack-lab" height="500" title="Интерактивная лаборатория: QTabWidget, QStackedWidget и фильтр QTableView"}
Попереключайте вкладки, пошагайте по страницам QStackedWidget и проверьте живую фильтрацию таблицы через QSortFilterProxyModel.
:::
