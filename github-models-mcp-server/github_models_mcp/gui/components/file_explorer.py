#!/usr/bin/env python3
"""
File Explorer Component
Компонент проводника файлов
"""

import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import customtkinter as ctk
import os
import shutil
from pathlib import Path
from typing import Optional, Callable, List, Dict, Any
import mimetypes
import subprocess
import logging


class FileExplorer:
    """Проводник файлов для GUI."""

    def __init__(self, parent_frame: ctk.CTkFrame, on_file_select: Optional[Callable] = None):
        """
        Инициализация проводника файлов.

        Args:
            parent_frame: Родительский фрейм
            on_file_select: Колбэк для выбора файла
        """
        self.parent_frame = parent_frame
        self.on_file_select = on_file_select
        self.current_path = Path.cwd()
        self.tree = None
        self.path_var = tk.StringVar(value=str(self.current_path))

        # История навигации
        self.history = [self.current_path]
        self.history_index = 0

        # Фильтры файлов
        self.show_hidden = tk.BooleanVar(value=False)
        self.file_filter = tk.StringVar(value="*")

        self.logger = logging.getLogger(__name__)
        self.create_interface()
        self.refresh_tree()

    def create_interface(self):
        """Создание интерфейса проводника."""
        # Основной фрейм
        self.main_frame = ctk.CTkFrame(self.parent_frame)
        self.main_frame.pack(fill="both", expand=True, padx=5, pady=5)

        # Панель навигации
        self.create_navigation_panel()

        # Панель инструментов
        self.create_toolbar()

        # Дерево файлов
        self.create_file_tree()

        # Контекстное меню
        self.create_context_menu()

    def create_navigation_panel(self):
        """Создание панели навигации."""
        nav_frame = ctk.CTkFrame(self.main_frame)
        nav_frame.pack(fill="x", padx=5, pady=5)

        # Кнопки навигации
        nav_buttons_frame = ctk.CTkFrame(nav_frame)
        nav_buttons_frame.pack(side="left", padx=5, pady=5)

        # Назад
        self.back_btn = ctk.CTkButton(
            nav_buttons_frame,
            text="←",
            command=self.go_back,
            width=30,
            height=30
        )
        self.back_btn.pack(side="left", padx=2)

        # Вперед
        self.forward_btn = ctk.CTkButton(
            nav_buttons_frame,
            text="→",
            command=self.go_forward,
            width=30,
            height=30
        )
        self.forward_btn.pack(side="left", padx=2)

        # Вверх
        self.up_btn = ctk.CTkButton(
            nav_buttons_frame,
            text="↑",
            command=self.go_up,
            width=30,
            height=30
        )
        self.up_btn.pack(side="left", padx=2)

        # Домой
        self.home_btn = ctk.CTkButton(
            nav_buttons_frame,
            text="🏠",
            command=self.go_home,
            width=30,
            height=30
        )
        self.home_btn.pack(side="left", padx=2)

        # Поле пути
        path_frame = ctk.CTkFrame(nav_frame)
        path_frame.pack(side="left", fill="x", expand=True, padx=5, pady=5)

        self.path_entry = ctk.CTkEntry(
            path_frame,
            textvariable=self.path_var,
            height=30
        )
        self.path_entry.pack(fill="x", padx=5, pady=2)
        self.path_entry.bind("<Return>", self.navigate_to_path)

        # Кнопка обновления
        refresh_btn = ctk.CTkButton(
            nav_frame,
            text="🔄",
            command=self.refresh_tree,
            width=30,
            height=30
        )
        refresh_btn.pack(side="right", padx=5, pady=5)

    def create_toolbar(self):
        """Создание панели инструментов."""
        toolbar_frame = ctk.CTkFrame(self.main_frame)
        toolbar_frame.pack(fill="x", padx=5, pady=2)

        # Левая группа кнопок
        left_buttons_frame = ctk.CTkFrame(toolbar_frame)
        left_buttons_frame.pack(side="left", padx=5, pady=2)

        # Новая папка
        ctk.CTkButton(
            left_buttons_frame,
            text="+ Папка",
            command=self.create_folder,
            width=80,
            height=25
        ).pack(side="left", padx=2)

        # Новый файл
        ctk.CTkButton(
            left_buttons_frame,
            text="+ Файл",
            command=self.create_file,
            width=80,
            height=25
        ).pack(side="left", padx=2)

        # Правая группа - фильтры
        right_frame = ctk.CTkFrame(toolbar_frame)
        right_frame.pack(side="right", padx=5, pady=2)

        # Показать скрытые файлы
        ctk.CTkCheckBox(
            right_frame,
            text="Скрытые",
            variable=self.show_hidden,
            command=self.refresh_tree,
            width=80,
            height=25
        ).pack(side="right", padx=2)

        # Фильтр файлов
        filter_frame = ctk.CTkFrame(right_frame)
        filter_frame.pack(side="right", padx=2)

        ctk.CTkLabel(filter_frame, text="Фильтр:").pack(side="left", padx=2)
        filter_entry = ctk.CTkEntry(
            filter_frame,
            textvariable=self.file_filter,
            width=100,
            height=25
        )
        filter_entry.pack(side="left", padx=2)
        filter_entry.bind("<KeyRelease>", lambda e: self.refresh_tree())

    def create_file_tree(self):
        """Создание дерева файлов."""
        tree_frame = ctk.CTkFrame(self.main_frame)
        tree_frame.pack(fill="both", expand=True, padx=5, pady=5)

        # Стиль для Treeview
        style = ttk.Style()
        style.theme_use("default")

        # Настройка темной темы для дерева
        style.configure("Treeview",
                        background="#2b2b2b",
                        foreground="white",
                        fieldbackground="#2b2b2b",
                        borderwidth=0)
        style.configure("Treeview.Heading",
                        background="#1e1e1e",
                        foreground="white",
                        borderwidth=1)
        style.map("Treeview",
                  background=[('selected', '#0078d4')])

        # Создание дерева с прокруткой
        tree_container = tk.Frame(tree_frame, bg="#2b2b2b")
        tree_container.pack(fill="both", expand=True, padx=5, pady=5)

        # Вертикальная прокрутка
        v_scrollbar = ttk.Scrollbar(tree_container, orient="vertical")
        v_scrollbar.pack(side="right", fill="y")

        # Горизонтальная прокрутка
        h_scrollbar = ttk.Scrollbar(tree_container, orient="horizontal")
        h_scrollbar.pack(side="bottom", fill="x")

        # Дерево файлов
        self.tree = ttk.Treeview(
            tree_container,
            columns=("size", "modified", "type"),
            show="tree headings",
            yscrollcommand=v_scrollbar.set,
            xscrollcommand=h_scrollbar.set
        )

        # Настройка колонок
        self.tree.heading("#0", text="Имя")
        self.tree.heading("size", text="Размер")
        self.tree.heading("modified", text="Изменен")
        self.tree.heading("type", text="Тип")

        self.tree.column("#0", width=300)
        self.tree.column("size", width=100)
        self.tree.column("modified", width=150)
        self.tree.column("type", width=100)

        self.tree.pack(fill="both", expand=True)

        # Связывание прокрутки
        v_scrollbar.config(command=self.tree.yview)
        h_scrollbar.config(command=self.tree.xview)

        # События
        self.tree.bind("<Double-1>", self.on_double_click)
        self.tree.bind("<Button-3>", self.on_right_click)
        self.tree.bind("<<TreeviewSelect>>", self.on_select)

    def create_context_menu(self):
        """Создание контекстного меню."""
        self.context_menu = tk.Menu(self.tree, tearoff=0)
        self.context_menu.add_command(
            label="Открыть", command=self.open_selected)
        self.context_menu.add_command(
            label="Открыть в редакторе", command=self.open_in_editor)
        self.context_menu.add_separator()
        self.context_menu.add_command(
            label="Копировать", command=self.copy_selected)
        self.context_menu.add_command(
            label="Вырезать", command=self.cut_selected)
        self.context_menu.add_command(
            label="Вставить", command=self.paste_selected)
        self.context_menu.add_separator()
        self.context_menu.add_command(
            label="Переименовать", command=self.rename_selected)
        self.context_menu.add_command(
            label="Удалить", command=self.delete_selected)
        self.context_menu.add_separator()
        self.context_menu.add_command(
            label="Свойства", command=self.show_properties)

        # Буфер обмена
        self.clipboard = {"action": None, "path": None}

    def refresh_tree(self):
        """Обновление дерева файлов."""
        try:
            # Очистка дерева
            for item in self.tree.get_children():
                self.tree.delete(item)

            # Проверка существования пути
            if not self.current_path.exists():
                self.current_path = Path.cwd()
                self.path_var.set(str(self.current_path))

            # Получение списка файлов и папок
            items = []

            try:
                for item in self.current_path.iterdir():
                    # Фильтр скрытых файлов
                    if not self.show_hidden.get() and item.name.startswith('.'):
                        continue

                    # Фильтр по имени
                    filter_pattern = self.file_filter.get().lower()
                    if filter_pattern and filter_pattern != "*":
                        if filter_pattern not in item.name.lower():
                            continue

                    items.append(item)

            except PermissionError:
                messagebox.showerror("Ошибка", "Нет доступа к папке")
                return

            # Сортировка: сначала папки, потом файлы
            items.sort(key=lambda x: (not x.is_dir(), x.name.lower()))

            # Добавление элементов в дерево
            for item in items:
                self.add_tree_item(item)

            # Обновление кнопок навигации
            self.update_navigation_buttons()

        except Exception as e:
            self.logger.error(f"Ошибка обновления дерева: {e}")
            messagebox.showerror(
                "Ошибка", f"Не удалось обновить список файлов: {e}")

    def add_tree_item(self, path: Path):
        """Добавление элемента в дерево."""
        try:
            # Определение иконки и типа
            if path.is_dir():
                icon = "📁"
                file_type = "Папка"
                size = ""
            else:
                icon = self.get_file_icon(path)
                file_type = self.get_file_type(path)
                size = self.format_size(path.stat().st_size)

            # Время изменения
            modified = self.format_time(path.stat().st_mtime)

            # Добавление в дерево
            item_id = self.tree.insert(
                "",
                "end",
                text=f"{icon} {path.name}",
                values=(size, modified, file_type),
                tags=(str(path),)
            )

        except (OSError, PermissionError) as e:
            self.logger.warning(
                f"Не удалось получить информацию о файле {path}: {e}")

    def get_file_icon(self, path: Path) -> str:
        """Получение иконки для файла."""
        ext = path.suffix.lower()

        icons = {
            '.py': '🐍',
            '.js': '📜',
            '.html': '🌐',
            '.css': '🎨',
            '.json': '⚙️',
            '.txt': '📄',
            '.md': '📝',
            '.yml': '⚙️',
            '.yaml': '⚙️',
            '.xml': '📋',
            '.csv': '📊',
            '.pdf': '📑',
            '.png': '🖼️',
            '.jpg': '🖼️',
            '.jpeg': '🖼️',
            '.gif': '🖼️',
            '.mp4': '🎬',
            '.mp3': '🎵',
            '.zip': '📦',
            '.tar': '📦',
            '.gz': '📦'
        }

        return icons.get(ext, '📄')

    def get_file_type(self, path: Path) -> str:
        """Получение типа файла."""
        if path.is_dir():
            return "Папка"

        mime_type, _ = mimetypes.guess_type(str(path))
        if mime_type:
            return mime_type.split('/')[0].capitalize()

        return path.suffix.upper()[1:] if path.suffix else "Файл"

    def format_size(self, size: int) -> str:
        """Форматирование размера файла."""
        for unit in ['Б', 'КБ', 'МБ', 'ГБ']:
            if size < 1024:
                return f"{size:.1f} {unit}" if size != int(size) else f"{int(size)} {unit}"
            size /= 1024
        return f"{size:.1f} ТБ"

    def format_time(self, timestamp: float) -> str:
        """Форматирование времени."""
        import datetime
        dt = datetime.datetime.fromtimestamp(timestamp)
        return dt.strftime("%d.%m.%Y %H:%M")

    def navigate_to_path(self, event=None):
        """Навигация к указанному пути."""
        try:
            new_path = Path(self.path_var.get())
            if new_path.exists() and new_path.is_dir():
                self.add_to_history(new_path)
                self.current_path = new_path
                self.refresh_tree()
            else:
                messagebox.showerror(
                    "Ошибка", "Путь не существует или не является папкой")
                self.path_var.set(str(self.current_path))
        except Exception as e:
            messagebox.showerror("Ошибка", f"Неверный путь: {e}")
            self.path_var.set(str(self.current_path))

    def add_to_history(self, path: Path):
        """Добавление пути в историю."""
        # Удаление элементов после текущего индекса
        self.history = self.history[:self.history_index + 1]

        # Добавление нового пути
        if not self.history or self.history[-1] != path:
            self.history.append(path)
            self.history_index = len(self.history) - 1

    def go_back(self):
        """Переход назад по истории."""
        if self.history_index > 0:
            self.history_index -= 1
            self.current_path = self.history[self.history_index]
            self.path_var.set(str(self.current_path))
            self.refresh_tree()

    def go_forward(self):
        """Переход вперед по истории."""
        if self.history_index < len(self.history) - 1:
            self.history_index += 1
            self.current_path = self.history[self.history_index]
            self.path_var.set(str(self.current_path))
            self.refresh_tree()

    def go_up(self):
        """Переход в родительскую папку."""
        if self.current_path.parent != self.current_path:
            self.add_to_history(self.current_path.parent)
            self.current_path = self.current_path.parent
            self.path_var.set(str(self.current_path))
            self.refresh_tree()

    def go_home(self):
        """Переход в домашнюю папку."""
        home_path = Path.home()
        self.add_to_history(home_path)
        self.current_path = home_path
        self.path_var.set(str(self.current_path))
        self.refresh_tree()

    def update_navigation_buttons(self):
        """Обновление состояния кнопок навигации."""
        # Кнопка назад
        if self.history_index > 0:
            self.back_btn.configure(state="normal")
        else:
            self.back_btn.configure(state="disabled")

        # Кнопка вперед
        if self.history_index < len(self.history) - 1:
            self.forward_btn.configure(state="normal")
        else:
            self.forward_btn.configure(state="disabled")

        # Кнопка вверх
        if self.current_path.parent != self.current_path:
            self.up_btn.configure(state="normal")
        else:
            self.up_btn.configure(state="disabled")

    def on_double_click(self, event):
        """Обработка двойного клика."""
        selection = self.tree.selection()
        if selection:
            self.open_selected()

    def on_right_click(self, event):
        """Обработка правого клика."""
        # Выбор элемента под курсором
        item = self.tree.identify_row(event.y)
        if item:
            self.tree.selection_set(item)
            self.context_menu.post(event.x_root, event.y_root)

    def on_select(self, event):
        """Обработка выбора элемента."""
        selection = self.tree.selection()
        if selection and self.on_file_select:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                path = Path(tags[0])
                self.on_file_select(path)

    def open_selected(self):
        """Открытие выбранного элемента."""
        selection = self.tree.selection()
        if selection:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                path = Path(tags[0])

                if path.is_dir():
                    # Переход в папку
                    self.add_to_history(path)
                    self.current_path = path
                    self.path_var.set(str(self.current_path))
                    self.refresh_tree()
                else:
                    # Открытие файла системным приложением
                    try:
                        if os.name == 'nt':  # Windows
                            os.startfile(str(path))
                        elif os.name == 'posix':  # macOS, Linux
                            subprocess.run(
                                ['open' if os.uname().sysname == 'Darwin' else 'xdg-open', str(path)])
                    except Exception as e:
                        messagebox.showerror(
                            "Ошибка", f"Не удалось открыть файл: {e}")

    def open_in_editor(self):
        """Открытие в редакторе."""
        selection = self.tree.selection()
        if selection and self.on_file_select:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                path = Path(tags[0])
                if path.is_file():
                    self.on_file_select(path)

    def create_folder(self):
        """Создание новой папки."""
        name = tk.simpledialog.askstring("Новая папка", "Введите имя папки:")
        if name:
            try:
                new_folder = self.current_path / name
                new_folder.mkdir()
                self.refresh_tree()
            except Exception as e:
                messagebox.showerror(
                    "Ошибка", f"Не удалось создать папку: {e}")

    def create_file(self):
        """Создание нового файла."""
        name = tk.simpledialog.askstring("Новый файл", "Введите имя файла:")
        if name:
            try:
                new_file = self.current_path / name
                new_file.touch()
                self.refresh_tree()
            except Exception as e:
                messagebox.showerror("Ошибка", f"Не удалось создать файл: {e}")

    def copy_selected(self):
        """Копирование выбранного элемента."""
        selection = self.tree.selection()
        if selection:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                self.clipboard = {"action": "copy", "path": Path(tags[0])}

    def cut_selected(self):
        """Вырезание выбранного элемента."""
        selection = self.tree.selection()
        if selection:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                self.clipboard = {"action": "cut", "path": Path(tags[0])}

    def paste_selected(self):
        """Вставка из буфера обмена."""
        if self.clipboard["path"] and self.clipboard["action"]:
            try:
                source = self.clipboard["path"]
                destination = self.current_path / source.name

                if self.clipboard["action"] == "copy":
                    if source.is_dir():
                        shutil.copytree(source, destination)
                    else:
                        shutil.copy2(source, destination)
                elif self.clipboard["action"] == "cut":
                    shutil.move(str(source), str(destination))
                    self.clipboard = {"action": None, "path": None}

                self.refresh_tree()

            except Exception as e:
                messagebox.showerror(
                    "Ошибка", f"Не удалось выполнить операцию: {e}")

    def rename_selected(self):
        """Переименование выбранного элемента."""
        selection = self.tree.selection()
        if selection:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                path = Path(tags[0])
                new_name = tk.simpledialog.askstring(
                    "Переименование", "Новое имя:", initialvalue=path.name)
                if new_name and new_name != path.name:
                    try:
                        new_path = path.parent / new_name
                        path.rename(new_path)
                        self.refresh_tree()
                    except Exception as e:
                        messagebox.showerror(
                            "Ошибка", f"Не удалось переименовать: {e}")

    def delete_selected(self):
        """Удаление выбранного элемента."""
        selection = self.tree.selection()
        if selection:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                path = Path(tags[0])
                if messagebox.askyesno("Подтверждение", f"Удалить {path.name}?"):
                    try:
                        if path.is_dir():
                            shutil.rmtree(path)
                        else:
                            path.unlink()
                        self.refresh_tree()
                    except Exception as e:
                        messagebox.showerror(
                            "Ошибка", f"Не удалось удалить: {e}")

    def show_properties(self):
        """Показ свойств файла."""
        selection = self.tree.selection()
        if selection:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                path = Path(tags[0])
                # Простое окно свойств
                props_window = ctk.CTkToplevel(self.main_frame)
                props_window.title(f"Свойства - {path.name}")
                props_window.geometry("400x300")

                try:
                    stat = path.stat()
                    props_text = f"""
Имя: {path.name}
Путь: {path.parent}
Тип: {'Папка' if path.is_dir() else 'Файл'}
Размер: {self.format_size(stat.st_size) if path.is_file() else 'Папка'}
Создан: {self.format_time(stat.st_ctime)}
Изменен: {self.format_time(stat.st_mtime)}
Доступ: {self.format_time(stat.st_atime)}
                    """

                    props_label = ctk.CTkLabel(
                        props_window, text=props_text, justify="left")
                    props_label.pack(padx=20, pady=20)

                except Exception as e:
                    error_label = ctk.CTkLabel(
                        props_window, text=f"Ошибка получения свойств: {e}")
                    error_label.pack(padx=20, pady=20)

    def set_current_path(self, path: Path):
        """Установка текущего пути."""
        if path.exists():
            if path.is_file():
                path = path.parent

            self.add_to_history(path)
            self.current_path = path
            self.path_var.set(str(self.current_path))
            self.refresh_tree()

    def get_selected_path(self) -> Optional[Path]:
        """Получение пути выбранного элемента."""
        selection = self.tree.selection()
        if selection:
            item = selection[0]
            tags = self.tree.item(item, "tags")
            if tags:
                return Path(tags[0])
        return None
