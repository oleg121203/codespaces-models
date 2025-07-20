"""
Компонент интерфейса чата для общения с GitHub Models
"""

import tkinter as tk
from tkinter import ttk, scrolledtext
import customtkinter as ctk
import threading
import asyncio
from datetime import datetime
from typing import List, Dict, Optional


class ChatInterface:
    """Интерфейс чата для общения с GitHub Models."""

    def __init__(self, parent, main_app):
        self.parent = parent
        self.main_app = main_app
        self.chat_history: List[Dict] = []

        # Создание интерфейса
        self.create_interface()

        # Добавление приветственного сообщения
        self.add_system_message(
            "Добро пожаловать в GitHub Models Chat! Я готов помочь с анализом кода и ответами на вопросы.")

    def create_interface(self):
        """Создание интерфейса чата."""
        # Заголовок
        header_frame = ctk.CTkFrame(self.parent)
        header_frame.pack(fill="x", padx=5, pady=5)

        ctk.CTkLabel(
            header_frame,
            text="💬 Chat с GitHub Models",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(side="left", padx=10, pady=5)

        # Выбор модели для чата
        model_frame = ctk.CTkFrame(header_frame)
        model_frame.pack(side="right", padx=10, pady=5)

        ctk.CTkLabel(model_frame, text="Модель:").pack(side="left", padx=5)
        self.chat_model_var = tk.StringVar(
            value=self.main_app.selected_model.get())
        model_combo = ctk.CTkComboBox(
            model_frame,
            values=["gpt-4o", "gpt-4o-mini", "o1-preview", "o1-mini"],
            variable=self.chat_model_var,
            width=120
        )
        model_combo.pack(side="left", padx=5)

        # Кнопка очистки чата
        ctk.CTkButton(
            model_frame,
            text="🗑️ Очистить",
            command=self.clear_chat,
            width=80
        ).pack(side="left", padx=5)

        # Основная область чата
        chat_frame = ctk.CTkFrame(self.parent)
        chat_frame.pack(fill="both", expand=True, padx=5, pady=5)

        # Область отображения сообщений
        self.create_chat_display(chat_frame)

        # Область ввода сообщения
        self.create_input_area(chat_frame)

    def create_chat_display(self, parent):
        """Создание области отображения сообщений."""
        # Контейнер для скролла
        scroll_frame = ctk.CTkFrame(parent)
        scroll_frame.pack(fill="both", expand=True, padx=5, pady=5)

        # Создание текстового виджета для чата
        self.chat_display = tk.Text(
            scroll_frame,
            wrap="word",
            state="disabled",
            font=('Segoe UI', 10),
            background='#1e1e1e',
            foreground='#d4d4d4',
            relief="flat",
            borderwidth=0,
            padx=10,
            pady=10
        )

        # Скроллбар
        scrollbar = ttk.Scrollbar(
            scroll_frame, orient="vertical", command=self.chat_display.yview)
        self.chat_display.configure(yscrollcommand=scrollbar.set)

        # Размещение виджетов
        self.chat_display.pack(side="left", fill="both", expand=True)
        scrollbar.pack(side="right", fill="y")

        # Настройка тегов для стилизации сообщений
        self.setup_chat_tags()

    def setup_chat_tags(self):
        """Настройка тегов для стилизации сообщений."""
        # Тег для сообщений пользователя
        self.chat_display.tag_config(
            "user_message",
            foreground="#4fc3f7",
            font=('Segoe UI', 10, 'bold')
        )

        # Тег для сообщений AI
        self.chat_display.tag_config(
            "ai_message",
            foreground="#81c784",
            font=('Segoe UI', 10, 'bold')
        )

        # Тег для системных сообщений
        self.chat_display.tag_config(
            "system_message",
            foreground="#ffb74d",
            font=('Segoe UI', 9, 'italic')
        )

        # Тег для временных меток
        self.chat_display.tag_config(
            "timestamp",
            foreground="#888888",
            font=('Segoe UI', 8)
        )

        # Тег для кода
        self.chat_display.tag_config(
            "code",
            background="#2d2d2d",
            foreground="#f8f8f2",
            font=('Consolas', 9),
            relief="solid",
            borderwidth=1
        )

        # Тег для ошибок
        self.chat_display.tag_config(
            "error",
            foreground="#f44747",
            font=('Segoe UI', 10, 'bold')
        )

    def create_input_area(self, parent):
        """Создание области ввода сообщения."""
        input_frame = ctk.CTkFrame(parent)
        input_frame.pack(fill="x", padx=5, pady=5)

        # Поле ввода сообщения
        self.message_entry = ctk.CTkTextbox(
            input_frame,
            height=80,
            wrap="word",
            font=('Segoe UI', 10)
        )
        self.message_entry.pack(side="left", fill="both",
                                expand=True, padx=5, pady=5)

        # Фрейм для кнопок
        buttons_frame = ctk.CTkFrame(input_frame)
        buttons_frame.pack(side="right", fill="y", padx=5, pady=5)

        # Кнопка отправки
        send_button = ctk.CTkButton(
            buttons_frame,
            text="📤 Отправить",
            command=self.send_message,
            width=100,
            height=35
        )
        send_button.pack(pady=2)

        # Кнопка "Анализ кода"
        analyze_button = ctk.CTkButton(
            buttons_frame,
            text="🔍 Анализ кода",
            command=self.analyze_current_code,
            width=100,
            height=35
        )
        analyze_button.pack(pady=2)

        # Привязка Enter для отправки сообщения
        self.message_entry.bind(
            "<Control-Return>", lambda e: self.send_message())

        # Добавление подсказки
        self.message_entry.insert(
            "1.0", "Введите ваш вопрос здесь... (Ctrl+Enter для отправки)")
        self.message_entry.bind("<FocusIn>", self.clear_placeholder)
        self.message_entry.bind("<FocusOut>", self.add_placeholder)

    def clear_placeholder(self, event=None):
        """Очистка placeholder'а при фокусе."""
        current_text = self.message_entry.get("1.0", "end-1c")
        if current_text == "Введите ваш вопрос здесь... (Ctrl+Enter для отправки)":
            self.message_entry.delete("1.0", "end")

    def add_placeholder(self, event=None):
        """Добавление placeholder'а при потере фокуса."""
        current_text = self.message_entry.get("1.0", "end-1c").strip()
        if not current_text:
            self.message_entry.insert(
                "1.0", "Введите ваш вопрос здесь... (Ctrl+Enter для отправки)")

    def send_message(self):
        """Отправка сообщения."""
        message = self.message_entry.get("1.0", "end-1c").strip()

        # Проверка на placeholder
        if not message or message == "Введите ваш вопрос здесь... (Ctrl+Enter для отправки)":
            return

        # Добавление сообщения пользователя
        self.add_message("user", message)

        # Очистка поля ввода
        self.message_entry.delete("1.0", "end")

        # Отправка запроса к AI в отдельном потоке
        threading.Thread(target=self.process_ai_request,
                         args=(message,), daemon=True).start()

    def analyze_current_code(self):
        """Анализ текущего кода в редакторе."""
        if hasattr(self.main_app, 'code_editor'):
            code_content = self.main_app.code_editor.get_current_content()
            if code_content.strip():
                analysis_request = f"Проанализируй этот код и предложи улучшения:\\n\\n```python\\n{code_content}\\n```"
                self.add_message("user", "Анализ текущего кода")
                threading.Thread(target=self.process_ai_request, args=(
                    analysis_request,), daemon=True).start()
            else:
                self.add_system_message(
                    "Нет кода для анализа. Откройте файл в редакторе.")
        else:
            self.add_system_message("Редактор кода недоступен.")

    def process_ai_request(self, message):
        """Обработка запроса к AI."""
        try:
            # Показать индикатор загрузки
            self.main_app.root.after(
                0, lambda: self.add_system_message("🤔 Обрабатываю запрос..."))

            if self.main_app.reasoning_agent:
                # Здесь будет реальный вызов AI
                # response = await self.main_app.reasoning_agent.process_request(message)

                # Пока что используем заглушку
                import time
                time.sleep(2)  # Имитация задержки

                response = self.generate_mock_response(message)

                # Отображение ответа
                self.main_app.root.after(
                    0, lambda: self.add_message("ai", response))
            else:
                error_message = "❌ Подключение к GitHub Models не настроено. Проверьте настройки."
                self.main_app.root.after(
                    0, lambda: self.add_message("error", error_message))

        except Exception as e:
            error_message = f"❌ Ошибка при обработке запроса: {str(e)}"
            self.main_app.root.after(
                0, lambda: self.add_message("error", error_message))

    def generate_mock_response(self, message):
        """Генерация mock ответа для демонстрации."""
        if "анализ" in message.lower() or "код" in message.lower():
            return """Анализ кода:

🔍 **Структура и читаемость:**
- Код хорошо структурирован
- Рекомендуется добавить больше комментариев
- Имена переменных информативны

⚡ **Производительность:**
- Можно оптимизировать циклы
- Рассмотрите использование генераторов
- Добавьте кэширование для часто вызываемых функций

🛡️ **Безопасность:**
- Добавьте валидацию входных данных
- Обработка исключений выглядит хорошо

📋 **Рекомендации:**
1. Добавить типизацию (type hints)
2. Написать unit тесты
3. Добавить docstrings к функциям"""

        elif "привет" in message.lower() or "hello" in message.lower():
            return "Привет! Я AI ассистент на базе GitHub Models. Могу помочь с анализом кода, ответить на вопросы по программированию и дать рекомендации по улучшению кода. Что вас интересует?"

        elif "как" in message.lower() and ("работа" in message.lower() or "дела" in message.lower()):
            return "Отлично работаю! Готов помочь с вашими задачами программирования. Могу проанализировать код, объяснить алгоритмы, предложить улучшения или ответить на технические вопросы."

        else:
            return f"""Спасибо за ваш вопрос: "{message}"

Я понимаю, что вы спрашиваете о программировании. Вот что я могу предложить:

🔧 **Возможности:**
- Анализ и ревью кода
- Объяснение алгоритмов
- Помощь с отладкой
- Рекомендации по архитектуре
- Генерация тестов

💡 **Совет:** Для более точного ответа, пожалуйста, предоставьте больше контекста или покажите код, с которым работаете."""

    def add_message(self, sender, message):
        """Добавление сообщения в чат."""
        timestamp = datetime.now().strftime("%H:%M:%S")

        # Определение тега для отправителя
        if sender == "user":
            sender_tag = "user_message"
            sender_name = "Вы"
        elif sender == "ai":
            sender_tag = "ai_message"
            sender_name = f"AI ({self.chat_model_var.get()})"
        elif sender == "error":
            sender_tag = "error"
            sender_name = "Ошибка"
        else:
            sender_tag = "system_message"
            sender_name = "Система"

        # Включение редактирования
        self.chat_display.config(state="normal")

        # Добавление временной метки и отправителя
        self.chat_display.insert("end", f"[{timestamp}] ", "timestamp")
        self.chat_display.insert("end", f"{sender_name}: ", sender_tag)

        # Обработка форматирования сообщения
        self.format_and_insert_message(message)

        self.chat_display.insert("end", "\\n\\n")

        # Отключение редактирования
        self.chat_display.config(state="disabled")

        # Прокрутка к последнему сообщению
        self.chat_display.see("end")

        # Сохранение в историю
        self.chat_history.append({
            "timestamp": timestamp,
            "sender": sender,
            "message": message
        })

    def format_and_insert_message(self, message):
        """Форматирование и вставка сообщения с поддержкой markdown-подобного синтаксиса."""
        lines = message.split('\\n')

        for line in lines:
            if line.strip():
                # Обработка кода в блоках ```
                if line.strip().startswith('```') and line.strip().endswith('```'):
                    code = line.strip()[3:-3]
                    self.chat_display.insert("end", code, "code")
                elif '```' in line:
                    parts = line.split('```')
                    for i, part in enumerate(parts):
                        if i % 2 == 0:
                            self.chat_display.insert("end", part)
                        else:
                            self.chat_display.insert("end", part, "code")
                # Обработка заголовков
                elif line.strip().startswith('**') and line.strip().endswith('**'):
                    self.chat_display.insert(
                        "end", line.strip()[2:-2], "ai_message")
                # Обработка списков
                elif line.strip().startswith('- ') or line.strip().startswith('• '):
                    self.chat_display.insert("end", line)
                elif line.strip().startswith(('1.', '2.', '3.', '4.', '5.')):
                    self.chat_display.insert("end", line)
                # Обычный текст
                else:
                    self.chat_display.insert("end", line)

            self.chat_display.insert("end", "\\n")

    def add_system_message(self, message):
        """Добавление системного сообщения."""
        self.add_message("system", message)

    def clear_chat(self):
        """Очистка чата."""
        self.chat_display.config(state="normal")
        self.chat_display.delete("1.0", "end")
        self.chat_display.config(state="disabled")
        self.chat_history.clear()
        self.add_system_message("Чат очищен.")

    def export_chat(self, filename):
        """Экспорт истории чата в файл."""
        try:
            with open(filename, 'w', encoding='utf-8') as f:
                f.write("# История чата GitHub Models\\n\\n")
                for entry in self.chat_history:
                    f.write(
                        f"**[{entry['timestamp']}] {entry['sender'].title()}:**\\n")
                    f.write(f"{entry['message']}\\n\\n")
                    f.write("---\\n\\n")
            return True
        except Exception as e:
            print(f"Ошибка экспорта чата: {e}")
            return False

    def get_chat_context(self, last_n_messages=5):
        """Получение контекста последних сообщений для AI."""
        recent_messages = self.chat_history[-last_n_messages:] if len(
            self.chat_history) > last_n_messages else self.chat_history

        context = []
        for msg in recent_messages:
            if msg['sender'] in ['user', 'ai']:
                role = 'user' if msg['sender'] == 'user' else 'assistant'
                context.append({
                    'role': role,
                    'content': msg['message']
                })

        return context
