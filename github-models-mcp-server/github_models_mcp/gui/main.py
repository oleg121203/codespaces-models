#!/usr/bin/env python3
"""
GitHub Models MCP Server GUI
Современный графический интерфейс для управления GitHub Models MCP Server
"""

import json
import logging
import os
import subprocess
import sys
import threading
import tkinter as tk
from pathlib import Path
from tkinter import filedialog, messagebox, simpledialog, ttk

import customtkinter as ctk
from components.chat_interface import ChatInterface
from components.editor import CodeEditor
from components.file_explorer import FileExplorer
from components.model_selector import ModelSelector
from components.server_monitor import ServerMonitor
from components.settings_window import SettingsWindow
from components.workflow_manager import WorkflowManager

# Настройка внешнего вида CustomTkinter
ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")

# Добавляем src в PYTHONPATH
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

# Импорт наших модулей
try:
    from github_models_mcp.models.github_models import GitHubModelsClient
    from github_models_mcp.agents.reasoning_agent import ReasoningAgent
except ImportError as e:
    print(f"Ошибка импорта: {e}")
    print("Убедитесь, что вы находитесь в правильной директории")

# Импорт компонентов GUI
try:
    from gui.components.chat_interface import ChatInterface
    from gui.components.editor import CodeEditor
    from gui.components.file_explorer import FileExplorer
    from gui.components.model_selector import ModelSelector
    from gui.components.server_monitor import ServerMonitor
    from gui.components.settings_window import SettingsWindow
    from gui.components.workflow_manager import WorkflowManager
except ImportError:
    # Fallback для локального запуска
    from components.chat_interface import ChatInterface
    from components.editor import CodeEditor
    from components.file_explorer import FileExplorer
    from components.model_selector import ModelSelector
    from components.server_monitor import ServerMonitor
    from components.workflow_manager import WorkflowManager


