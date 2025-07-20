#!/usr/bin/env python3
"""
Минимальная версия GUI для тестирования
"""

import tkinter as tk
from tkinter import ttk, messagebox
import customtkinter as ctk
import sys
import os
from pathlib import Path

# Настройка CustomTkinter
ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")


class MinimalGUI:
    """Минимальная версия GUI для тестирования."""

    def __init__(self):
        """Инициализация."""
        self.root = ctk.CTk()
        self.root.title("GitHub Models MCP Server GUI")
        self.root.geometry("1200x800")

        self.create_interface()

    def create_interface(self):
        """Создание интерфейса."""
        # Заголовок
        title_label = ctk.CTkLabel(
            self.root,
            text="GitHub Models MCP Server GUI",
            font=ctk.CTkFont(size=24, weight="bold")
        )
        title_label.pack(pady=20)

        # Основная информация
        info_frame = ctk.CTkFrame(self.root)
        info_frame.pack(fill="both", expand=True, padx=20, pady=20)

        # Статус
        status_label = ctk.CTkLabel(
            info_frame,
            text="🚀 GUI успешно запущен!",
            font=ctk.CTkFont(size=18)
        )
        status_label.pack(pady=20)

        # Возможности
        features_label = ctk.CTkLabel(
            info_frame,
            text="""
✅ CustomTkinter интерфейс
✅ Тёмная тема
✅ Адаптивный дизайн
✅ Готов к интеграции компонентов

🔧 Следующие шаги:
• Интеграция редактора кода
• Подключение к MCP серверу
• Добавление файлового проводника
• Настройка GitHub Models
            """,
            font=ctk.CTkFont(size=14),
            justify="left"
        )
        features_label.pack(pady=20)

        # Кнопки тестирования
        button_frame = ctk.CTkFrame(info_frame)
        button_frame.pack(pady=20)

        test_btn = ctk.CTkButton(
            button_frame,
            text="Тест уведомления",
            command=self.test_notification
        )
        test_btn.pack(side="left", padx=10)

        close_btn = ctk.CTkButton(
            button_frame,
            text="Закрыть",
            command=self.root.quit,
            fg_color="red",
            hover_color="darkred"
        )
        close_btn.pack(side="left", padx=10)

    def test_notification(self):
        """Тест уведомления."""
        messagebox.showinfo("Тест", "GUI работает корректно! ✅")

    def run(self):
        """Запуск приложения."""
        self.root.mainloop()


def main():
    """Главная функция."""
    print("🚀 Запуск минимальной версии GUI...")

    try:
        app = MinimalGUI()
        app.run()
    except Exception as e:
        print(f"❌ Ошибка: {e}")
        return False

    return True


if __name__ == "__main__":
    main()
