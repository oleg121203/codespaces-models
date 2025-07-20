#!/usr/bin/env python3
"""
Settings Window Component
Компонент окна настроек
"""

import tkinter as tk
from tkinter import ttk, messagebox, filedialog, colorchooser
import customtkinter as ctk
import json
import os
from pathlib import Path
from typing import Dict, Any, Optional, Callable
import logging


class SettingsWindow:
    """Окно настроек приложения."""

    def __init__(self, parent, on_settings_changed: Optional[Callable] = None):
        """
        Инициализация окна настроек.

        Args:
            parent: Родительское окно
            on_settings_changed: Колбэк для изменения настроек
        """
        self.parent = parent
        self.on_settings_changed = on_settings_changed
        self.settings_window = None
        self.logger = logging.getLogger(__name__)

        # Настройки по умолчанию
        self.default_settings = {
            "appearance": {
                "theme": "dark",
                "color_scheme": "blue",
                "font_family": "Segoe UI",
                "font_size": 12,
                "transparency": 1.0
            },
            "editor": {
                "tab_size": 4,
                "auto_indent": True,
                "line_numbers": True,
                "syntax_highlighting": True,
                "word_wrap": False,
                "auto_save": True,
                "auto_save_interval": 300
            },
            "github": {
                "token": "",
                "default_model": "gpt-4o-mini",
                "api_timeout": 30,
                "max_retries": 3
            },
            "server": {
                "host": "localhost",
                "port": 3000,
                "auto_start": False,
                "log_level": "INFO"
            },
            "workflow": {
                "auto_save": True,
                "template_directory": "./templates",
                "output_directory": "./output"
            },
            "advanced": {
                "debug_mode": False,
                "telemetry": True,
                "auto_update": True,
                "backup_settings": True
            }
        }

        # Текущие настройки
        self.current_settings = self.load_settings()

    def load_settings(self) -> Dict[str, Any]:
        """Загрузка настроек из файла."""
        settings_file = Path("gui/config/settings.json")

        try:
            if settings_file.exists():
                with open(settings_file, 'r', encoding='utf-8') as f:
                    loaded_settings = json.load(f)

                # Объединение с настройками по умолчанию
                settings = self.default_settings.copy()
                self._deep_update(settings, loaded_settings)
                return settings
            else:
                return self.default_settings.copy()

        except Exception as e:
            self.logger.error(f"Ошибка загрузки настроек: {e}")
            return self.default_settings.copy()

    def _deep_update(self, base_dict: Dict, update_dict: Dict):
        """Глубокое обновление словаря."""
        for key, value in update_dict.items():
            if isinstance(value, dict) and key in base_dict:
                self._deep_update(base_dict[key], value)
            else:
                base_dict[key] = value

    def save_settings(self):
        """Сохранение настроек в файл."""
        settings_file = Path("gui/config/settings.json")
        settings_file.parent.mkdir(parents=True, exist_ok=True)

        try:
            with open(settings_file, 'w', encoding='utf-8') as f:
                json.dump(self.current_settings, f,
                          indent=2, ensure_ascii=False)

            self.logger.info("Настройки сохранены")

            if self.on_settings_changed:
                self.on_settings_changed(self.current_settings)

        except Exception as e:
            self.logger.error(f"Ошибка сохранения настроек: {e}")
            messagebox.showerror(
                "Ошибка", f"Не удалось сохранить настройки: {e}")

    def show_settings(self):
        """Показать окно настроек."""
        if self.settings_window and self.settings_window.winfo_exists():
            self.settings_window.lift()
            return

        self.settings_window = ctk.CTkToplevel(self.parent)
        self.settings_window.title("Настройки")
        self.settings_window.geometry("800x700")
        self.settings_window.resizable(True, True)

        # Центрирование окна
        self.settings_window.transient(self.parent)
        self.settings_window.grab_set()

        self.create_settings_interface()

    def create_settings_interface(self):
        """Создание интерфейса настроек."""
        # Главный фрейм
        main_frame = ctk.CTkFrame(self.settings_window)
        main_frame.pack(fill="both", expand=True, padx=10, pady=10)

        # Заголовок
        title_label = ctk.CTkLabel(
            main_frame,
            text="Настройки",
            font=ctk.CTkFont(size=20, weight="bold")
        )
        title_label.pack(pady=(10, 20))

        # Создание вкладок
        self.notebook = ttk.Notebook(main_frame)
        self.notebook.pack(fill="both", expand=True, padx=10, pady=5)

        # Вкладки настроек
        self.create_appearance_tab()
        self.create_editor_tab()
        self.create_github_tab()
        self.create_server_tab()
        self.create_workflow_tab()
        self.create_advanced_tab()

        # Кнопки
        button_frame = ctk.CTkFrame(main_frame)
        button_frame.pack(fill="x", pady=10)

        # Кнопка сохранения
        save_btn = ctk.CTkButton(
            button_frame,
            text="Сохранить",
            command=self.apply_settings,
            fg_color="green",
            hover_color="darkgreen",
            width=100
        )
        save_btn.pack(side="right", padx=(5, 10))

        # Кнопка отмены
        cancel_btn = ctk.CTkButton(
            button_frame,
            text="Отмена",
            command=self.cancel_settings,
            fg_color="gray",
            hover_color="darkgray",
            width=100
        )
        cancel_btn.pack(side="right", padx=5)

        # Кнопка сброса
        reset_btn = ctk.CTkButton(
            button_frame,
            text="Сбросить",
            command=self.reset_settings,
            fg_color="orange",
            hover_color="darkorange",
            width=100
        )
        reset_btn.pack(side="left", padx=(10, 5))

    def create_appearance_tab(self):
        """Создание вкладки внешнего вида."""
        appearance_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(appearance_frame, text="Внешний вид")

        # Тема
        theme_frame = ctk.CTkFrame(appearance_frame)
        theme_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(theme_frame, text="Тема:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.theme_var = tk.StringVar(
            value=self.current_settings["appearance"]["theme"])
        theme_radio_frame = ctk.CTkFrame(theme_frame)
        theme_radio_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkRadioButton(
            theme_radio_frame,
            text="Светлая",
            variable=self.theme_var,
            value="light"
        ).pack(side="left", padx=10)

        ctk.CTkRadioButton(
            theme_radio_frame,
            text="Тёмная",
            variable=self.theme_var,
            value="dark"
        ).pack(side="left", padx=10)

        ctk.CTkRadioButton(
            theme_radio_frame,
            text="Системная",
            variable=self.theme_var,
            value="system"
        ).pack(side="left", padx=10)

        # Цветовая схема
        color_frame = ctk.CTkFrame(appearance_frame)
        color_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(color_frame, text="Цветовая схема:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.color_var = tk.StringVar(
            value=self.current_settings["appearance"]["color_scheme"])
        color_menu = ctk.CTkOptionMenu(
            color_frame,
            variable=self.color_var,
            values=["blue", "green", "dark-blue", "red",
                    "orange", "yellow", "purple", "pink"]
        )
        color_menu.pack(anchor="w", padx=10, pady=5)

        # Шрифт
        font_frame = ctk.CTkFrame(appearance_frame)
        font_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(font_frame, text="Шрифт:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        font_config_frame = ctk.CTkFrame(font_frame)
        font_config_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(font_config_frame, text="Семейство:").pack(
            side="left", padx=5)
        self.font_family_var = tk.StringVar(
            value=self.current_settings["appearance"]["font_family"])
        font_family_entry = ctk.CTkEntry(
            font_config_frame, textvariable=self.font_family_var, width=150)
        font_family_entry.pack(side="left", padx=5)

        ctk.CTkLabel(font_config_frame, text="Размер:").pack(
            side="left", padx=(20, 5))
        self.font_size_var = tk.IntVar(
            value=self.current_settings["appearance"]["font_size"])
        font_size_spin = tk.Spinbox(
            font_config_frame, from_=8, to=24, textvariable=self.font_size_var, width=5)
        font_size_spin.pack(side="left", padx=5)

        # Прозрачность
        transparency_frame = ctk.CTkFrame(appearance_frame)
        transparency_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(transparency_frame, text="Прозрачность:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.transparency_var = tk.DoubleVar(
            value=self.current_settings["appearance"]["transparency"])
        transparency_slider = ctk.CTkSlider(
            transparency_frame,
            from_=0.3,
            to=1.0,
            variable=self.transparency_var,
            number_of_steps=70
        )
        transparency_slider.pack(fill="x", padx=10, pady=5)

    def create_editor_tab(self):
        """Создание вкладки редактора."""
        editor_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(editor_frame, text="Редактор")

        # Отступы
        indent_frame = ctk.CTkFrame(editor_frame)
        indent_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(indent_frame, text="Размер отступа:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.tab_size_var = tk.IntVar(
            value=self.current_settings["editor"]["tab_size"])
        tab_size_spin = tk.Spinbox(
            indent_frame, from_=2, to=8, textvariable=self.tab_size_var, width=10)
        tab_size_spin.pack(anchor="w", padx=10, pady=5)

        # Опции редактора
        options_frame = ctk.CTkFrame(editor_frame)
        options_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(options_frame, text="Параметры редактора:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.auto_indent_var = tk.BooleanVar(
            value=self.current_settings["editor"]["auto_indent"])
        ctk.CTkCheckBox(
            options_frame,
            text="Автоматические отступы",
            variable=self.auto_indent_var
        ).pack(anchor="w", padx=10, pady=2)

        self.line_numbers_var = tk.BooleanVar(
            value=self.current_settings["editor"]["line_numbers"])
        ctk.CTkCheckBox(
            options_frame,
            text="Нумерация строк",
            variable=self.line_numbers_var
        ).pack(anchor="w", padx=10, pady=2)

        self.syntax_highlighting_var = tk.BooleanVar(
            value=self.current_settings["editor"]["syntax_highlighting"])
        ctk.CTkCheckBox(
            options_frame,
            text="Подсветка синтаксиса",
            variable=self.syntax_highlighting_var
        ).pack(anchor="w", padx=10, pady=2)

        self.word_wrap_var = tk.BooleanVar(
            value=self.current_settings["editor"]["word_wrap"])
        ctk.CTkCheckBox(
            options_frame,
            text="Перенос строк",
            variable=self.word_wrap_var
        ).pack(anchor="w", padx=10, pady=2)

        # Автосохранение
        autosave_frame = ctk.CTkFrame(editor_frame)
        autosave_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(autosave_frame, text="Автосохранение:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.auto_save_var = tk.BooleanVar(
            value=self.current_settings["editor"]["auto_save"])
        ctk.CTkCheckBox(
            autosave_frame,
            text="Включить автосохранение",
            variable=self.auto_save_var
        ).pack(anchor="w", padx=10, pady=2)

        interval_frame = ctk.CTkFrame(autosave_frame)
        interval_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(interval_frame, text="Интервал (сек):").pack(
            side="left", padx=5)
        self.auto_save_interval_var = tk.IntVar(
            value=self.current_settings["editor"]["auto_save_interval"])
        interval_spin = tk.Spinbox(
            interval_frame, from_=30, to=3600, textvariable=self.auto_save_interval_var, width=10)
        interval_spin.pack(side="left", padx=5)

    def create_github_tab(self):
        """Создание вкладки GitHub."""
        github_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(github_frame, text="GitHub")

        # Токен
        token_frame = ctk.CTkFrame(github_frame)
        token_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(token_frame, text="GitHub Token:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.github_token_var = tk.StringVar(
            value=self.current_settings["github"]["token"])
        token_entry = ctk.CTkEntry(
            token_frame,
            textvariable=self.github_token_var,
            placeholder_text="Введите GitHub токен",
            show="*",
            width=400
        )
        token_entry.pack(fill="x", padx=10, pady=5)

        # Модель по умолчанию
        model_frame = ctk.CTkFrame(github_frame)
        model_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(model_frame, text="Модель по умолчанию:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.default_model_var = tk.StringVar(
            value=self.current_settings["github"]["default_model"])
        model_menu = ctk.CTkOptionMenu(
            model_frame,
            variable=self.default_model_var,
            values=["gpt-4o-mini", "gpt-4o", "gpt-4", "gpt-3.5-turbo"]
        )
        model_menu.pack(anchor="w", padx=10, pady=5)

        # API настройки
        api_frame = ctk.CTkFrame(github_frame)
        api_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(api_frame, text="API настройки:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        timeout_frame = ctk.CTkFrame(api_frame)
        timeout_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(timeout_frame, text="Таймаут (сек):").pack(
            side="left", padx=5)
        self.api_timeout_var = tk.IntVar(
            value=self.current_settings["github"]["api_timeout"])
        timeout_spin = tk.Spinbox(
            timeout_frame, from_=10, to=300, textvariable=self.api_timeout_var, width=10)
        timeout_spin.pack(side="left", padx=5)

        retries_frame = ctk.CTkFrame(api_frame)
        retries_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(retries_frame, text="Повторы:").pack(side="left", padx=5)
        self.max_retries_var = tk.IntVar(
            value=self.current_settings["github"]["max_retries"])
        retries_spin = tk.Spinbox(
            retries_frame, from_=1, to=10, textvariable=self.max_retries_var, width=10)
        retries_spin.pack(side="left", padx=5)

    def create_server_tab(self):
        """Создание вкладки сервера."""
        server_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(server_frame, text="Сервер")

        # Сетевые настройки
        network_frame = ctk.CTkFrame(server_frame)
        network_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(network_frame, text="Сетевые настройки:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        host_frame = ctk.CTkFrame(network_frame)
        host_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(host_frame, text="Хост:").pack(side="left", padx=5)
        self.server_host_var = tk.StringVar(
            value=self.current_settings["server"]["host"])
        host_entry = ctk.CTkEntry(
            host_frame, textvariable=self.server_host_var, width=200)
        host_entry.pack(side="left", padx=5)

        port_frame = ctk.CTkFrame(network_frame)
        port_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(port_frame, text="Порт:").pack(side="left", padx=5)
        self.server_port_var = tk.IntVar(
            value=self.current_settings["server"]["port"])
        port_spin = tk.Spinbox(
            port_frame, from_=1000, to=65535, textvariable=self.server_port_var, width=10)
        port_spin.pack(side="left", padx=5)

        # Опции сервера
        options_frame = ctk.CTkFrame(server_frame)
        options_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(options_frame, text="Опции запуска:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.auto_start_var = tk.BooleanVar(
            value=self.current_settings["server"]["auto_start"])
        ctk.CTkCheckBox(
            options_frame,
            text="Автозапуск при старте приложения",
            variable=self.auto_start_var
        ).pack(anchor="w", padx=10, pady=2)

        # Уровень логирования
        log_frame = ctk.CTkFrame(server_frame)
        log_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(log_frame, text="Уровень логирования:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.log_level_var = tk.StringVar(
            value=self.current_settings["server"]["log_level"])
        log_menu = ctk.CTkOptionMenu(
            log_frame,
            variable=self.log_level_var,
            values=["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
        )
        log_menu.pack(anchor="w", padx=10, pady=5)

    def create_workflow_tab(self):
        """Создание вкладки workflow."""
        workflow_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(workflow_frame, text="Workflow")

        # Автосохранение workflow
        autosave_frame = ctk.CTkFrame(workflow_frame)
        autosave_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(autosave_frame, text="Автосохранение:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.workflow_auto_save_var = tk.BooleanVar(
            value=self.current_settings["workflow"]["auto_save"])
        ctk.CTkCheckBox(
            autosave_frame,
            text="Автосохранение workflow",
            variable=self.workflow_auto_save_var
        ).pack(anchor="w", padx=10, pady=2)

        # Папки
        dirs_frame = ctk.CTkFrame(workflow_frame)
        dirs_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(dirs_frame, text="Папки:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        template_frame = ctk.CTkFrame(dirs_frame)
        template_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(template_frame, text="Шаблоны:").pack(side="left", padx=5)
        self.template_dir_var = tk.StringVar(
            value=self.current_settings["workflow"]["template_directory"])
        template_entry = ctk.CTkEntry(
            template_frame, textvariable=self.template_dir_var, width=300)
        template_entry.pack(side="left", padx=5)

        ctk.CTkButton(
            template_frame,
            text="Обзор",
            command=lambda: self.browse_directory(self.template_dir_var),
            width=80
        ).pack(side="left", padx=5)

        output_frame = ctk.CTkFrame(dirs_frame)
        output_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(output_frame, text="Вывод:").pack(side="left", padx=5)
        self.output_dir_var = tk.StringVar(
            value=self.current_settings["workflow"]["output_directory"])
        output_entry = ctk.CTkEntry(
            output_frame, textvariable=self.output_dir_var, width=300)
        output_entry.pack(side="left", padx=5)

        ctk.CTkButton(
            output_frame,
            text="Обзор",
            command=lambda: self.browse_directory(self.output_dir_var),
            width=80
        ).pack(side="left", padx=5)

    def create_advanced_tab(self):
        """Создание вкладки расширенных настроек."""
        advanced_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(advanced_frame, text="Расширенные")

        # Режим отладки
        debug_frame = ctk.CTkFrame(advanced_frame)
        debug_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(debug_frame, text="Отладка:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.debug_mode_var = tk.BooleanVar(
            value=self.current_settings["advanced"]["debug_mode"])
        ctk.CTkCheckBox(
            debug_frame,
            text="Режим отладки",
            variable=self.debug_mode_var
        ).pack(anchor="w", padx=10, pady=2)

        # Телеметрия
        telemetry_frame = ctk.CTkFrame(advanced_frame)
        telemetry_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(telemetry_frame, text="Телеметрия:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.telemetry_var = tk.BooleanVar(
            value=self.current_settings["advanced"]["telemetry"])
        ctk.CTkCheckBox(
            telemetry_frame,
            text="Отправка анонимной телеметрии",
            variable=self.telemetry_var
        ).pack(anchor="w", padx=10, pady=2)

        # Обновления
        updates_frame = ctk.CTkFrame(advanced_frame)
        updates_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(updates_frame, text="Обновления:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.auto_update_var = tk.BooleanVar(
            value=self.current_settings["advanced"]["auto_update"])
        ctk.CTkCheckBox(
            updates_frame,
            text="Автоматические обновления",
            variable=self.auto_update_var
        ).pack(anchor="w", padx=10, pady=2)

        # Резервные копии
        backup_frame = ctk.CTkFrame(advanced_frame)
        backup_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(backup_frame, text="Резервные копии:", font=ctk.CTkFont(
            weight="bold")).pack(anchor="w", padx=10, pady=5)

        self.backup_settings_var = tk.BooleanVar(
            value=self.current_settings["advanced"]["backup_settings"])
        ctk.CTkCheckBox(
            backup_frame,
            text="Резервное копирование настроек",
            variable=self.backup_settings_var
        ).pack(anchor="w", padx=10, pady=2)

    def browse_directory(self, var: tk.StringVar):
        """Выбор директории."""
        directory = filedialog.askdirectory(initialdir=var.get())
        if directory:
            var.set(directory)

    def apply_settings(self):
        """Применение настроек."""
        try:
            # Сбор всех настроек
            self.current_settings = {
                "appearance": {
                    "theme": self.theme_var.get(),
                    "color_scheme": self.color_var.get(),
                    "font_family": self.font_family_var.get(),
                    "font_size": self.font_size_var.get(),
                    "transparency": self.transparency_var.get()
                },
                "editor": {
                    "tab_size": self.tab_size_var.get(),
                    "auto_indent": self.auto_indent_var.get(),
                    "line_numbers": self.line_numbers_var.get(),
                    "syntax_highlighting": self.syntax_highlighting_var.get(),
                    "word_wrap": self.word_wrap_var.get(),
                    "auto_save": self.auto_save_var.get(),
                    "auto_save_interval": self.auto_save_interval_var.get()
                },
                "github": {
                    "token": self.github_token_var.get(),
                    "default_model": self.default_model_var.get(),
                    "api_timeout": self.api_timeout_var.get(),
                    "max_retries": self.max_retries_var.get()
                },
                "server": {
                    "host": self.server_host_var.get(),
                    "port": self.server_port_var.get(),
                    "auto_start": self.auto_start_var.get(),
                    "log_level": self.log_level_var.get()
                },
                "workflow": {
                    "auto_save": self.workflow_auto_save_var.get(),
                    "template_directory": self.template_dir_var.get(),
                    "output_directory": self.output_dir_var.get()
                },
                "advanced": {
                    "debug_mode": self.debug_mode_var.get(),
                    "telemetry": self.telemetry_var.get(),
                    "auto_update": self.auto_update_var.get(),
                    "backup_settings": self.backup_settings_var.get()
                }
            }

            # Сохранение настроек
            self.save_settings()

            # Применение изменений темы
            if hasattr(self, 'theme_var'):
                ctk.set_appearance_mode(self.theme_var.get())

            if hasattr(self, 'color_var'):
                ctk.set_default_color_theme(self.color_var.get())

            messagebox.showinfo("Успех", "Настройки применены успешно!")
            self.settings_window.destroy()

        except Exception as e:
            self.logger.error(f"Ошибка применения настроек: {e}")
            messagebox.showerror(
                "Ошибка", f"Не удалось применить настройки: {e}")

    def cancel_settings(self):
        """Отмена изменений."""
        self.settings_window.destroy()

    def reset_settings(self):
        """Сброс настроек к значениям по умолчанию."""
        if messagebox.askyesno("Подтверждение", "Сбросить все настройки к значениям по умолчанию?"):
            self.current_settings = self.default_settings.copy()
            self.save_settings()
            messagebox.showinfo(
                "Успех", "Настройки сброшены к значениям по умолчанию!")
            self.settings_window.destroy()

    def get_setting(self, path: str, default=None):
        """Получение настройки по пути (например, 'appearance.theme')."""
        keys = path.split('.')
        value = self.current_settings

        try:
            for key in keys:
                value = value[key]
            return value
        except (KeyError, TypeError):
            return default

    def set_setting(self, path: str, value):
        """Установка настройки по пути."""
        keys = path.split('.')
        settings = self.current_settings

        for key in keys[:-1]:
            if key not in settings:
                settings[key] = {}
            settings = settings[key]

        settings[keys[-1]] = value
