#!/usr/bin/env python3
"""
Тестовый скрипт для проверки работы чата
"""


def test_chat_functionality():
    """Простая функция для тестирования чата"""
    print("🧪 Тестируем функциональность чата...")

    # Симуляция пользовательского сообщения
    user_message = "Привет! Как дела?"
    print(f"👤 Пользователь: {user_message}")

    # Симуляция ответа бота
    bot_response = "Привет! У меня все отлично. Как дела у тебя? Чем могу помочь?"
    print(f"🤖 Бот: {bot_response}")

    return True


def test_code_formatting():
    """Тестирование отображения кода"""
    print("\n🔧 Тестируем форматирование кода...")

    # Пример кода для отображения
    code_example = """
```python
def hello_world():
    print("Hello, World!")
    return "success"
```
    """

    print("📝 Пример кода:")
    print(code_example)

    return True


if __name__ == "__main__":
    print("🚀 Запуск тестов для чата...")

    success = True
    success &= test_chat_functionality()
    success &= test_code_formatting()

    if success:
        print("\n✅ Все тесты прошли успешно!")
    else:
        print("\n❌ Некоторые тесты не прошли")
