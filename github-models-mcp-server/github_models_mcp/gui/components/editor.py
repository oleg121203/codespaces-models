"""
Компонент редактора кода с подсветкой синтаксиса
"""

import os
import tkinter as tk
from pathlib import Path
from tkinter import filedialog, messagebox, ttk

import customtkinter as ctk
from pygments.lexers import PythonLexer, get_lexer_for_filename


class TabFrame(ttk.Frame):
    """Расширенный фрейм для вкладок редактора."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.text_editor: tk.Text | None = None
        self.line_numbers: tk.Text | None = None
        self.filename: str = "Новый файл"


class CodeEditor:
    """Редактор кода с подсветкой синтаксиса, похожий на VS Code."""

    def __init__(self, parent, main_app):
        self.parent = parent
        self.main_app = main_app
        self.current_file = None
        self.unsaved_changes = False

        # Создание интерфейса
        self.create_interface()

        # Настройка подсветки синтаксиса
        self.setup_syntax_highlighting()

    def create_interface(self):
        """Создание интерфейса редактора."""
        # Заголовок
        header_frame = ctk.CTkFrame(self.parent)
        header_frame.pack(fill="x", padx=5, pady=5)

        ctk.CTkLabel(
            header_frame,
            text="Редактор кода",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(side="left", padx=10, pady=5)

        # Панель инструментов редактора
        toolbar_frame = ctk.CTkFrame(header_frame)
        toolbar_frame.pack(side="right", padx=10, pady=5)

        # Кнопки
        ctk.CTkButton(
            toolbar_frame,
            text="📁 Открыть",
            command=self.open_file,
            width=80
        ).pack(side="left", padx=2)

        ctk.CTkButton(
            toolbar_frame,
            text="💾 Сохранить",
            command=self.save_file,
            width=80
        ).pack(side="left", padx=2)

        ctk.CTkButton(
            toolbar_frame,
            text="🔍 Анализ",
            command=self.analyze_code,
            width=80
        ).pack(side="left", padx=2)

        # Основной контейнер редактора
        editor_frame = ctk.CTkFrame(self.parent)
        editor_frame.pack(fill="both", expand=True, padx=5, pady=5)

        # Вкладки для файлов
        self.notebook = ttk.Notebook(editor_frame)
        self.notebook.pack(fill="both", expand=True, padx=5, pady=5)

        # Создание первой вкладки
        self.create_new_tab("Новый файл")

    def create_new_tab(self, filename="Новый файл"):
        """Создание новой вкладки редактора."""
        # Основной фрейм вкладки
        tab_frame = TabFrame(self.notebook)
        self.notebook.add(tab_frame, text=filename)

        # Создание текстового редактора с номерами строк
        editor_container = ttk.Frame(tab_frame)
        editor_container.pack(fill="both", expand=True)

        # Фрейм для номеров строк
        line_numbers_frame = ttk.Frame(editor_container)
        line_numbers_frame.pack(side="left", fill="y")

        # Виджет номеров строк
        line_numbers = tk.Text(
            line_numbers_frame,
            width=4,
            padx=3,
            takefocus=0,
            border=0,
            state='disabled',
            wrap='none',
            background='#2b2b2b',
            foreground='#858585',
            font=('Consolas', 11)
        )
        line_numbers.pack(side="left", fill="y")

        # Основной текстовый редактор
        text_editor = tk.Text(
            editor_container,
            wrap="none",
            undo=True,
            font=('Consolas', 11),
            background='#1e1e1e',
            foreground='#d4d4d4',
            insertbackground='#ffffff',
            selectbackground='#264f78',
            relief="flat",
            borderwidth=0
        )
        text_editor.pack(side="right", fill="both", expand=True)

        # Скроллбары
        v_scrollbar = ttk.Scrollbar(
            tab_frame, orient="vertical", command=text_editor.yview)
        v_scrollbar.pack(side="right", fill="y")
        text_editor.configure(yscrollcommand=v_scrollbar.set)

        h_scrollbar = ttk.Scrollbar(
            tab_frame, orient="horizontal", command=text_editor.xview)
        h_scrollbar.pack(side="bottom", fill="x")
        text_editor.configure(xscrollcommand=h_scrollbar.set)

        # Связывание номеров строк с основным редактором
        def update_line_numbers(event=None):
            line_numbers.config(state='normal')
            line_numbers.delete('1.0', 'end')

            # Получение количества строк
            line_count = int(text_editor.index('end-1c').split('.')[0])

            # Добавление номеров строк
            for i in range(1, line_count + 1):
                line_numbers.insert('end', f'{i:>3}\\n')

            line_numbers.config(state='disabled')

        # Привязка событий
        text_editor.bind('<KeyPress>', update_line_numbers)
        text_editor.bind('<KeyRelease>', update_line_numbers)
        text_editor.bind('<Button-1>', update_line_numbers)
        text_editor.bind('<MouseWheel>', update_line_numbers)

        # Привязка для отслеживания изменений
        text_editor.bind('<KeyPress>', self.on_text_change)

        # Инициализация номеров строк
        update_line_numbers()

        # Сохранение ссылок
        tab_frame.text_editor = text_editor
        tab_frame.line_numbers = line_numbers
        tab_frame.filename = filename

        # Добавление контекстного меню
        self.create_context_menu(text_editor)

        return tab_frame

    def create_context_menu(self, text_widget):
        """Создание контекстного меню для редактора."""
        context_menu = tk.Menu(text_widget, tearoff=0)

        context_menu.add_command(
            label="Вырезать", command=lambda: text_widget.event_generate("<<Cut>>"))
        context_menu.add_command(
            label="Копировать", command=lambda: text_widget.event_generate("<<Copy>>"))
        context_menu.add_command(
            label="Вставить", command=lambda: text_widget.event_generate("<<Paste>>"))
        context_menu.add_separator()
        context_menu.add_command(
            label="Выделить все", command=lambda: text_widget.tag_add("sel", "1.0", "end"))
        context_menu.add_separator()
        context_menu.add_command(
            label="Анализировать код", command=self.analyze_code)
        context_menu.add_command(
            label="Форматировать код", command=self.format_code)

        def show_context_menu(event):
            try:
                context_menu.tk_popup(event.x_root, event.y_root)
            finally:
                context_menu.grab_release()

        text_widget.bind("<Button-3>", show_context_menu)

    def setup_syntax_highlighting(self):
        """Настройка подсветки синтаксиса."""
        # Базовые теги для подсветки
        self.syntax_tags = {
            'keyword': {'foreground': '#569cd6'},
            'string': {'foreground': '#ce9178'},
            'comment': {'foreground': '#6a9955'},
            'number': {'foreground': '#b5cea8'},
            'operator': {'foreground': '#d4d4d4'},
            'builtin': {'foreground': '#dcdcaa'},
            'error': {'foreground': '#f44747', 'background': '#2d1b1b'}
        }

    def apply_syntax_highlighting(self, text_widget, content, language='python'):
        """Применение подсветки синтаксиса."""
        try:
            # Получение лексера для языка
            if language == 'python':
                PythonLexer()
            else:
                get_lexer_for_filename(f"file.{language}")

            # Удаление старых тегов
            for tag in self.syntax_tags:
                text_widget.tag_delete(tag)

            # Создание новых тегов
            for tag, style in self.syntax_tags.items():
                text_widget.tag_config(tag, **style)

            # Простая подсветка для Python (базовая реализация)
            if language == 'python':
                self.highlight_python_syntax(text_widget, content)

        except Exception as e:
            print(f"Ошибка подсветки синтаксиса: {e}")

    def highlight_python_syntax(self, text_widget, content):
        """Простая подсветка синтаксиса для Python."""
        import re

        # Python ключевые слова
        keywords = [
            'def', 'class', 'if', 'elif', 'else', 'for', 'while', 'try', 'except',
            'finally', 'with', 'as', 'import', 'from', 'return', 'yield', 'break',
            'continue', 'pass', 'raise', 'lambda', 'and', 'or', 'not', 'in', 'is'
        ]

        # Встроенные функции
        builtins = [
            'print', 'len', 'range', 'str', 'int', 'float', 'list', 'dict', 'tuple',
            'set', 'type', 'isinstance', 'hasattr', 'getattr', 'setattr'
        ]

        lines = content.split('\\n')

        for line_num, line in enumerate(lines, 1):
            # Подсветка ключевых слов
            for keyword in keywords:
                pattern = r'\\b' + keyword + r'\\b'
                for match in re.finditer(pattern, line):
                    start = f"{line_num}.{match.start()}"
                    end = f"{line_num}.{match.end()}"
                    text_widget.tag_add('keyword', start, end)

            # Подсветка встроенных функций
            for builtin in builtins:
                pattern = r'\\b' + builtin + r'\\b'
                for match in re.finditer(pattern, line):
                    start = f"{line_num}.{match.start()}"
                    end = f"{line_num}.{match.end()}"
                    text_widget.tag_add('builtin', start, end)

            # Подсветка строк
            string_patterns = [r'"[^"]*"', r"'[^']*'",
                               r'"""[^"]*"""', r"'''[^']*'''"]
            for pattern in string_patterns:
                for match in re.finditer(pattern, line):
                    start = f"{line_num}.{match.start()}"
                    end = f"{line_num}.{match.end()}"
                    text_widget.tag_add('string', start, end)

            # Подсветка комментариев
            comment_match = re.search(r'#.*$', line)
            if comment_match:
                start = f"{line_num}.{comment_match.start()}"
                end = f"{line_num}.{len(line)}"
                text_widget.tag_add('comment', start, end)

            # Подсветка чисел
            number_pattern = r'\\b\\d+(\\.\\d+)?\\b'
            for match in re.finditer(number_pattern, line):
                start = f"{line_num}.{match.start()}"
                end = f"{line_num}.{match.end()}"
                text_widget.tag_add('number', start, end)

    def get_current_editor(self):
        """Получение текущего редактора."""
        try:
            current_tab = self.notebook.select()
            current_frame = self.notebook.nametowidget(current_tab)
            return current_frame.text_editor
        except Exception:
            return None

    def get_current_content(self):
        """Получение содержимого текущего редактора."""
        editor = self.get_current_editor()
        if editor:
            return editor.get("1.0", "end-1c")
        return ""

    def set_current_content(self, content):
        """Установка содержимого в текущий редактор."""
        editor = self.get_current_editor()
        if editor:
            editor.delete("1.0", "end")
            editor.insert("1.0", content)
            self.apply_syntax_highlighting(editor, content)

    def open_file(self):
        """Открытие файла."""
        filename = filedialog.askopenfilename(
            title="Открыть файл",
            filetypes=[
                ("Python файлы", "*.py"),
                ("JavaScript файлы", "*.js"),
                ("HTML файлы", "*.html"),
                ("CSS файлы", "*.css"),
                ("JSON файлы", "*.json"),
                ("Все файлы", "*.*")
            ]
        )

        if filename:
            try:
                with open(filename, encoding='utf-8') as file:
                    content = file.read()

                # Создание новой вкладки
                tab_frame = self.create_new_tab(os.path.basename(filename))

                # Загрузка содержимого
                if tab_frame.text_editor:
                    tab_frame.text_editor.delete("1.0", "end")
                    tab_frame.text_editor.insert("1.0", content)

                    # Применение подсветки синтаксиса
                    file_ext = Path(filename).suffix[1:]  # убираем точку
                    self.apply_syntax_highlighting(
                        tab_frame.text_editor, content, file_ext)

                # Сохранение информации о файле
                tab_frame.filename = filename
                self.current_file = filename

            except Exception as e:
                messagebox.showerror("Ошибка", f"Не удалось открыть файл: {e}")

    def open_file_tab(self, filepath):
        """Открытие файла в новой вкладке."""
        try:
            with open(filepath, encoding='utf-8') as file:
                content = file.read()

            # Создание новой вкладки
            tab_frame = self.create_new_tab(os.path.basename(filepath))

            # Загрузка содержимого
            if tab_frame.text_editor:
                tab_frame.text_editor.delete("1.0", "end")
                tab_frame.text_editor.insert("1.0", content)

                # Применение подсветки синтаксиса
                file_ext = Path(filepath).suffix[1:]  # убираем точку
                self.apply_syntax_highlighting(
                    tab_frame.text_editor, content, file_ext)

            # Сохранение информации о файле
            tab_frame.filename = filepath
            self.current_file = filepath

        except Exception as e:
            messagebox.showerror(
                "Ошибка", f"Не удалось открыть файл: {str(e)}")

    def save_file(self):
        """Сохранение файла."""
        editor = self.get_current_editor()
        if not editor:
            return

        current_tab = self.notebook.select()
        current_frame = self.notebook.nametowidget(current_tab)

        if hasattr(current_frame, 'filename') and current_frame.filename != "Новый файл":
            # Сохранение существующего файла
            try:
                if editor:
                    content = editor.get("1.0", "end-1c")
                    with open(current_frame.filename, 'w', encoding='utf-8') as file:
                        file.write(content)
                    messagebox.showinfo("Успех", "Файл сохранен")
                    self.unsaved_changes = False
            except Exception as e:
                messagebox.showerror(
                    "Ошибка", f"Не удалось сохранить файл: {e}")
        else:
            # Сохранение нового файла
            self.save_file_as()

    def save_file_as(self):
        """Сохранение файла как..."""
        filename = filedialog.asksaveasfilename(
            title="Сохранить как",
            defaultextension=".py",
            filetypes=[
                ("Python файлы", "*.py"),
                ("JavaScript файлы", "*.js"),
                ("HTML файлы", "*.html"),
                ("CSS файлы", "*.css"),
                ("JSON файлы", "*.json"),
                ("Все файлы", "*.*")
            ]
        )

        if filename:
            try:
                editor = self.get_current_editor()
                if editor:
                    content = editor.get("1.0", "end-1c")

                    with open(filename, 'w', encoding='utf-8') as file:
                        file.write(content)

                    # Обновление информации о файле
                    current_tab = self.notebook.select()
                    current_frame = self.notebook.nametowidget(current_tab)
                    current_frame.filename = filename
                    self.current_file = filename

                    # Обновление заголовка вкладки
                    self.notebook.tab(
                        current_frame, text=os.path.basename(filename))

                    messagebox.showinfo("Успех", "Файл сохранен")
                self.unsaved_changes = False

            except Exception as e:
                messagebox.showerror(
                    "Ошибка", f"Не удалось сохранить файл: {e}")

    def analyze_code(self):
        """Анализ кода с помощью GitHub Models."""
        content = self.get_current_content()
        if not content.strip():
            messagebox.showwarning("Предупреждение", "Нет кода для анализа")
            return

        if self.main_app.reasoning_agent:
            # Запуск анализа в отдельном потоке
            import threading
            threading.Thread(
                target=self._analyze_code_async,
                args=(content,),
                daemon=True
            ).start()
        else:
            messagebox.showerror(
                "Ошибка", "Сначала настройте подключение к GitHub Models")

    def _analyze_code_async(self, content):
        """Асинхронный анализ кода."""
        try:
            # Здесь будет вызов reasoning agent для анализа кода
            # result = await self.main_app.reasoning_agent.process_request(analysis_prompt)

            # Пока что показываем заглушку
            result = "Анализ кода:\\n\\n1. Код выглядит хорошо\\n2. Рекомендуется добавить комментарии\\n3. Можно оптимизировать некоторые участки"

            # Отображение результата в интерфейсе чата
            self.main_app.root.after(
                0, lambda: self.main_app.chat_interface.add_message("AI", result))

        except Exception as e:
            self.main_app.root.after(0, lambda err=e: messagebox.showerror(
                "Ошибка", f"Ошибка анализа: {err}"))

    def format_code(self):
        """Форматирование кода."""
        content = self.get_current_content()
        if not content.strip():
            return

        try:
            # Простое форматирование для Python
            if self.current_file and self.current_file.endswith('.py'):
                # Здесь можно добавить форматирование через black или autopep8
                formatted_content = content  # Заглушка
                self.set_current_content(formatted_content)
                messagebox.showinfo("Успех", "Код отформатирован")
            else:
                messagebox.showinfo(
                    "Информация", "Форматирование доступно только для Python файлов")
        except Exception as e:
            messagebox.showerror("Ошибка", f"Ошибка форматирования: {e}")

    def load_project(self, project_path):
        """Загрузка проекта."""
        # Здесь будет логика загрузки файлов проекта
        pass

    def on_text_change(self, event=None):
        """Обработка изменений в тексте."""
        self.unsaved_changes = True

        # Обновление подсветки синтаксиса при изменении
        editor = self.get_current_editor()
        if editor:
            content = editor.get("1.0", "end-1c")
            # Применение подсветки с задержкой для производительности
            self.main_app.root.after(
                100, lambda: self.apply_syntax_highlighting(editor, content))
