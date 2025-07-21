"""
Компонент мислення для різних типів розумових процесів.

Підтримує:
- Логічне мислення
- Аналітичне мислення
- Творче мислення
- Критичне мислення
- Системне мислення
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any

from .base import BaseComponent, ComponentResult, ComponentType


class ReasoningType(Enum):
    """Типи мислення."""
    LOGICAL = "logical"           # Логічне мислення
    ANALYTICAL = "analytical"     # Аналітичне мислення
    CREATIVE = "creative"         # Творче мислення
    CRITICAL = "critical"         # Критичне мислення
    SYSTEMATIC = "systematic"     # Системне мислення
    DEDUCTIVE = "deductive"       # Дедуктивне мислення
    INDUCTIVE = "inductive"       # Індуктивне мислення
    ABDUCTIVE = "abductive"       # Абдуктивне мислення


@dataclass
class ReasoningRequest:
    """Запит для компонента мислення."""
    problem: str
    reasoning_type: ReasoningType
    context: str | None = None
    constraints: list[str] = field(default_factory=list)
    goals: list[str] = field(default_factory=list)
    reasoning_steps: int = 5
    model_preference: str | None = None
    parameters: dict[str, Any] = field(default_factory=dict)


@dataclass
class ReasoningStep:
    """Крок мислення."""
    step_number: int
    description: str
    reasoning: str
    confidence: float
    evidence: list[str] = field(default_factory=list)


@dataclass
class ReasoningResult:
    """Результат мислення."""
    conclusion: str
    steps: list[ReasoningStep]
    confidence: float
    alternative_conclusions: list[str] = field(default_factory=list)
    reasoning_type: ReasoningType | None = None


class ReasoningComponent(BaseComponent):
    """
    Компонент мислення для різних типів розумових процесів.

    Може бути підключений до будь-якого агента для додавання
    специфічних типів мислення.
    """

    def __init__(self, **kwargs):
        super().__init__(
            name="reasoning",
            component_type=ComponentType.REASONING,
            **kwargs
        )

        # Шаблони для різних типів мислення
        self.reasoning_templates = {
            ReasoningType.LOGICAL: self._logical_template,
            ReasoningType.ANALYTICAL: self._analytical_template,
            ReasoningType.CREATIVE: self._creative_template,
            ReasoningType.CRITICAL: self._critical_template,
            ReasoningType.SYSTEMATIC: self._systematic_template,
            ReasoningType.DEDUCTIVE: self._deductive_template,
            ReasoningType.INDUCTIVE: self._inductive_template,
            ReasoningType.ABDUCTIVE: self._abductive_template,
        }

    async def _initialize_impl(self) -> None:
        """Ініціалізація компонента мислення."""
        if self.logger:
            self.logger.info("Ініціалізація компонента мислення")

    async def _execute_impl(self, request: ReasoningRequest) -> ComponentResult:
        """Виконання запиту мислення."""
        try:
            # Підготовка промпту
            prompt = await self._prepare_reasoning_prompt(request)

            # Вибір моделі
            model = self._select_reasoning_model(request)

            # Виконання запиту
            if self.client:
                response = await self.client.chat_completion(
                    messages=[{"role": "user", "content": prompt}],
                    model=model,
                    **(request.parameters or {})
                )

                # Парсинг результату
                reasoning_result = await self._parse_reasoning_response(
                    response["choices"][0]["message"]["content"],
                    request.reasoning_type
                )

                return ComponentResult(
                    success=True,
                    data=reasoning_result,
                    metadata={
                        "reasoning_type": request.reasoning_type.value,
                        "model_used": model,
                        "steps_count": len(reasoning_result.steps)
                    },
                    tokens_used=getattr(response, 'usage', {}).get(
                        'total_tokens', 0)
                )
            else:
                return ComponentResult(
                    success=False,
                    error="GitHub Models клієнт не налаштовано"
                )

        except Exception as e:
            return ComponentResult(
                success=False,
                error=f"Помилка мислення: {str(e)}"
            )

    async def _prepare_reasoning_prompt(self, request: ReasoningRequest) -> str:
        """Підготовка промпту для мислення."""
        template_func = self.reasoning_templates.get(request.reasoning_type)
        if template_func:
            return template_func(request)
        else:
            return self._default_template(request)

    def _logical_template(self, request: ReasoningRequest) -> str:
        """Шаблон для логічного мислення."""
        prompt = f"""
