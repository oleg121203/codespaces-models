"""
Компонент менеджера workflow для автоматизации задач
"""

import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import customtkinter as ctk
import json
import os
from pathlib import Path
from typing import Dict, List, Optional, Any
from datetime import datetime


class WorkflowManager:
    """Менеджер workflow для автоматизации задач разработки."""

    def __init__(self, parent, main_app):
        self.parent = parent
        self.main_app = main_app
        self.workflows = {}
        self.current_workflow = None

        # Создание интерфейса
        self.create_interface()

        # Загрузка предустановленных workflow
        self.load_default_workflows()

    def create_interface(self):
        """Создание интерфейса менеджера workflow."""
        # Заголовок
        ctk.CTkLabel(
            self.parent,
            text="Workflow Manager",
            font=ctk.CTkFont(size=14, weight="bold")
        ).pack(pady=10)

        # Список workflow
        workflow_frame = ctk.CTkFrame(self.parent)
        workflow_frame.pack(fill="both", expand=True, padx=10, pady=5)

        ctk.CTkLabel(
            workflow_frame,
            text="📋 Доступные Workflow:",
            font=ctk.CTkFont(size=12, weight="bold")
        ).pack(anchor="w", padx=5, pady=5)

        # Список workflow
        self.workflow_listbox = tk.Listbox(
            workflow_frame,
            height=8,
            background='#2b2b2b',
            foreground='#ffffff',
            selectbackground='#404040',
            font=('Segoe UI', 9)
        )
        self.workflow_listbox.pack(fill="both", expand=True, padx=5, pady=5)
        self.workflow_listbox.bind(
            '<<ListboxSelect>>', self.on_workflow_select)

        # Кнопки управления workflow
        buttons_frame = ctk.CTkFrame(self.parent)
        buttons_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkButton(
            buttons_frame,
            text="▶️ Запустить",
            command=self.run_workflow,
            height=30
        ).pack(fill="x", padx=2, pady=2)

        ctk.CTkButton(
            buttons_frame,
            text="➕ Создать",
            command=self.create_workflow,
            height=30
        ).pack(fill="x", padx=2, pady=2)

        ctk.CTkButton(
            buttons_frame,
            text="✏️ Редактировать",
            command=self.edit_workflow,
            height=30
        ).pack(fill="x", padx=2, pady=2)

        ctk.CTkButton(
            buttons_frame,
            text="💾 Сохранить",
            command=self.save_workflows,
            height=30
        ).pack(fill="x", padx=2, pady=2)

        # Информация о workflow
        info_frame = ctk.CTkFrame(self.parent)
        info_frame.pack(fill="x", padx=10, pady=5)

        ctk.CTkLabel(
            info_frame,
            text="ℹ️ Информация:",
            font=ctk.CTkFont(size=10, weight="bold")
        ).pack(anchor="w", padx=5, pady=2)

        self.workflow_info = ctk.CTkTextbox(
            info_frame,
            height=60,
            wrap="word"
        )
        self.workflow_info.pack(fill="x", padx=5, pady=5)

    def load_default_workflows(self):
        """Загрузка предустановленных workflow."""
        self.workflows = {
            "code_analysis": {
                "name": "Анализ кода",
                "description": "Полный анализ кода с рекомендациями",
                "steps": [
                    {
                        "name": "Чтение файла",
                        "type": "read_file",
                        "parameters": {"file_source": "current_editor"}
                    },
                    {
                        "name": "Анализ структуры",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Проанализируй структуру этого кода:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Проверка стиля",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Проверь соответствие кода стандартам стиля:",
                            "model": "gpt-4o-mini"
                        }
                    },
                    {
                        "name": "Предложения по улучшению",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Предложи конкретные улучшения:",
                            "model": "gpt-4o"
                        }
                    }
                ],
                "output_format": "detailed_report"
            },
            "code_generation": {
                "name": "Генерация кода",
                "description": "Создание кода по техническому заданию",
                "steps": [
                    {
                        "name": "Анализ требований",
                        "type": "user_input",
                        "parameters": {"prompt": "Опишите техническое задание:"}
                    },
                    {
                        "name": "Планирование структуры",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Создай план структуры кода для этого ТЗ:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Генерация основного кода",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Сгенерируй основной код согласно плану:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Создание тестов",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Создай unit тесты для сгенерированного кода:",
                            "model": "gpt-4o-mini"
                        }
                    }
                ],
                "output_format": "code_files"
            },
            "documentation": {
                "name": "Создание документации",
                "description": "Автоматическая генерация документации",
                "steps": [
                    {
                        "name": "Сканирование проекта",
                        "type": "scan_project",
                        "parameters": {"include_files": ["*.py", "*.js", "*.ts"]}
                    },
                    {
                        "name": "Анализ API",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Проанализируй API и создай документацию:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Создание README",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Создай подробный README.md:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Генерация примеров",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Создай примеры использования:",
                            "model": "gpt-4o-mini"
                        }
                    }
                ],
                "output_format": "markdown_docs"
            },
            "code_review": {
                "name": "Code Review",
                "description": "Автоматический code review с AI",
                "steps": [
                    {
                        "name": "Получение изменений",
                        "type": "git_diff",
                        "parameters": {"compare_with": "main"}
                    },
                    {
                        "name": "Анализ безопасности",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Проверь код на уязвимости безопасности:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Проверка производительности",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Оцени производительность кода:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Проверка читаемости",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Оцени читаемость и понятность кода:",
                            "model": "gpt-4o-mini"
                        }
                    }
                ],
                "output_format": "review_report"
            },
            "refactoring": {
                "name": "Рефакторинг кода",
                "description": "Автоматический рефакторинг с сохранением функциональности",
                "steps": [
                    {
                        "name": "Анализ текущего кода",
                        "type": "read_file",
                        "parameters": {"file_source": "current_editor"}
                    },
                    {
                        "name": "Выявление проблем",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Найди участки кода, требующие рефакторинга:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Планирование рефакторинга",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Создай план пошагового рефакторинга:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Применение изменений",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Примени рефакторинг согласно плану:",
                            "model": "gpt-4o"
                        }
                    },
                    {
                        "name": "Создание тестов",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Создай тесты для проверки корректности рефакторинга:",
                            "model": "gpt-4o-mini"
                        }
                    }
                ],
                "output_format": "refactored_code"
            }
        }

        # Обновление списка
        self.update_workflow_list()

    def update_workflow_list(self):
        """Обновление списка workflow."""
        self.workflow_listbox.delete(0, tk.END)
        for workflow_id, workflow in self.workflows.items():
            self.workflow_listbox.insert(
                tk.END, f"{workflow['name']} ({workflow_id})")

    def on_workflow_select(self, event=None):
        """Обработка выбора workflow."""
        selection = self.workflow_listbox.curselection()
        if selection:
            index = selection[0]
            workflow_id = list(self.workflows.keys())[index]
            workflow = self.workflows[workflow_id]

            # Обновление информации
            info_text = f"📝 {workflow['name']}\\n\\n"
            info_text += f"Описание: {workflow['description']}\\n\\n"
            info_text += f"Шагов: {len(workflow['steps'])}\\n"
            info_text += f"Формат вывода: {workflow['output_format']}"

            self.workflow_info.delete("1.0", "end")
            self.workflow_info.insert("1.0", info_text)

            self.current_workflow = workflow_id

    def run_workflow(self):
        """Запуск выбранного workflow."""
        if not self.current_workflow:
            messagebox.showwarning(
                "Предупреждение", "Выберите workflow для запуска")
            return

        workflow = self.workflows[self.current_workflow]

        # Создание окна выполнения workflow
        self.create_execution_window(workflow)

    def create_execution_window(self, workflow):
        """Создание окна выполнения workflow."""
        exec_window = ctk.CTkToplevel(self.main_app.root)
        exec_window.title(f"Выполнение: {workflow['name']}")
        exec_window.geometry("800x600")
        exec_window.transient(self.main_app.root)

        # Заголовок
        ctk.CTkLabel(
            exec_window,
            text=f"🔄 Выполнение Workflow: {workflow['name']}",
            font=ctk.CTkFont(size=16, weight="bold")
        ).pack(pady=10)

        # Прогресс-бар
        progress_frame = ctk.CTkFrame(exec_window)
        progress_frame.pack(fill="x", padx=20, pady=10)

        ctk.CTkLabel(progress_frame, text="Прогресс:").pack(
            anchor="w", padx=10, pady=5)

        progress_bar = ctk.CTkProgressBar(progress_frame)
        progress_bar.pack(fill="x", padx=10, pady=5)
        progress_bar.set(0)

        self.current_step_label = ctk.CTkLabel(
            progress_frame, text="Подготовка...")
        self.current_step_label.pack(anchor="w", padx=10, pady=2)

        # Область вывода
        output_frame = ctk.CTkFrame(exec_window)
        output_frame.pack(fill="both", expand=True, padx=20, pady=10)

        ctk.CTkLabel(output_frame, text="Вывод:").pack(
            anchor="w", padx=5, pady=5)

        output_text = ctk.CTkTextbox(output_frame, wrap="word")
        output_text.pack(fill="both", expand=True, padx=5, pady=5)

        # Кнопки
        buttons_frame = ctk.CTkFrame(exec_window)
        buttons_frame.pack(fill="x", padx=20, pady=10)

        self.stop_execution = False

        def stop_workflow():
            self.stop_execution = True

        ctk.CTkButton(
            buttons_frame,
            text="⏹ Остановить",
            command=stop_workflow
        ).pack(side="left", padx=5)

        ctk.CTkButton(
            buttons_frame,
            text="❌ Закрыть",
            command=exec_window.destroy
        ).pack(side="right", padx=5)

        # Запуск выполнения в отдельном потоке
        import threading
        threading.Thread(
            target=self.execute_workflow_steps,
            args=(workflow, progress_bar, output_text, exec_window),
            daemon=True
        ).start()

    def execute_workflow_steps(self, workflow, progress_bar, output_text, window):
        """Выполнение шагов workflow."""
        steps = workflow['steps']
        total_steps = len(steps)

        for i, step in enumerate(steps):
            if self.stop_execution:
                break

            # Обновление прогресса
            progress = (i + 1) / total_steps
            window.after(0, lambda p=progress: progress_bar.set(p))
            window.after(0, lambda s=step['name']: self.current_step_label.configure(
                text=f"Шаг {i+1}/{total_steps}: {s}"))

            # Выполнение шага
            step_result = self.execute_step(step)

            # Обновление вывода
            step_output = f"\\n{'='*50}\\n"
            step_output += f"Шаг {i+1}: {step['name']}\\n"
            step_output += f"Тип: {step['type']}\\n"
            step_output += f"Результат:\\n{step_result}\\n"

            window.after(
                0, lambda text=step_output: self.append_to_output(output_text, text))

            # Задержка между шагами
            import time
            time.sleep(1)

        # Завершение
        if not self.stop_execution:
            window.after(0, lambda: progress_bar.set(1.0))
            window.after(0, lambda: self.current_step_label.configure(
                text="Выполнение завершено!"))
            window.after(0, lambda: self.append_to_output(
                output_text, "\\n🎉 Workflow выполнен успешно!"))

    def execute_step(self, step):
        """Выполнение отдельного шага workflow."""
        step_type = step['type']
        parameters = step.get('parameters', {})

        try:
            if step_type == "read_file":
                return self.execute_read_file(parameters)
            elif step_type == "ai_request":
                return self.execute_ai_request(parameters)
            elif step_type == "user_input":
                return self.execute_user_input(parameters)
            elif step_type == "scan_project":
                return self.execute_scan_project(parameters)
            elif step_type == "git_diff":
                return self.execute_git_diff(parameters)
            else:
                return f"Неизвестный тип шага: {step_type}"

        except Exception as e:
            return f"Ошибка выполнения шага: {str(e)}"

    def execute_read_file(self, parameters):
        """Выполнение чтения файла."""
        file_source = parameters.get('file_source', 'current_editor')

        if file_source == 'current_editor':
            content = self.main_app.code_editor.get_current_content()
            if content.strip():
                return f"Файл прочитан. Размер: {len(content)} символов"
            else:
                return "Редактор пуст или файл не открыт"
        else:
            return f"Источник файла '{file_source}' не поддерживается"

    def execute_ai_request(self, parameters):
        """Выполнение AI запроса."""
        prompt = parameters.get('prompt', '')
        model = parameters.get('model', 'gpt-4o-mini')

        if not self.main_app.reasoning_agent:
            return "AI агент не инициализирован"

        # Здесь будет реальный вызов AI
        # Пока что возвращаем mock ответ
        return f"Mock ответ от модели {model} на запрос: {prompt[:50]}..."

    def execute_user_input(self, parameters):
        """Выполнение пользовательского ввода."""
        prompt = parameters.get('prompt', 'Введите данные:')

        # Здесь должен быть диалог ввода
        return f"Пользователь ввел данные для: {prompt}"

    def execute_scan_project(self, parameters):
        """Выполнение сканирования проекта."""
        include_files = parameters.get('include_files', ['*'])

        # Простое сканирование файлов
        return f"Найдено файлов: {len(include_files)} типов"

    def execute_git_diff(self, parameters):
        """Выполнение git diff."""
        compare_with = parameters.get('compare_with', 'HEAD')

        return f"Git diff с {compare_with}: mock результат"

    def append_to_output(self, output_widget, text):
        """Добавление текста к выводу."""
        output_widget.insert("end", text)
        output_widget.see("end")

    def create_workflow(self):
        """Создание нового workflow."""
        # Создание окна создания workflow
        create_window = ctk.CTkToplevel(self.main_app.root)
        create_window.title("Создание нового Workflow")
        create_window.geometry("600x500")
        create_window.transient(self.main_app.root)

        # Поля ввода
        ctk.CTkLabel(create_window, text="Название Workflow:").pack(
            anchor="w", padx=20, pady=5)
        name_entry = ctk.CTkEntry(create_window, width=400)
        name_entry.pack(padx=20, pady=5)

        ctk.CTkLabel(create_window, text="Описание:").pack(
            anchor="w", padx=20, pady=5)
        desc_entry = ctk.CTkTextbox(create_window, height=100)
        desc_entry.pack(fill="x", padx=20, pady=5)

        # Кнопки
        def save_new_workflow():
            name = name_entry.get().strip()
            description = desc_entry.get("1.0", "end-1c").strip()

            if not name:
                messagebox.showerror("Ошибка", "Введите название workflow")
                return

            # Создание простого workflow
            workflow_id = name.lower().replace(' ', '_')
            self.workflows[workflow_id] = {
                "name": name,
                "description": description,
                "steps": [
                    {
                        "name": "Пример шага",
                        "type": "ai_request",
                        "parameters": {
                            "prompt": "Выполните анализ",
                            "model": "gpt-4o-mini"
                        }
                    }
                ],
                "output_format": "text"
            }

            self.update_workflow_list()
            create_window.destroy()
            messagebox.showinfo("Успех", f"Workflow '{name}' создан")

        buttons_frame = ctk.CTkFrame(create_window)
        buttons_frame.pack(fill="x", padx=20, pady=20)

        ctk.CTkButton(
            buttons_frame,
            text="💾 Сохранить",
            command=save_new_workflow
        ).pack(side="left", padx=5)

        ctk.CTkButton(
            buttons_frame,
            text="❌ Отмена",
            command=create_window.destroy
        ).pack(side="right", padx=5)

    def edit_workflow(self):
        """Редактирование выбранного workflow."""
        if not self.current_workflow:
            messagebox.showwarning(
                "Предупреждение", "Выберите workflow для редактирования")
            return

        messagebox.showinfo("Информация", "Редактор workflow в разработке")

    def save_workflows(self):
        """Сохранение workflow в файл."""
        filename = filedialog.asksaveasfilename(
            title="Сохранить Workflow",
            defaultextension=".json",
            filetypes=[("JSON файлы", "*.json"), ("Все файлы", "*.*")]
        )

        if filename:
            try:
                with open(filename, 'w', encoding='utf-8') as f:
                    json.dump(self.workflows, f, indent=2, ensure_ascii=False)
                messagebox.showinfo("Успех", "Workflow сохранены")
            except Exception as e:
                messagebox.showerror("Ошибка", f"Не удалось сохранить: {e}")

    def load_workflows(self):
        """Загрузка workflow из файла."""
        filename = filedialog.askopenfilename(
            title="Загрузить Workflow",
            filetypes=[("JSON файлы", "*.json"), ("Все файлы", "*.*")]
        )

        if filename:
            try:
                with open(filename, 'r', encoding='utf-8') as f:
                    loaded_workflows = json.load(f)

                self.workflows.update(loaded_workflows)
                self.update_workflow_list()
                messagebox.showinfo("Успех", "Workflow загружены")
            except Exception as e:
                messagebox.showerror("Ошибка", f"Не удалось загрузить: {e}")
