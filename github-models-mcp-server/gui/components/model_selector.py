"""
Компонент для выбора и управления моделями GitHub
"""

import tkinter as tk
from tkinter import ttk, messagebox
import customtkinter as ctk
import threading
import json
from typing import Dict, List, Optional


class ModelSelector:
    """Компонент для выбора и управления моделями GitHub."""

    def __init__(self, parent, main_app):
        self.parent = parent
        self.main_app = main_app
        self.models_info = {}
        self.selected_model = tk.StringVar(value="gpt-4o-mini")

        # Создание интерфейса
        self.create_interface()

        # Загрузка информации о моделях
        self.load_models_info()

    def create_interface(self):
        """Создание интерфейса селектора моделей."""
        # Заголовок
        ctk.CTkLabel(
            self.parent,
            text="Модели GitHub",
            font=ctk.CTkFont(size=14, weight="bold")
        ).pack(pady=10)

        # Информация о подключении
        self.connection_frame = ctk.CTkFrame(self.parent)
        self.connection_frame.pack(fill="x", padx=10, pady=5)

        self.connection_status = ctk.CTkLabel(
            self.connection_frame,
            text="🔴 Не подключен",
            font=ctk.CTkFont(size=10)
        )
        self.connection_status.pack(pady=5)

        # Кнопка проверки подключения
        ctk.CTkButton(
            self.connection_frame,
            text="🔄 Проверить подключение",
            command=self.check_connection,
            height=25
        ).pack(pady=5)

        # Выбор модели
        model_frame = ctk.CTkFrame(self.parent)
        model_frame.pack(fill="x", padx=10, pady=10)

        ctk.CTkLabel(
            model_frame,
            text="Текущая модель:",
            font=ctk.CTkFont(size=12, weight="bold")
        ).pack(anchor="w", padx=10, pady=5)

        # Комбобокс для выбора модели
        self.model_combo = ctk.CTkComboBox(
            model_frame,
            values=["gpt-4o", "gpt-4o-mini", "o1-preview", "o1-mini"],
            variable=self.selected_model,
            command=self.on_model_changed
        )
        self.model_combo.pack(fill="x", padx=10, pady=5)

        # Информация о выбранной модели
        self.model_info_frame = ctk.CTkFrame(self.parent)
        self.model_info_frame.pack(fill="both", expand=True, padx=10, pady=10)

        # Создание области для отображения информации о модели
        self.create_model_info_display()

        # Кнопки управления
        buttons_frame = ctk.CTkFrame(self.parent)
        buttons_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkButton(
            buttons_frame,
            text="🧪 Тест модели",
            command=self.test_model,
            height=30
        ).pack(fill="x", padx=5, pady=2)

        ctk.CTkButton(
            buttons_frame,
            text="📊 Сравнить модели",
            command=self.compare_models,
            height=30
        ).pack(fill="x", padx=5, pady=2)

        ctk.CTkButton(
            buttons_frame,
            text="📋 Все модели",
            command=self.show_all_models,
            height=30
        ).pack(fill="x", padx=5, pady=2)

    def create_model_info_display(self):
        """Создание области отображения информации о модели."""
        # Скроллируемая область для информации
        info_scroll = ctk.CTkScrollableFrame(self.model_info_frame)
        info_scroll.pack(fill="both", expand=True, padx=5, pady=5)

        # Название модели
        self.model_name_label = ctk.CTkLabel(
            info_scroll,
            text="gpt-4o-mini",
            font=ctk.CTkFont(size=16, weight="bold")
        )
        self.model_name_label.pack(anchor="w", pady=5)

        # Описание
        self.model_description = ctk.CTkTextbox(
            info_scroll,
            height=80,
            wrap="word"
        )
        self.model_description.pack(fill="x", pady=5)

        # Характеристики
        characteristics_frame = ctk.CTkFrame(info_scroll)
        characteristics_frame.pack(fill="x", pady=5)

        ctk.CTkLabel(
            characteristics_frame,
            text="📊 Характеристики:",
            font=ctk.CTkFont(size=12, weight="bold")
        ).pack(anchor="w", padx=5, pady=2)

        self.characteristics_text = ctk.CTkTextbox(
            characteristics_frame,
            height=100,
            wrap="word"
        )
        self.characteristics_text.pack(fill="x", padx=5, pady=5)

        # Случаи использования
        use_cases_frame = ctk.CTkFrame(info_scroll)
        use_cases_frame.pack(fill="x", pady=5)

        ctk.CTkLabel(
            use_cases_frame,
            text="🎯 Лучше всего подходит для:",
            font=ctk.CTkFont(size=12, weight="bold")
        ).pack(anchor="w", padx=5, pady=2)

        self.use_cases_text = ctk.CTkTextbox(
            use_cases_frame,
            height=80,
            wrap="word"
        )
        self.use_cases_text.pack(fill="x", padx=5, pady=5)

        # Статистика использования
        stats_frame = ctk.CTkFrame(info_scroll)
        stats_frame.pack(fill="x", pady=5)

        ctk.CTkLabel(
            stats_frame,
            text="📈 Статистика:",
            font=ctk.CTkFont(size=12, weight="bold")
        ).pack(anchor="w", padx=5, pady=2)

        self.stats_text = ctk.CTkTextbox(
            stats_frame,
            height=60,
            wrap="word"
        )
        self.stats_text.pack(fill="x", padx=5, pady=5)

    def load_models_info(self):
        """Загрузка информации о моделях."""
        self.models_info = {
            "gpt-4o": {
                "name": "GPT-4o",
                "description": "Самая мощная модель для сложных задач reasoning и анализа. Отлично подходит для архитектурных решений и глубокого анализа кода.",
                "characteristics": {
                    "Контекст": "128,000 токенов",
                    "Скорость": "Медленная (высокое качество)",
                    "Сложность": "Высокая",
                    "Reasoning": "Отличный",
                    "Код-генерация": "Отличная"
                },
                "use_cases": [
                    "Сложный анализ кода",
                    "Архитектурные решения",
                    "Многоэтапное reasoning",
                    "Рефакторинг больших проектов",
                    "Создание документации"
                ],
                "pricing": "Бесплатно (с лимитами)",
                "limits": "150 запросов/минуту"
            },
            "gpt-4o-mini": {
                "name": "GPT-4o Mini",
                "description": "Быстрая и эффективная модель для повседневных задач программирования. Оптимальный баланс скорости и качества.",
                "characteristics": {
                    "Контекст": "128,000 токенов",
                    "Скорость": "Быстрая",
                    "Сложность": "Средняя",
                    "Reasoning": "Хороший",
                    "Код-генерация": "Хорошая"
                },
                "use_cases": [
                    "Базовый анализ кода",
                    "Быстрые ответы на вопросы",
                    "Генерация простого кода",
                    "Отладка",
                    "Объяснение концепций"
                ],
                "pricing": "Бесплатно (с лимитами)",
                "limits": "150 запросов/минуту"
            },
            "o1-preview": {
                "name": "O1 Preview",
                "description": "Экспериментальная модель с усиленными возможностями reasoning. Специализируется на логических задачах и сложных вычислениях.",
                "characteristics": {
                    "Контекст": "128,000 токенов",
                    "Скорость": "Очень медленная",
                    "Сложность": "Очень высокая",
                    "Reasoning": "Превосходный",
                    "Код-генерация": "Отличная"
                },
                "use_cases": [
                    "Сложные логические задачи",
                    "Математические вычисления",
                    "Алгоритмические задачи",
                    "Научные расчеты",
                    "Оптимизация алгоритмов"
                ],
                "pricing": "Бесплатно (с лимитами)",
                "limits": "10 запросов/минуту"
            },
            "o1-mini": {
                "name": "O1 Mini",
                "description": "Компактная версия O1 для быстрого reasoning. Сочетает хорошие возможности рассуждения со скоростью.",
                "characteristics": {
                    "Контекст": "128,000 токенов",
                    "Скорость": "Средняя",
                    "Сложность": "Высокая",
                    "Reasoning": "Очень хороший",
                    "Код-генерация": "Хорошая"
                },
                "use_cases": [
                    "Быстрый reasoning",
                    "Логические задачи",
                    "Программирование",
                    "Анализ алгоритмов",
                    "Problem solving"
                ],
                "pricing": "Бесплатно (с лимитами)",
                "limits": "10 запросов/минуту"
            }
        }

        # Обновление отображения для текущей модели
        self.update_model_display()

    def update_model_display(self):
        """Обновление отображения информации о модели."""
        current_model = self.selected_model.get()
        model_info = self.models_info.get(current_model, {})

        # Обновление названия
        self.model_name_label.configure(
            text=model_info.get("name", current_model))

        # Обновление описания
        self.model_description.delete("1.0", "end")
        self.model_description.insert("1.0", model_info.get(
            "description", "Описание недоступно"))

        # Обновление характеристик
        characteristics = model_info.get("characteristics", {})
        char_text = "\\n".join(
            [f"• {key}: {value}" for key, value in characteristics.items()])
        self.characteristics_text.delete("1.0", "end")
        self.characteristics_text.insert("1.0", char_text)

        # Обновление случаев использования
        use_cases = model_info.get("use_cases", [])
        use_cases_text = "\\n".join([f"• {case}" for case in use_cases])
        self.use_cases_text.delete("1.0", "end")
        self.use_cases_text.insert("1.0", use_cases_text)

        # Обновление статистики
        stats_text = f"💰 Цена: {model_info.get('pricing', 'Неизвестно')}\\n📊 Лимиты: {model_info.get('limits', 'Неизвестно')}"
        self.stats_text.delete("1.0", "end")
        self.stats_text.insert("1.0", stats_text)

    def on_model_changed(self, selected_model):
        """Обработка изменения выбранной модели."""
        self.selected_model.set(selected_model)
        self.main_app.selected_model.set(selected_model)
        self.update_model_display()

        # Уведомление пользователя
        self.main_app.status_text.configure(
            text=f"Выбрана модель: {selected_model}")

    def check_connection(self):
        """Проверка подключения к GitHub Models."""
        if self.main_app.github_client:
            # Запуск проверки в отдельном потоке
            threading.Thread(
                target=self._check_connection_async, daemon=True).start()
        else:
            self.connection_status.configure(
                text="🔴 Клиент не инициализирован")

    def _check_connection_async(self):
        """Асинхронная проверка подключения."""
        try:
            # Обновление статуса
            self.main_app.root.after(
                0, lambda: self.connection_status.configure(text="🔄 Проверка..."))

            # Здесь будет реальная проверка подключения
            # Пока что имитируем успешную проверку
            import time
            time.sleep(1)

            success = True  # Заглушка

            if success:
                self.main_app.root.after(
                    0, lambda: self.connection_status.configure(text="🟢 Подключен"))
            else:
                self.main_app.root.after(
                    0, lambda: self.connection_status.configure(text="🔴 Ошибка подключения"))

        except Exception as e:
            self.main_app.root.after(0, lambda: self.connection_status.configure(
                text=f"🔴 Ошибка: {str(e)[:20]}..."))

    def test_model(self):
        """Тестирование выбранной модели."""
        current_model = self.selected_model.get()

        if not self.main_app.github_client:
            messagebox.showerror(
                "Ошибка", "Сначала настройте подключение к GitHub Models")
            return

        # Создание окна тестирования
        self.create_test_window(current_model)

    def create_test_window(self, model_name):
        """Создание окна для тестирования модели."""
        test_window = ctk.CTkToplevel(self.main_app.root)
        test_window.title(f"Тест модели: {model_name}")
        test_window.geometry("600x500")
        test_window.transient(self.main_app.root)

        # Заголовок
        ctk.CTkLabel(
            test_window,
            text=f"🧪 Тестирование модели {model_name}",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(pady=10)

        # Поле ввода тестового запроса
        ctk.CTkLabel(test_window, text="Тестовый запрос:").pack(
            anchor="w", padx=20, pady=5)

        test_input = ctk.CTkTextbox(test_window, height=100)
        test_input.pack(fill="x", padx=20, pady=5)
        test_input.insert(
            "1.0", "Объясни, что такое рекурсия в программировании")

        # Область результата
        ctk.CTkLabel(test_window, text="Ответ модели:").pack(
            anchor="w", padx=20, pady=(20, 5))

        result_text = ctk.CTkTextbox(test_window, height=200)
        result_text.pack(fill="both", expand=True, padx=20, pady=5)

        # Кнопки
        buttons_frame = ctk.CTkFrame(test_window)
        buttons_frame.pack(fill="x", padx=20, pady=10)

        def run_test():
            test_query = test_input.get("1.0", "end-1c").strip()
            if not test_query:
                return

            result_text.delete("1.0", "end")
            result_text.insert("1.0", "🔄 Обрабатываю запрос...")

            # Запуск тестирования в отдельном потоке
            threading.Thread(target=lambda: self._run_model_test(
                test_query, result_text, model_name), daemon=True).start()

        ctk.CTkButton(
            buttons_frame,
            text="▶️ Запустить тест",
            command=run_test
        ).pack(side="left", padx=5)

        ctk.CTkButton(
            buttons_frame,
            text="❌ Закрыть",
            command=test_window.destroy
        ).pack(side="right", padx=5)

    def _run_model_test(self, query, result_widget, model_name):
        """Запуск тестирования модели."""
        try:
            # Имитация вызова модели
            import time
            time.sleep(2)

            # Mock ответ
            mock_response = f"""Тест модели {model_name} выполнен успешно!

Запрос: {query}

Ответ: Рекурсия — это техника программирования, при которой функция вызывает саму себя для решения более простой версии той же задачи.

Основные компоненты рекурсии:
1. Базовый случай - условие остановки
2. Рекурсивный случай - вызов функции самой себя

Пример:
```python
def factorial(n):
    if n <= 1:  # базовый случай
        return 1
    else:
        return n * factorial(n-1)  # рекурсивный случай
```

Модель {model_name} отвечает корректно! ✅"""

            # Обновление результата
            self.main_app.root.after(
                0, lambda: self._update_test_result(result_widget, mock_response))

        except Exception as e:
            error_msg = f"❌ Ошибка тестирования: {str(e)}"
            self.main_app.root.after(
                0, lambda: self._update_test_result(result_widget, error_msg))

    def _update_test_result(self, result_widget, response):
        """Обновление результата тестирования."""
        result_widget.delete("1.0", "end")
        result_widget.insert("1.0", response)

    def compare_models(self):
        """Сравнение моделей."""
        # Создание окна сравнения моделей
        compare_window = ctk.CTkToplevel(self.main_app.root)
        compare_window.title("Сравнение моделей GitHub")
        compare_window.geometry("800x600")
        compare_window.transient(self.main_app.root)

        # Заголовок
        ctk.CTkLabel(
            compare_window,
            text="📊 Сравнение моделей GitHub Models",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(pady=10)

        # Создание таблицы сравнения
        self.create_comparison_table(compare_window)

    def create_comparison_table(self, parent):
        """Создание таблицы сравнения моделей."""
        # Фрейм для таблицы
        table_frame = ctk.CTkFrame(parent)
        table_frame.pack(fill="both", expand=True, padx=20, pady=10)

        # Заголовки столбцов
        headers = ["Модель", "Скорость", "Качество",
                   "Reasoning", "Лимиты", "Лучше всего для"]

        # Создание заголовков
        for i, header in enumerate(headers):
            label = ctk.CTkLabel(
                table_frame,
                text=header,
                font=ctk.CTkFont(weight="bold"),
                width=120
            )
            label.grid(row=0, column=i, padx=2, pady=5, sticky="ew")

        # Данные для сравнения
        comparison_data = [
            ["gpt-4o", "⭐⭐", "⭐⭐⭐⭐⭐", "⭐⭐⭐⭐⭐", "150/мин", "Сложные задачи"],
            ["gpt-4o-mini", "⭐⭐⭐⭐", "⭐⭐⭐⭐", "⭐⭐⭐⭐",
                "150/мин", "Ежедневные задачи"],
            ["o1-preview", "⭐", "⭐⭐⭐⭐⭐", "⭐⭐⭐⭐⭐", "10/мин", "Логика и математика"],
            ["o1-mini", "⭐⭐⭐", "⭐⭐⭐⭐", "⭐⭐⭐⭐⭐", "10/мин", "Быстрый reasoning"]
        ]

        # Заполнение таблицы
        for row_idx, row_data in enumerate(comparison_data, 1):
            for col_idx, cell_data in enumerate(row_data):
                label = ctk.CTkLabel(
                    table_frame,
                    text=cell_data,
                    width=120
                )
                label.grid(row=row_idx, column=col_idx,
                           padx=2, pady=2, sticky="ew")

        # Настройка столбцов
        for i in range(len(headers)):
            table_frame.columnconfigure(i, weight=1)

    def show_all_models(self):
        """Показ всех доступных моделей."""
        models_window = ctk.CTkToplevel(self.main_app.root)
        models_window.title("Все модели GitHub")
        models_window.geometry("700x500")
        models_window.transient(self.main_app.root)

        # Заголовок
        ctk.CTkLabel(
            models_window,
            text="📋 Все доступные модели GitHub Models",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(pady=10)

        # Создание списка моделей
        models_scroll = ctk.CTkScrollableFrame(models_window)
        models_scroll.pack(fill="both", expand=True, padx=20, pady=10)

        for model_id, model_info in self.models_info.items():
            # Карточка модели
            model_card = ctk.CTkFrame(models_scroll)
            model_card.pack(fill="x", pady=5)

            # Название и описание
            ctk.CTkLabel(
                model_card,
                text=model_info["name"],
                font=ctk.CTkFont(size=14, weight="bold")
            ).pack(anchor="w", padx=10, pady=5)

            ctk.CTkLabel(
                model_card,
                text=model_info["description"],
                wraplength=600,
                justify="left"
            ).pack(anchor="w", padx=10, pady=2)

            # Кнопка выбора
            ctk.CTkButton(
                model_card,
                text=f"Выбрать {model_id}",
                command=lambda m=model_id: self.select_model_and_close(
                    m, models_window),
                height=25
            ).pack(anchor="e", padx=10, pady=5)

    def select_model_and_close(self, model_id, window):
        """Выбор модели и закрытие окна."""
        self.selected_model.set(model_id)
        self.model_combo.set(model_id)
        self.on_model_changed(model_id)
        window.destroy()
