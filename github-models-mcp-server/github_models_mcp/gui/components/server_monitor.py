#!/usr/bin/env python3
"""
Server Monitor Component
Компонент для мониторинга состояния MCP сервера
"""

import tkinter as tk
from tkinter import ttk
import customtkinter as ctk
import threading
import time
import psutil
import json
import subprocess
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime


class ServerMonitor:
    """Мониторинг состояния MCP сервера."""

    def __init__(self, parent_frame: ctk.CTkFrame, on_status_change=None):
        """
        Инициализация монитора сервера.

        Args:
            parent_frame: Родительский фрейм
            on_status_change: Колбэк для изменения статуса
        """
        self.parent_frame = parent_frame
        self.on_status_change = on_status_change
        self.monitoring_active = False
        self.server_process: Optional[subprocess.Popen] = None
        self.server_pid: Optional[int] = None

        # Переменные для отображения
        self.status_var = tk.StringVar(value="Остановлен")
        self.uptime_var = tk.StringVar(value="00:00:00")
        self.cpu_var = tk.StringVar(value="0%")
        self.memory_var = tk.StringVar(value="0 MB")
        self.connections_var = tk.StringVar(value="0")

        # Статистика
        self.start_time: Optional[datetime] = None
        self.requests_count = 0
        self.errors_count = 0

        self.logger = logging.getLogger(__name__)
        self.create_interface()

    def create_interface(self):
        """Создание интерфейса монитора."""
        # Основной фрейм
        self.main_frame = ctk.CTkFrame(self.parent_frame)
        self.main_frame.pack(fill="both", expand=True, padx=5, pady=5)

        # Заголовок
        title_label = ctk.CTkLabel(
            self.main_frame,
            text="Мониторинг сервера",
            font=ctk.CTkFont(size=16, weight="bold")
        )
        title_label.pack(pady=(10, 5))

        # Панель управления
        control_frame = ctk.CTkFrame(self.main_frame)
        control_frame.pack(fill="x", padx=10, pady=5)

        # Кнопки управления
        button_frame = ctk.CTkFrame(control_frame)
        button_frame.pack(side="left", padx=5, pady=5)

        self.start_btn = ctk.CTkButton(
            button_frame,
            text="Запустить",
            command=self.start_server,
            fg_color="green",
            hover_color="darkgreen",
            width=100
        )
        self.start_btn.pack(side="left", padx=2)

        self.stop_btn = ctk.CTkButton(
            button_frame,
            text="Остановить",
            command=self.stop_server,
            fg_color="red",
            hover_color="darkred",
            width=100,
            state="disabled"
        )
        self.stop_btn.pack(side="left", padx=2)

        self.restart_btn = ctk.CTkButton(
            button_frame,
            text="Перезапустить",
            command=self.restart_server,
            fg_color="orange",
            hover_color="darkorange",
            width=100,
            state="disabled"
        )
        self.restart_btn.pack(side="left", padx=2)

        # Индикатор статуса
        status_frame = ctk.CTkFrame(control_frame)
        status_frame.pack(side="right", padx=5, pady=5)

        status_label = ctk.CTkLabel(status_frame, text="Статус:")
        status_label.pack(side="left", padx=5)

        self.status_indicator = ctk.CTkLabel(
            status_frame,
            textvariable=self.status_var,
            font=ctk.CTkFont(weight="bold")
        )
        self.status_indicator.pack(side="left", padx=5)

        # Создание вкладок для различных метрик
        self.notebook = ttk.Notebook(self.main_frame)
        self.notebook.pack(fill="both", expand=True, padx=10, pady=5)

        # Вкладка общей информации
        self.create_overview_tab()

        # Вкладка производительности
        self.create_performance_tab()

        # Вкладка логов
        self.create_logs_tab()

        # Вкладка конфигурации
        self.create_config_tab()

    def create_overview_tab(self):
        """Создание вкладки общей информации."""
        overview_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(overview_frame, text="Обзор")

        # Основные метрики
        metrics_frame = ctk.CTkFrame(overview_frame)
        metrics_frame.pack(fill="x", padx=10, pady=10)

        # Время работы
        uptime_frame = ctk.CTkFrame(metrics_frame)
        uptime_frame.pack(fill="x", pady=2)

        ctk.CTkLabel(uptime_frame, text="Время работы:",
                     width=120).pack(side="left", padx=5)
        ctk.CTkLabel(uptime_frame, textvariable=self.uptime_var).pack(
            side="left", padx=5)

        # CPU
        cpu_frame = ctk.CTkFrame(metrics_frame)
        cpu_frame.pack(fill="x", pady=2)

        ctk.CTkLabel(cpu_frame, text="Загрузка CPU:",
                     width=120).pack(side="left", padx=5)
        ctk.CTkLabel(cpu_frame, textvariable=self.cpu_var).pack(
            side="left", padx=5)

        # Память
        memory_frame = ctk.CTkFrame(metrics_frame)
        memory_frame.pack(fill="x", pady=2)

        ctk.CTkLabel(memory_frame, text="Память:",
                     width=120).pack(side="left", padx=5)
        ctk.CTkLabel(memory_frame, textvariable=self.memory_var).pack(
            side="left", padx=5)

        # Подключения
        conn_frame = ctk.CTkFrame(metrics_frame)
        conn_frame.pack(fill="x", pady=2)

        ctk.CTkLabel(conn_frame, text="Подключения:",
                     width=120).pack(side="left", padx=5)
        ctk.CTkLabel(conn_frame, textvariable=self.connections_var).pack(
            side="left", padx=5)

        # Статистика запросов
        stats_frame = ctk.CTkFrame(overview_frame)
        stats_frame.pack(fill="x", padx=10, pady=5)

        stats_title = ctk.CTkLabel(
            stats_frame,
            text="Статистика",
            font=ctk.CTkFont(size=14, weight="bold")
        )
        stats_title.pack(pady=5)

        self.requests_label = ctk.CTkLabel(stats_frame, text="Запросы: 0")
        self.requests_label.pack(pady=2)

        self.errors_label = ctk.CTkLabel(stats_frame, text="Ошибки: 0")
        self.errors_label.pack(pady=2)

    def create_performance_tab(self):
        """Создание вкладки производительности."""
        perf_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(perf_frame, text="Производительность")

        # Графики производительности (упрощенная версия)
        self.perf_text = ctk.CTkTextbox(perf_frame, height=400)
        self.perf_text.pack(fill="both", expand=True, padx=10, pady=10)

        # Кнопка обновления
        refresh_btn = ctk.CTkButton(
            perf_frame,
            text="Обновить",
            command=self.update_performance_data
        )
        refresh_btn.pack(pady=5)

    def create_logs_tab(self):
        """Создание вкладки логов."""
        logs_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(logs_frame, text="Логи")

        # Панель управления логами
        log_control_frame = ctk.CTkFrame(logs_frame)
        log_control_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkButton(
            log_control_frame,
            text="Очистить логи",
            command=self.clear_logs
        ).pack(side="left", padx=5)

        ctk.CTkButton(
            log_control_frame,
            text="Сохранить логи",
            command=self.save_logs
        ).pack(side="left", padx=5)

        # Область логов
        self.logs_text = ctk.CTkTextbox(logs_frame, height=400)
        self.logs_text.pack(fill="both", expand=True, padx=10, pady=5)

    def create_config_tab(self):
        """Создание вкладки конфигурации."""
        config_frame = ctk.CTkFrame(self.notebook)
        self.notebook.add(config_frame, text="Конфигурация")

        # Настройки сервера
        settings_frame = ctk.CTkFrame(config_frame)
        settings_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(
            settings_frame,
            text="Настройки сервера",
            font=ctk.CTkFont(size=14, weight="bold")
        ).pack(pady=5)

        # Порт
        port_frame = ctk.CTkFrame(settings_frame)
        port_frame.pack(fill="x", pady=2)

        ctk.CTkLabel(port_frame, text="Порт:",
                     width=100).pack(side="left", padx=5)
        self.port_entry = ctk.CTkEntry(port_frame, placeholder_text="3000")
        self.port_entry.pack(side="left", padx=5)

        # Хост
        host_frame = ctk.CTkFrame(settings_frame)
        host_frame.pack(fill="x", pady=2)

        ctk.CTkLabel(host_frame, text="Хост:",
                     width=100).pack(side="left", padx=5)
        self.host_entry = ctk.CTkEntry(
            host_frame, placeholder_text="localhost")
        self.host_entry.pack(side="left", padx=5)

        # Кнопка применения настроек
        apply_btn = ctk.CTkButton(
            settings_frame,
            text="Применить настройки",
            command=self.apply_settings
        )
        apply_btn.pack(pady=10)

    def start_server(self):
        """Запуск MCP сервера."""
        try:
            # Команда для запуска сервера
            server_path = "python -m src.github_models_server"

            self.server_process = subprocess.Popen(
                server_path,
                shell=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                cwd="../"
            )

            self.server_pid = self.server_process.pid
            self.start_time = datetime.now()

            # Обновление UI
            self.status_var.set("Работает")
            self.start_btn.configure(state="disabled")
            self.stop_btn.configure(state="normal")
            self.restart_btn.configure(state="normal")

            # Запуск мониторинга
            self.start_monitoring()

            self.logger.info(f"MCP сервер запущен (PID: {self.server_pid})")
            self.add_log(f"Сервер запущен (PID: {self.server_pid})")

            if self.on_status_change:
                self.on_status_change("running")

        except Exception as e:
            self.logger.error(f"Ошибка запуска сервера: {e}")
            self.add_log(f"Ошибка запуска: {e}")

    def stop_server(self):
        """Остановка MCP сервера."""
        try:
            if self.server_process:
                self.server_process.terminate()
                self.server_process.wait(timeout=5)

            self.server_process = None
            self.server_pid = None
            self.start_time = None

            # Остановка мониторинга
            self.stop_monitoring()

            # Обновление UI
            self.status_var.set("Остановлен")
            self.start_btn.configure(state="normal")
            self.stop_btn.configure(state="disabled")
            self.restart_btn.configure(state="disabled")

            # Сброс метрик
            self.uptime_var.set("00:00:00")
            self.cpu_var.set("0%")
            self.memory_var.set("0 MB")
            self.connections_var.set("0")

            self.logger.info("MCP сервер остановлен")
            self.add_log("Сервер остановлен")

            if self.on_status_change:
                self.on_status_change("stopped")

        except Exception as e:
            self.logger.error(f"Ошибка остановки сервера: {e}")
            self.add_log(f"Ошибка остановки: {e}")

    def restart_server(self):
        """Перезапуск MCP сервера."""
        self.add_log("Перезапуск сервера...")
        self.stop_server()
        time.sleep(2)
        self.start_server()

    def start_monitoring(self):
        """Запуск мониторинга."""
        self.monitoring_active = True
        monitor_thread = threading.Thread(
            target=self._monitor_loop, daemon=True)
        monitor_thread.start()

    def stop_monitoring(self):
        """Остановка мониторинга."""
        self.monitoring_active = False

    def _monitor_loop(self):
        """Цикл мониторинга."""
        while self.monitoring_active:
            try:
                self.update_metrics()
                time.sleep(1)
            except Exception as e:
                self.logger.error(f"Ошибка мониторинга: {e}")

    def update_metrics(self):
        """Обновление метрик."""
        try:
            if self.server_pid and psutil.pid_exists(self.server_pid):
                process = psutil.Process(self.server_pid)

                # CPU
                cpu_percent = process.cpu_percent()
                self.cpu_var.set(f"{cpu_percent:.1f}%")

                # Память
                memory_info = process.memory_info()
                memory_mb = memory_info.rss / 1024 / 1024
                self.memory_var.set(f"{memory_mb:.1f} MB")

                # Время работы
                if self.start_time:
                    uptime = datetime.now() - self.start_time
                    uptime_str = str(uptime).split('.')[0]
                    self.uptime_var.set(uptime_str)

                # Подключения (мок)
                connections = len(process.connections())
                self.connections_var.set(str(connections))

        except (psutil.NoSuchProcess, psutil.AccessDenied):
            # Процесс больше не существует
            self.stop_server()

    def update_performance_data(self):
        """Обновление данных производительности."""
        if self.server_pid and psutil.pid_exists(self.server_pid):
            try:
                process = psutil.Process(self.server_pid)

                # Сбор данных о производительности
                perf_data = {
                    "Время": datetime.now().strftime("%H:%M:%S"),
                    "CPU": f"{process.cpu_percent():.1f}%",
                    "Память": f"{process.memory_info().rss / 1024 / 1024:.1f} MB",
                    "Threads": process.num_threads(),
                    "Открытые файлы": len(process.open_files()),
                    "Сетевые соединения": len(process.connections())
                }

                # Обновление текста
                perf_text = "Данные производительности:\n\n"
                for key, value in perf_data.items():
                    perf_text += f"{key}: {value}\n"

                self.perf_text.delete("1.0", "end")
                self.perf_text.insert("1.0", perf_text)

            except (psutil.NoSuchProcess, psutil.AccessDenied) as e:
                self.perf_text.delete("1.0", "end")
                self.perf_text.insert("1.0", f"Ошибка получения данных: {e}")
        else:
            self.perf_text.delete("1.0", "end")
            self.perf_text.insert("1.0", "Сервер не запущен")

    def add_log(self, message: str):
        """Добавление записи в логи."""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        log_entry = f"[{timestamp}] {message}\n"

        self.logs_text.insert("end", log_entry)
        self.logs_text.see("end")

    def clear_logs(self):
        """Очистка логов."""
        self.logs_text.delete("1.0", "end")

    def save_logs(self):
        """Сохранение логов в файл."""
        try:
            from tkinter import filedialog
            filename = filedialog.asksaveasfilename(
                defaultextension=".log",
                filetypes=[("Log files", "*.log"), ("Text files", "*.txt")]
            )

            if filename:
                logs_content = self.logs_text.get("1.0", "end")
                with open(filename, 'w', encoding='utf-8') as f:
                    f.write(logs_content)

                self.add_log(f"Логи сохранены в {filename}")

        except Exception as e:
            self.logger.error(f"Ошибка сохранения логов: {e}")

    def apply_settings(self):
        """Применение настроек сервера."""
        # Заглушка для применения настроек
        self.add_log("Настройки применены")

    def get_server_status(self) -> Dict[str, Any]:
        """Получение статуса сервера."""
        return {
            "status": self.status_var.get(),
            "pid": self.server_pid,
            "uptime": self.uptime_var.get(),
            "cpu": self.cpu_var.get(),
            "memory": self.memory_var.get(),
            "connections": self.connections_var.get(),
            "requests": self.requests_count,
            "errors": self.errors_count
        }