Використовуй логічне мислення для розв'язання наступної проблеми:

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        if request.constraints:
            prompt += f"\nОБМЕЖЕНЯ: {', '.join(request.constraints)}"

        if request.goals:
            prompt += f"\nЦІЛІ: {', '.join(request.goals)}"

        prompt += f"""

Виконай логічний аналіз у {request.reasoning_steps} кроків:

1. Ідентифікуй ключові факти та передумови
2. Визначи логічні зв'язки між фактами
3. Застосуй логічні правила (modus ponens, modus tollens тощо)
4. Зроби логічні висновки
5. Перевір консистентність результату

Для кожного кроку вкажи:
- Опис кроку
- Логічне обґрунтування
- Рівень впевненості (0-1)
- Підтверджуючі докази

Формат відповіді:
КРОК 1: [опис] | ОБҐРУНТУВАННЯ: [логіка] | ВПЕВНЕНІСТЬ: [0-1] | ДОКАЗИ: [список]
...
ВИСНОВОК: [фінальний висновок]
ЗАГАЛЬНА ВПЕВНЕНІСТЬ: [0-1]
"""
        return prompt

    def _analytical_template(self, request: ReasoningRequest) -> str:
        """Шаблон для аналітичного мислення."""
        prompt = f"""
Використовуй аналітичне мислення для розбору наступної проблеми:

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Виконай аналітичний розбір у {request.reasoning_steps} кроків:

1. Розклади проблему на компоненти
2. Проаналізуй кожен компонент окремо
3. Визначи зв'язки між компонентами
4. Синтезуй знання про компоненти
5. Сформулюй цілісне розуміння

Для кожного кроку надай детальний аналіз з доказами.

Формат відповіді:
КРОК 1: [опис] | АНАЛІЗ: [детальний розбір] | ВПЕВНЕНІСТЬ: [0-1]
...
ВИСНОВОК: [синтетичний висновок]
"""
        return prompt

    def _creative_template(self, request: ReasoningRequest) -> str:
        """Шаблон для творчого мислення."""
        prompt = f"""
Використовуй творче мислення для розв'язання проблеми:

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Застосуй творчий підхід у {request.reasoning_steps} кроків:

1. Генерація ідей (brainstorming)
2. Нестандартні асоціації
3. Комбінування різних концепцій
4. Пошук аналогій та метафор
5. Інноваційне рішення

Будь оригінальним та думай "поза межами".

Формат відповіді:
КРОК 1: [творча ідея] | ОБҐРУНТУВАННЯ: [чому це працює] | ОРИГІНАЛЬНІСТЬ: [0-1]
...
КРЕАТИВНЕ РІШЕННЯ: [інноваційний підхід]
"""
        return prompt

    def _critical_template(self, request: ReasoningRequest) -> str:
        """Шаблон для критичного мислення."""
        prompt = f"""
Використовуй критичне мислення для оцінки проблеми:

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Виконай критичний аналіз у {request.reasoning_steps} кроків:

1. Ідентифікуй припущення та упередження
2. Оцініть достовірність інформації
3. Знайди логічні помилки
4. Розглянь альтернативні точки зору
5. Сформулюй збалансований висновок

Будь скептичним та об'єктивним.

Формат відповіді:
КРОК 1: [критичне зауваження] | АНАЛІЗ: [оцінка] | ДОСТОВІРНІСТЬ: [0-1]
...
КРИТИЧНИЙ ВИСНОВОК: [збалансована оцінка]
АЛЬТЕРНАТИВИ: [інші можливості]
"""
        return prompt

    def _systematic_template(self, request: ReasoningRequest) -> str:
        """Шаблон для системного мислення."""
        prompt = f"""
Використовуй системне мислення для розуміння проблеми:

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Застосуй системний підхід у {request.reasoning_steps} кроків:

1. Визначи систему та її межі
2. Ідентифікуй компоненти системи
3. Проаналізуй взаємодії між компонентами
4. Розглянь зворотні зв'язки та петлі
5. Оцініть системний ефект

Думай про цілісність та взаємозалежності.

Формат відповіді:
КРОК 1: [системний елемент] | ВЗАЄМОДІЇ: [як пов'язано] | ВПЛИВ: [на систему]
...
СИСТЕМНИЙ ВИСНОВОК: [цілісне розуміння]
"""
        return prompt

    def _deductive_template(self, request: ReasoningRequest) -> str:
        """Шаблон для дедуктивного мислення."""
        prompt = f"""
Використовуй дедуктивне мислення (від загального до конкретного):

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Застосуй дедуктивний метод у {request.reasoning_steps} кроків:

1. Визначи загальні принципи/правила
2. Ідентифікуй конкретний випадок
3. Застосуй загальне правило до конкретного випадку
4. Зроби логічний висновок
5. Перевір валідність силогізму

Формат: Загальне правило → Конкретний випадок → Висновок

Формат відповіді:
КРОК 1: [загальне правило] | ЗАСТОСУВАННЯ: [до конкретного] | ЛОГІКА: [силогізм]
...
ДЕДУКТИВНИЙ ВИСНОВОК: [логічно виведений результат]
"""
        return prompt

    def _inductive_template(self, request: ReasoningRequest) -> str:
        """Шаблон для індуктивного мислення."""
        prompt = f"""
Використовуй індуктивне мислення (від конкретного до загального):

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Застосуй індуктивний метод у {request.reasoning_steps} кроків:

1. Збери конкретні спостереження/факти
2. Знайди закономірності в даних
3. Сформулюй гіпотезу
4. Перевір гіпотезу на додаткових прикладах
5. Виведи загальне правило

Формат: Спостереження → Закономірності → Загальне правило

Формат відповіді:
КРОК 1: [спостереження] | ЗАКОНОМІРНІСТЬ: [що помітив] | ВПЕВНЕНІСТЬ: [0-1]
...
ІНДУКТИВНИЙ ВИСНОВОК: [загальне правило]
ЙМОВІРНІСТЬ: [наскільки ймовірний висновок]
"""
        return prompt

    def _abductive_template(self, request: ReasoningRequest) -> str:
        """Шаблон для абдуктивного мислення."""
        prompt = f"""
Використовуй абдуктивне мислення (пошук найкращого пояснення):

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Застосуй абдуктивний метод у {request.reasoning_steps} кроків:

1. Визначи факти, що потребують пояснення
2. Генерати можливі гіпотези
3. Оцініть правдоподібність кожної гіпотези
4. Вибери найбільш ймовірне пояснення
5. Перевір узгодженість з іншими фактами

Формат: Факти → Гіпотези → Найкраще пояснення

Формат відповіді:
КРОК 1: [факт] | ГІПОТЕЗИ: [можливі пояснення] | ЙМОВІРНІСТЬ: [для кожної]
...
АБДУКТИВНИЙ ВИСНОВОК: [найкраще пояснення]
АЛЬТЕРНАТИВИ: [інші можливі пояснення]
"""
        return prompt

    def _default_template(self, request: ReasoningRequest) -> str:
        """Базовий шаблон мислення."""
        prompt = f"""
Проаналізуй наступну проблему:

ПРОБЛЕМА: {request.problem}
"""

        if request.context:
            prompt += f"\nКОНТЕКСТ: {request.context}"

        prompt += f"""

Виконай аналіз у {request.reasoning_steps} кроків та надай обґрунтований висновок.

Формат відповіді:
КРОК 1: [опис] | МІРКУВАННЯ: [логіка] | ВПЕВНЕНІСТЬ: [0-1]
...
ВИСНОВОК: [фінальний результат]
"""
        return prompt

    def _select_reasoning_model(self, request: ReasoningRequest) -> str:
        """Вибір моделі для мислення."""
        if request.model_preference:
            return request.model_preference

        # Для складних типів мислення використовуємо reasoning моделі
        complex_reasoning = {
            ReasoningType.LOGICAL,
            ReasoningType.SYSTEMATIC,
            ReasoningType.CRITICAL
        }

        if request.reasoning_type in complex_reasoning:
            return "o1-preview"  # Модель з кращими reasoning здібностями
        else:
            return "gpt-4o"  # Стандартна модель

    async def _parse_reasoning_response(
        self,
        response_text: str,
        reasoning_type: ReasoningType
    ) -> ReasoningResult:
        """Парсинг відповіді мислення."""
        lines = response_text.strip().split('\n')

        steps = []
        conclusion = ""
        alternatives = []
        overall_confidence = 0.5

        current_step = 1

        for line in lines:
            line = line.strip()

            if line.startswith(f'КРОК {current_step}:'):
                # Парсинг кроку
                parts = line.split('|')
                if len(parts) >= 3:
                    description = parts[0].replace(
                        f'КРОК {current_step}:', '').strip()
                    reasoning = parts[1].split(':')[1].strip(
                    ) if ':' in parts[1] else parts[1].strip()

                    # Пошук впевненості
                    confidence = 0.5
                    for part in parts:
                        if 'ВПЕВНЕНІСТЬ:' in part or 'CONFIDENCE:' in part:
                            try:
                                conf_text = part.split(':')[1].strip()
                                confidence = float(conf_text)
                            except (ValueError, IndexError):
                                pass

                    steps.append(ReasoningStep(
                        step_number=current_step,
                        description=description,
                        reasoning=reasoning,
                        confidence=confidence
                    ))

                    current_step += 1

            elif any(keyword in line.upper() for keyword in ['ВИСНОВОК:', 'CONCLUSION:', 'РІШЕННЯ:']):
                conclusion = line.split(':', 1)[1].strip(
                ) if ':' in line else line.strip()

            elif 'АЛЬТЕРНАТИВИ:' in line.upper() or 'ALTERNATIVES:' in line.upper():
                alt_text = line.split(':', 1)[1].strip() if ':' in line else ""
                if alt_text:
                    alternatives = [alt.strip() for alt in alt_text.split(',')]

            elif 'ЗАГАЛЬНА ВПЕВНЕНІСТЬ:' in line.upper() or 'OVERALL CONFIDENCE:' in line.upper():
                try:
                    conf_text = line.split(':', 1)[1].strip()
                    overall_confidence = float(conf_text)
                except (ValueError, IndexError):
                    pass

        # Якщо не знайшли висновку, беремо останній абзац
        if not conclusion and steps:
            conclusion = steps[-1].reasoning

        # Обчислюємо середню впевненість якщо не вказана
        if overall_confidence == 0.5 and steps:
            overall_confidence = sum(
                step.confidence for step in steps) / len(steps)

        return ReasoningResult(
            conclusion=conclusion,
            steps=steps,
            confidence=overall_confidence,
            alternative_conclusions=alternatives,
            reasoning_type=reasoning_type
        )

    async def _cleanup_impl(self) -> None:
        """Очищення ресурсів компонента мислення."""
        if self.logger:
            self.logger.info("Очищення ресурсів компонента мислення")