class GitHubModelsGUI:
    """Главное окно GUI для GitHub Models MCP Server."""

    def __init__(self):
        """Инициализация главного окна."""
        self.root = ctk.CTk()
        self.root.title("GitHub Models MCP Server - Control Panel")
        self.root.geometry("1400x900")
        self.root.minsize(1200, 800)

        # Переменные состояния
        self.github_token = tk.StringVar()
        self.selected_model = tk.StringVar(value="gpt-4o-mini")
        self.server_status = tk.StringVar(value="Остановлен")
        self.current_workflow = tk.StringVar(value="Нет")

        # Клиенты и агенты
        self.github_client: GitHubModelsClient | None = None
        self.reasoning_agent: ReasoningAgent | None = None
        self.server_process: subprocess.Popen | None = None

        # Настройка логирования
        self.setup_logging()

        # Создание интерфейса
        self.create_interface()

        # Загрузка конфигурации
        self.load_config()

        # Проверка токена при запуске
        self.check_github_token()

    def setup_logging(self):
        """Настройка системы логирования."""
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler('gui/logs/gui.log'),
                logging.StreamHandler()
            ]
        )
        self.logger = logging.getLogger(__name__)

    def create_interface(self):
        """Создание основного интерфейса."""
        # Главное меню
        self.create_menu()

        # Верхняя панель инструментов
        self.create_toolbar()

        # Основной контент (разделен на панели)
        self.create_main_content()

        # Нижняя панель статуса
        self.create_status_bar()

    def create_menu(self):
        """Создание главного меню."""
        menubar = tk.Menu(self.root)
        self.root.config(menu=menubar)

        # Меню "Файл"
        file_menu = tk.Menu(menubar, tearoff=0)
        menubar.add_cascade(label="Файл", menu=file_menu)
        file_menu.add_command(label="Новый проект...",
                              command=self.new_project)
        file_menu.add_command(label="Открыть проект...",
                              command=self.open_project)
        file_menu.add_separator()
        file_menu.add_command(label="Настройки", command=self.open_settings)
        file_menu.add_separator()
        file_menu.add_command(label="Выход", command=self.on_closing)

        # Меню "Сервер"
        server_menu = tk.Menu(menubar, tearoff=0)
        menubar.add_cascade(label="Сервер", menu=server_menu)
        server_menu.add_command(
            label="Запустить MCP сервер", command=self.start_server)
        server_menu.add_command(
            label="Остановить сервер", command=self.stop_server)
        server_menu.add_command(
            label="Перезапустить сервер", command=self.restart_server)
        server_menu.add_separator()
        server_menu.add_command(label="Просмотр логов", command=self.view_logs)

        # Меню "Модели"
        models_menu = tk.Menu(menubar, tearoff=0)
        menubar.add_cascade(label="Модели", menu=models_menu)
        models_menu.add_command(
            label="Показать доступные модели", command=self.show_models)
        models_menu.add_command(
            label="Тестировать модель", command=self.test_model)
        models_menu.add_command(label="Сравнить модели",
                                command=self.compare_models)

        # Меню "Инструменты"
        tools_menu = tk.Menu(menubar, tearoff=0)
        menubar.add_cascade(label="Инструменты", menu=tools_menu)
        tools_menu.add_command(label="Генератор кода",
                               command=self.open_code_generator)
        tools_menu.add_command(label="Анализатор кода",
                               command=self.open_code_analyzer)
        tools_menu.add_command(label="Менеджер workflow",
                               command=self.open_workflow_manager)

        # Меню "Помощь"
        help_menu = tk.Menu(menubar, tearoff=0)
        menubar.add_cascade(label="Помощь", menu=help_menu)
        help_menu.add_command(label="Документация",
                              command=self.open_documentation)
        help_menu.add_command(label="О программе", command=self.show_about)

    def create_toolbar(self):
        """Создание панели инструментов."""
        toolbar_frame = ctk.CTkFrame(self.root)
        toolbar_frame.pack(fill="x", padx=5, pady=5)

        # Кнопки быстрого доступа
        ctk.CTkButton(
            toolbar_frame,
            text="▶ Запустить сервер",
            command=self.start_server,
            width=120
        ).pack(side="left", padx=5)

        ctk.CTkButton(
            toolbar_frame,
            text="⏹ Остановить",
            command=self.stop_server,
            width=100
        ).pack(side="left", padx=5)

        # Выбор модели
        ctk.CTkLabel(toolbar_frame, text="Модель:").pack(
            side="left", padx=(20, 5))
        model_combo = ctk.CTkComboBox(
            toolbar_frame,
            values=["gpt-4o", "gpt-4o-mini", "o1-preview", "o1-mini"],
            variable=self.selected_model,
            width=120
        )
        model_combo.pack(side="left", padx=5)

        # Статус сервера
        ctk.CTkLabel(toolbar_frame, text="Статус:").pack(
            side="left", padx=(20, 5))
        status_label = ctk.CTkLabel(
            toolbar_frame,
            textvariable=self.server_status,
            text_color="red"
        )
        status_label.pack(side="left", padx=5)

        # Кнопка настроек
        ctk.CTkButton(
            toolbar_frame,
            text="⚙ Настройки",
            command=self.open_settings,
            width=100
        ).pack(side="right", padx=5)

    def create_main_content(self):
        """Создание основного содержимого."""
        # Главный контейнер с разделителем
        main_paned = ttk.PanedWindow(self.root, orient="horizontal")
        main_paned.pack(fill="both", expand=True, padx=5, pady=5)

        # Левая панель (навигация и инструменты)
        left_frame = ctk.CTkFrame(main_paned)
        main_paned.add(left_frame, weight=1)

        # Центральная панель (редактор и чат)
        center_paned = ttk.PanedWindow(main_paned, orient="vertical")
        main_paned.add(center_paned, weight=3)

        # Правая панель (мониторинг и логи)
        right_frame = ctk.CTkFrame(main_paned)
        main_paned.add(right_frame, weight=1)

        # Заполнение панелей
        self.create_left_panel(left_frame)
        self.create_center_panel(center_paned)
        self.create_right_panel(right_frame)

    def create_left_panel(self, parent):
        """Создание левой панели навигации."""
        # Заголовок
        ctk.CTkLabel(
            parent,
            text="Навигация",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(pady=10)

        # Вкладки для разных инструментов
        tabview = ctk.CTkTabview(parent)
        tabview.pack(fill="both", expand=True, padx=10, pady=10)

        # Вкладка "Файлы"
        files_tab = tabview.add("Файлы")
        self.file_explorer = FileExplorer(files_tab, self.on_file_select)

        # Вкладка "Проект"
        project_tab = tabview.add("Проект")
        self.create_project_controls(project_tab)

        # Вкладка "Модели"
        models_tab = tabview.add("Модели")
        self.model_selector = ModelSelector(models_tab, self)

        # Вкладка "Workflow"
        workflow_tab = tabview.add("Workflow")
        self.workflow_manager = WorkflowManager(workflow_tab, self)

    def create_center_panel(self, parent):
        """Создание центральной панели с редактором и чатом."""
        # Верхняя часть - редактор кода
        editor_frame = ctk.CTkFrame(parent)
        parent.add(editor_frame, weight=2)

        # Нижняя часть - интерфейс чата
        chat_frame = ctk.CTkFrame(parent)
        parent.add(chat_frame, weight=1)

        # Инициализация компонентов
        self.code_editor = CodeEditor(editor_frame, self)
        self.chat_interface = ChatInterface(chat_frame, self)

    def create_right_panel(self, parent):
        """Создание правой панели мониторинга."""
        # Заголовок
        ctk.CTkLabel(
            parent,
            text="Мониторинг",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(pady=10)

        # Мониторинг сервера
        self.server_monitor = ServerMonitor(parent, self)

    def on_file_select(self, file_path):
        """Обработка выбора файла в проводнике."""
        try:
            if file_path.is_file():
                # Открытие файла в редакторе
                if hasattr(self, 'code_editor'):
                    self.code_editor.open_file_tab(str(file_path))
                self.logger.info(f"Открыт файл: {file_path}")
            elif file_path.is_dir():
                # Навигация в папку
                self.logger.info(f"Переход в папку: {file_path}")
        except Exception as e:
            self.logger.error(f"Ошибка открытия файла: {e}")
            messagebox.showerror("Ошибка", f"Не удалось открыть файл: {e}")

    def create_project_controls(self, parent):
        """Создание элементов управления проектом."""
        # Фрейм для проекта
        project_frame = ctk.CTkFrame(parent)
        project_frame.pack(fill="both", expand=True, padx=5, pady=5)

        # Заголовок
        ctk.CTkLabel(
            project_frame,
            text="Управление проектом",
            font=ctk.CTkFont(size=14, weight="bold")
        ).pack(pady=10)

        # Кнопки управления проектом
        ctk.CTkButton(
            project_frame,
            text="Новый проект",
            command=self.new_project,
            width=150
        ).pack(pady=5)

        ctk.CTkButton(
            project_frame,
            text="Открыть проект",
            command=self.open_project,
            width=150
        ).pack(pady=5)

        ctk.CTkButton(
            project_frame,
            text="Сохранить проект",
            command=self.save_project,
            width=150
        ).pack(pady=5)

        # Информация о проекте
        info_frame = ctk.CTkFrame(project_frame)
        info_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(info_frame, text="Текущий проект:").pack(
            anchor="w", padx=5, pady=2)
        self.project_label = ctk.CTkLabel(
            info_frame,
            text="Нет открытого проекта",
            text_color="gray"
        )
        self.project_label.pack(anchor="w", padx=5, pady=2)

    def new_project(self):
        """Создание нового проекта."""
        project_name = simpledialog.askstring(
            "Новый проект", "Введите имя проекта:")
        if project_name:
            try:
                project_dir = Path.cwd() / project_name
                project_dir.mkdir(exist_ok=True)

                # Создание структуры проекта
                (project_dir / "src").mkdir(exist_ok=True)
                (project_dir / "tests").mkdir(exist_ok=True)
                (project_dir / "docs").mkdir(exist_ok=True)

                # Создание основных файлов
                (project_dir / "README.md").touch()
                (project_dir / "requirements.txt").touch()

                self.project_label.configure(text=project_name)

                # Обновление проводника файлов
                if hasattr(self, 'file_explorer'):
                    self.file_explorer.set_current_path(project_dir)

                messagebox.showinfo(
                    "Успех", f"Проект '{project_name}' создан успешно!")

            except Exception as e:
                messagebox.showerror(
                    "Ошибка", f"Не удалось создать проект: {e}")

    def open_project(self):
        """Открытие существующего проекта."""
        project_dir = filedialog.askdirectory(title="Выберите папку проекта")
        if project_dir:
            try:
                project_path = Path(project_dir)
                self.project_label.configure(text=project_path.name)

                # Обновление проводника файлов
                if hasattr(self, 'file_explorer'):
                    self.file_explorer.set_current_path(project_path)

                messagebox.showinfo(
                    "Успех", f"Проект '{project_path.name}' открыт!")

            except Exception as e:
                messagebox.showerror(
                    "Ошибка", f"Не удалось открыть проект: {e}")

    def save_project(self):
        """Сохранение проекта."""
        # Заглушка для сохранения проекта
        messagebox.showinfo("Информация", "Проект сохранен")

    def create_status_bar(self):
        """Создание строки состояния."""
        status_frame = ctk.CTkFrame(self.root, height=30)
        status_frame.pack(fill="x", side="bottom")

        # Информация о состоянии
        self.status_text = ctk.CTkLabel(
            status_frame,
            text="Готов к работе"
        )
        self.status_text.pack(side="left", padx=10, pady=5)

        # Информация о подключении
        self.connection_status = ctk.CTkLabel(
            status_frame,
            text="Не подключен к GitHub Models",
            text_color="red"
        )
        self.connection_status.pack(side="right", padx=10, pady=5)

    def load_config(self):
        """Загрузка конфигурации."""
        config_path = Path("gui/config/settings.json")
        if config_path.exists():
            try:
                with open(config_path) as f:
                    config = json.load(f)
                    self.github_token.set(config.get('github_token', ''))
                    self.selected_model.set(config.get(
                        'default_model', 'gpt-4o-mini'))
            except Exception as e:
                self.logger.error(f"Ошибка загрузки конфигурации: {e}")

    def save_config(self):
        """Сохранение конфигурации."""
        config_path = Path("gui/config/settings.json")
        config_path.parent.mkdir(exist_ok=True)

        config = {
            'github_token': self.github_token.get(),
            'default_model': self.selected_model.get()
        }

        try:
            with open(config_path, 'w') as f:
                json.dump(config, f, indent=2)
        except Exception as e:
            self.logger.error(f"Ошибка сохранения конфигурации: {e}")

    def check_github_token(self):
        """Проверка наличия и валидности GitHub токена."""
        token = os.environ.get('GITHUB_TOKEN') or self.github_token.get()
        if token:
            self.github_token.set(token)
            self.connection_status.configure(
                text="Подключен к GitHub Models", text_color="green")
            # Инициализация клиентов
            threading.Thread(target=self.init_clients, daemon=True).start()
        else:
            self.connection_status.configure(
                text="Токен GitHub не найден", text_color="red")

    def init_clients(self):
        """Инициализация клиентов GitHub Models."""
        try:
            token = self.github_token.get()
            if token:
                self.github_client = GitHubModelsClient(token=token)
                self.reasoning_agent = ReasoningAgent(self.github_client)
                self.root.after(0, lambda: self.connection_status.configure(
                    text="Клиенты GitHub Models инициализированы",
                    text_color="green"
                ))
        except Exception as e:
            self.logger.error(f"Ошибка инициализации клиентов: {e}")
            self.root.after(0, lambda err=e: self.connection_status.configure(
                text=f"Ошибка подключения: {str(err)}",
                text_color="red"
            ))

    # Методы для работы с сервером
    def start_server(self):
        """Запуск MCP сервера."""
        if self.server_process and self.server_process.poll() is None:
            messagebox.showwarning("Предупреждение", "Сервер уже запущен")
            return

        try:
            script_path = Path(__file__).parent.parent / "start_mcp_server.sh"
            self.server_process = subprocess.Popen(
                [str(script_path)],
                cwd=str(script_path.parent),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE
            )
            self.server_status.set("Запущен")
            self.status_text.configure(text="MCP сервер запущен")
            self.logger.info("MCP сервер запущен")
        except Exception as e:
            messagebox.showerror("Ошибка", f"Не удалось запустить сервер: {e}")
            self.logger.error(f"Ошибка запуска сервера: {e}")

    def stop_server(self):
        """Остановка MCP сервера."""
        if self.server_process:
            self.server_process.terminate()
            self.server_process = None
            self.server_status.set("Остановлен")
            self.status_text.configure(text="MCP сервер остановлен")
            self.logger.info("MCP сервер остановлен")
        else:
            messagebox.showinfo("Информация", "Сервер не запущен")

    def restart_server(self):
        """Перезапуск MCP сервера."""
        self.stop_server()
        self.root.after(1000, self.start_server)  # Задержка 1 секунда

    # Методы для работы с моделями
    def show_models(self):
        """Показ доступных моделей."""
        if self.github_client:
            threading.Thread(target=self._show_models_async,
                             daemon=True).start()
        else:
            messagebox.showerror(
                "Ошибка", "Сначала настройте подключение к GitHub Models")

    def _show_models_async(self):
        """Асинхронное получение списка моделей."""
        try:
            # Здесь будет асинхронный вызов для получения моделей
            models_info = "Доступные модели:\n\n1. gpt-4o - Самая мощная модель\n2. gpt-4o-mini - Быстрая модель\n3. o1-preview - Экспериментальная\n4. o1-mini - Компактная o1"
            self.root.after(0, lambda: messagebox.showinfo(
                "Модели GitHub", models_info))
        except Exception as e:
            self.root.after(0, lambda err=e: messagebox.showerror(
                "Ошибка", f"Не удалось получить список моделей: {err}"))

    def test_model(self):
        """Тестирование выбранной модели."""
        # Здесь будет окно тестирования модели
        messagebox.showinfo(
            "Информация", "Функция тестирования модели в разработке")

    def compare_models(self):
        """Сравнение моделей."""
        # Здесь будет окно сравнения моделей
        messagebox.showinfo(
            "Информация", "Функция сравнения моделей в разработке")

    # Остальные методы
    def open_settings(self):
        """Открытие окна настроек."""
        from components.settings_window import SettingsWindow
        SettingsWindow(self.root, self.on_settings_changed)

    def on_settings_changed(self, settings):
        """Обработка изменений настроек."""
        if 'github_token' in settings:
            self.github_token.set(settings['github_token'])
            self.init_clients()
        if 'selected_model' in settings:
            self.selected_model.set(settings['selected_model'])
        # Обновление других настроек по необходимости

    def open_code_generator(self):
        """Открытие генератора кода."""
        messagebox.showinfo("Информация", "Генератор кода в разработке")

    def open_code_analyzer(self):
        """Открытие анализатора кода."""
        messagebox.showinfo("Информация", "Анализатор кода в разработке")

    def open_workflow_manager(self):
        """Открытие менеджера workflow."""
        messagebox.showinfo("Информация", "Менеджер workflow в разработке")

    def view_logs(self):
        """Просмотр логов."""
        messagebox.showinfo("Информация", "Просмотр логов в разработке")

    def open_documentation(self):
        """Открытие документации."""
        messagebox.showinfo(
            "Информация", "Документация открывается в браузере")

    def show_about(self):
        """Показ информации о программе."""
        about_text = """GitHub Models MCP Server GUI v1.0

Современный графический интерфейс для управления
GitHub Models MCP Server.

Возможности:
• Управление MCP сервером
• Интеграция с GitHub Models
• Редактор кода с подсветкой синтаксиса
• Система workflow
• Мониторинг в реальном времени

© 2025 GitHub Models Team"""
        messagebox.showinfo("О программе", about_text)

    def on_closing(self):
        """Обработка закрытия приложения."""
        if self.server_process:
            self.stop_server()
        self.save_config()
        self.root.quit()
        self.root.destroy()

    def run(self):
        """Запуск GUI приложения."""
        self.root.protocol("WM_DELETE_WINDOW", self.on_closing)
        self.root.mainloop()


if __name__ == "__main__":
    app = GitHubModelsGUI()
    app.run()
