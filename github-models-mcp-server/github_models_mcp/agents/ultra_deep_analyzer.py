"""
Ultra Deep Analysis System
Система багатоетапного глибокого аналізу з файлом поведінки та управлінням пам'яті.
"""

import asyncio
import hashlib
import json
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path
from typing import Any

from .behavior_modeling_agent import BehaviorModelingAgent


@dataclass
class AnalysisChunk:
    """Чанк для аналізу файлів."""
    id: str
    files: list[str]
    token_estimate: int
    status: str  # 'pending', 'processing', 'completed', 'error'
    result_summary: str | None = None
    detailed_result_id: str | None = None


@dataclass
class BehaviorState:
    """Стан поведінки системи."""
    task_id: str
    task_description: str
    project_path: str
    total_files: int
    relevant_files: list[str]
    chunks: list[AnalysisChunk]
    current_phase: str
    memory_allocations: dict[str, str]  # what to remember/forget
    roadmap: list[str]  # етапи виконання
    completed_steps: list[str]
    findings: dict[str, Any]  # накопичені знахідки
    created_at: str
    updated_at: str


class UltraDeepAnalyzer:
    """Ultra Deep аналізатор з управлінням пам'яті та поведінкою."""

    def __init__(self, reasoning_agent, storage_path: str = "./ultra_deep_storage"):
        self.agent = reasoning_agent
        self.storage_path = Path(storage_path)
        self.storage_path.mkdir(exist_ok=True)
        self.behavior_file = self.storage_path / "behavior_state.json"
        self.memory_storage = self.storage_path / "memory"
        self.memory_storage.mkdir(exist_ok=True)

        # Ініціалізуємо агента моделювання поведінки
        self.behavior_agent = BehaviorModelingAgent(reasoning_agent.client)

        # Налаштування токен-лімітів
        self.max_input_tokens = 7000  # залишаємо запас
        self.chars_per_token = 4  # приблизно
        self.max_chunk_size = self.max_input_tokens * self.chars_per_token

    def _generate_id(self, content: str) -> str:
        """Генерує унікальний ID для контенту."""
        return hashlib.md5(content.encode()).hexdigest()[:8]

    async def analyze_project(self, project_path: str, analysis_prompt: str) -> dict[str, Any]:
        """
        Запускає ультра-глибокий аналіз проекту з поетапною обробкою.

        Args:
            project_path: шлях до проекту
            analysis_prompt: опис завдання для аналізу

        Returns:
            Результати аналізу з детальною інформацією
        """
        task_id = self._generate_id(
            f"{project_path}_{analysis_prompt}_{datetime.now()}")

        print("🚀 Запуск Ultra Deep аналізу")
        print(f"📋 Завдання: {analysis_prompt}")
        print("🎯 Мета: детальний аналіз проекту")
        print(f"🆔 Task ID: {task_id}")

        # Фаза 1: Сканування та фільтрація файлів
        relevant_files = await self._scan_and_filter_files(project_path, analysis_prompt)

        # Фаза 2: Розбиття на чанки
        chunks = await self._create_analysis_chunks(relevant_files)

        # Фаза 3: Ініціалізація поведінки
        behavior_state = BehaviorState(
            task_id=task_id,
            task_description=analysis_prompt,
            project_path=project_path,
            total_files=len(relevant_files),
            relevant_files=relevant_files,
            chunks=chunks,
            current_phase="initialization",
            memory_allocations={},
            roadmap=[
                "scan_and_filter",
                "chunk_analysis",
                "synthesis_phase_1",
                "deep_synthesis",
                "final_recommendations"
            ],
            completed_steps=["scan_and_filter"],
            findings={},
            created_at=datetime.now().isoformat(),
            updated_at=datetime.now().isoformat()
        )

        await self._save_behavior_state(behavior_state)

        # Фаза 4: Запуск аналізу
        results = await self._execute_analysis_pipeline(behavior_state)

        return {
            "task_id": task_id,
            "memory_info": self._analyze_memory_requirements(project_path),
            "final_analysis": results.get("final_analysis", ""),
            "stage_summaries": results.get("stage_summaries", []),
            "behavior_states": [behavior_state.__dict__],
            "total_files_analyzed": len(relevant_files)
        }

    async def _scan_and_filter_files(self, project_path: str, analysis_goal: str) -> list[str]:
        """
        Сканує проект та фільтрує релевантні файли.
        """
        print("🔍 Фаза 1: Сканування та фільтрація файлів...")

        all_files = []
        project = Path(project_path)

        # Збираємо всі Python файли
        for file_path in project.rglob("*.py"):
            if any(skip in str(file_path) for skip in ["__pycache__", ".git", "venv", ".venv"]):
                continue
            all_files.append(str(file_path))

        print(f"📊 Знайдено {len(all_files)} Python файлів")

        # Фільтруємо релевантні файли через AI
        if len(all_files) > 20:  # Якщо багато файлів, робимо попередню фільтрацію
            relevant_files = await self._ai_filter_files(all_files, analysis_goal)
        else:
            relevant_files = all_files

        print(f"✅ Відібрано {len(relevant_files)} релевантних файлів")
        return relevant_files

    async def _ai_filter_files(self, files: list[str], goal: str) -> list[str]:
        """AI фільтрація файлів за релевантністю."""

        files_info = []
        for file_path in files[:30]:  # Обмежуємо для початкового аналізу
            try:
                with open(file_path, encoding='utf-8') as f:
                    content = f.read()
                    files_info.append({
                        "path": file_path,
                        "size": len(content),
                        "preview": content[:200] + "..." if len(content) > 200 else content
                    })
            except Exception:
                continue

        filter_prompt = f"""
        Мета аналізу: {goal}

        Файли проекту:
        {json.dumps(files_info, ensure_ascii=False, indent=2)}

        Відберіть найбільш релевантні файли для аналізу цього завдання.
        Поверніть JSON список шляхів до файлів у форматі: {{"relevant_files": ["path1", "path2", ...]}}

        Критерії відбору:
        - Основні модулі та класи
        - Файли з потенційними проблемами
        - Ключова бізнес-логіка
        - Файли конфігурації
        """

        response = await self.agent.client.smart_completion(
            messages=[{"role": "user", "content": filter_prompt}],
            task_type="filtering",  # Використовуємо легку модель для фільтрації
            temperature=0.3,
            max_tokens=1000
        )

        try:
            result = json.loads(response.choices[0].message.content)
            return result.get("relevant_files", files[:10])  # fallback
        except (json.JSONDecodeError, KeyError, IndexError):
            return files[:10]  # fallback до перших 10 файлів

    async def _create_analysis_chunks(self, files: list[str]) -> list[AnalysisChunk]:
        """
        Розбиває файли на чанки для аналізу.
        """
        print("📦 Фаза 2: Створення аналітичних чанків...")

        chunks = []
        current_chunk_files = []
        current_chunk_size = 0

        for file_path in files:
            try:
                file_size = Path(file_path).stat().st_size

                # Якщо додавання файлу перевищить ліміт, створюємо новий чанк
                if current_chunk_size + file_size > self.max_chunk_size and current_chunk_files:
                    chunk = AnalysisChunk(
                        id=self._generate_id(str(current_chunk_files)),
                        files=current_chunk_files.copy(),
                        token_estimate=current_chunk_size // self.chars_per_token,
                        status="pending"
                    )
                    chunks.append(chunk)
                    current_chunk_files = []
                    current_chunk_size = 0

                current_chunk_files.append(file_path)
                current_chunk_size += file_size

            except Exception as e:
                print(f"⚠️ Помилка обробки файлу {file_path}: {e}")
                continue

        # Додаємо останній чанк
        if current_chunk_files:
            chunk = AnalysisChunk(
                id=self._generate_id(str(current_chunk_files)),
                files=current_chunk_files.copy(),
                token_estimate=current_chunk_size // self.chars_per_token,
                status="pending"
            )
            chunks.append(chunk)

        print(f"✅ Створено {len(chunks)} аналітичних чанків")
        return chunks

    async def _execute_analysis_pipeline(self, behavior_state: BehaviorState) -> dict[str, Any]:
        """
        Виконує повний пайплайн аналізу.
        """
        print("🔄 Фаза 3: Виконання аналітичного пайплайну...")

        # Аналізуємо кожен чанк
        chunk_results = []
        for i, chunk in enumerate(behavior_state.chunks):
            print(
                f"🧠 Аналіз чанку {i+1}/{len(behavior_state.chunks)} (ID: {chunk.id})")

            # Додаємо затримку між запитами для уникнення rate limit
            if i > 0:  # Не затримуємо перший запит
                print("⏳ Затримка 3 секунди для уникнення rate limit...")
                await asyncio.sleep(3)

            result = await self._analyze_chunk(chunk, behavior_state.task_description)
            chunk_results.append(result)

            # Зберігаємо результат у пам'ять
            memory_id = await self._store_in_memory(result, f"chunk_{chunk.id}")

            # Оновлюємо стан поведінки
            behavior_state.memory_allocations[f"chunk_{chunk.id}"] = memory_id
            behavior_state.completed_steps.append(f"analyzed_chunk_{chunk.id}")

            # Можна очищувати детальні дані, залишивши тільки резюме
            chunk.status = "completed"
            chunk.result_summary = result.get("summary", "")
            chunk.detailed_result_id = memory_id

            await self._save_behavior_state(behavior_state)

        # Фаза синтезу
        print("⏳ Додаткова затримка перед синтезом...")
        await asyncio.sleep(2)
        final_synthesis = await self._synthesis_phase(behavior_state, chunk_results)

        # Нова фаза: Створення моделі поведінки
        print("🧠 Фаза 5: Створення моделі поведінки...")
        await asyncio.sleep(2)
        behavior_model = await self._create_behavior_model_phase(behavior_state, chunk_results, behavior_state.task_description)

        return {
            "final_analysis": final_synthesis,
            "behavior_model": behavior_model.__dict__ if behavior_model else None,
            "stage_summaries": [result.get("summary", "") for result in chunk_results],
            "total_chunks": len(chunk_results)
        }

    async def _analyze_chunk(self, chunk: AnalysisChunk, task_description: str) -> dict[str, Any]:
        """
        Аналізує один чанк файлів.
        """
        # Збираємо контент файлів
        files_content = {}
        for file_path in chunk.files:
            try:
                with open(file_path, encoding='utf-8') as f:
                    files_content[file_path] = f.read()
            except Exception as e:
                files_content[file_path] = f"Помилка читання: {e}"

        analysis_prompt = f"""
        Завдання: {task_description}

        Аналіз чанку файлів:
        {json.dumps(files_content, ensure_ascii=False, indent=2)}

        Виконайте детальний аналіз:
        1. Виявіть потенційні проблеми
        2. Знайдіть можливості для рефакторингу
        3. Оцініть якість коду
        4. Виявіть залежності між файлами
        5. Запропонуйте покращення

        Поверніть результат у JSON форматі:
        {{
            "summary": "короткий опис знахідок",
            "issues": ["список проблем"],
            "refactor_opportunities": ["можливості рефакторингу"],
            "dependencies": ["залежності"],
            "recommendations": ["рекомендації"]
        }}
        """

        response = await self.agent.client.smart_completion(
            messages=[{"role": "user", "content": analysis_prompt}],
            task_type="deep_analysis",  # Використовуємо потужну модель для глибокого аналізу
            temperature=0.4,
            max_tokens=2000
        )

        try:
            return json.loads(response.choices[0].message.content)
        except (json.JSONDecodeError, KeyError, IndexError):
            return {
                "summary": "Помилка парсингу результату",
                "issues": [],
                "refactor_opportunities": [],
                "dependencies": [],
                "recommendations": []
            }

    async def _synthesis_phase(self, behavior_state: BehaviorState, chunk_results: list[dict[str, Any]]) -> str:
        """
        Фаза синтезу всіх результатів.
        """
        print("🔗 Фаза 4: Синтез результатів...")

        # Об'єднуємо всі знахідки
        all_issues = []
        all_recommendations = []
        all_dependencies = []

        for result in chunk_results:
            all_issues.extend(result.get("issues", []))
            all_recommendations.extend(result.get("recommendations", []))
            all_dependencies.extend(result.get("dependencies", []))

        synthesis_prompt = f"""
        Завдання: {behavior_state.task_description}

        Результати аналізу {len(behavior_state.chunks)} чанків:

        Всі виявлені проблеми:
        {json.dumps(all_issues, ensure_ascii=False, indent=2)}

        Всі рекомендації:
        {json.dumps(all_recommendations, ensure_ascii=False, indent=2)}

        Всі залежності:
        {json.dumps(all_dependencies, ensure_ascii=False, indent=2)}

        Створіть фінальний звіт з:
        1. Пріоритизованим списком проблем
        2. Планом рефакторингу
        3. Покроковими рекомендаціями
        4. Архітектурними пропозиціями
        """

        final_response = await self.agent.client.smart_completion(
            messages=[{"role": "user", "content": synthesis_prompt}],
            task_type="behavior_modeling",  # Використовуємо Claude для моделювання поведінки
            temperature=0.5,
            max_tokens=3000
        )

        # Зберігаємо фінальний результат
        final_report = final_response.choices[0].message.content
        behavior_state.findings["final_report"] = final_report
        behavior_state.current_phase = "completed"
        behavior_state.completed_steps.append("synthesis_completed")

        await self._save_behavior_state(behavior_state)

        print("🎉 Ultra Deep аналіз завершено!")
        print(f"📋 Фінальний звіт збережено в задачі {behavior_state.task_id}")

        return final_report

    async def _create_behavior_model_phase(
        self,
        behavior_state: BehaviorState,
        chunk_results: list[dict[str, Any]],
        user_goals_description: str
    ):
        """
        Створює модель поведінки на основі результатів аналізу.
        """
        print("🎯 Створення моделі поведінки для досягнення цілей...")

        # Підготовка даних для моделювання поведінки
        project_analysis = {
            "task_description": user_goals_description,
            "project_path": behavior_state.project_path,
            "analyzed_files": behavior_state.relevant_files,
            "chunk_results": chunk_results,
            "findings": behavior_state.findings
        }

        # Витягуємо цілі користувача з опису завдання
        user_goals = [user_goals_description]

        try:
            # Створюємо модель поведінки
            behavior_model = await self.behavior_agent.create_behavior_model(
                project_analysis, user_goals
            )

            # Зберігаємо модель поведінки
            model_file = self.storage_path / \
                f"behavior_model_{behavior_model.model_id}.json"
            with open(model_file, 'w', encoding='utf-8') as f:
                json.dump(asdict(behavior_model), f,
                          ensure_ascii=False, indent=2)

            print(f"✅ Модель поведінки створено: {behavior_model.model_id}")
            print(f"📊 Цілей: {len(behavior_model.goals)}")
            print(f"🔧 Дій: {len(behavior_model.actions)}")
            print(f"🔄 Послідовностей: {len(behavior_model.action_sequences)}")

            return behavior_model

        except Exception as e:
            print(f"❌ Помилка створення моделі поведінки: {e}")
            return None

    async def _store_in_memory(self, data: dict[str, Any], key: str) -> str:
        """Зберігає дані в пам'ять."""
        memory_id = self._generate_id(f"{key}_{datetime.now()}")
        memory_file = self.memory_storage / f"{memory_id}.json"

        with open(memory_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

        return memory_id

    async def _load_from_memory(self, memory_id: str) -> dict[str, Any]:
        """Завантажує дані з пам'яті."""
        memory_file = self.memory_storage / f"{memory_id}.json"

        if memory_file.exists():
            with open(memory_file, encoding='utf-8') as f:
                return json.load(f)
        return {}

    async def _save_behavior_state(self, state: BehaviorState):
        """Зберігає стан поведінки."""
        state.updated_at = datetime.now().isoformat()

        with open(self.behavior_file, 'w', encoding='utf-8') as f:
            json.dump(asdict(state), f, ensure_ascii=False, indent=2)

    async def _load_behavior_state(self) -> BehaviorState | None:
        """Завантажує стан поведінки."""
        if self.behavior_file.exists():
            with open(self.behavior_file, encoding='utf-8') as f:
                data = json.load(f)
                return BehaviorState(**data)
        return None

    async def get_task_status(self, task_id: str) -> dict[str, Any]:
        """Отримує статус завдання."""
        state = await self._load_behavior_state()

        if state and state.task_id == task_id:
            return {
                "task_id": task_id,
                "status": state.current_phase,
                "progress": f"{len(state.completed_steps)}/{len(state.roadmap)}",
                "completed_steps": state.completed_steps,
                "total_files": state.total_files,
                "memory_usage": state.memory_allocations,
                "updated_at": state.updated_at
            }

        return {"error": f"Task {task_id} not found"}

    def _analyze_memory_requirements(self, project_path: str) -> dict[str, Any]:
        """Аналізує вимоги до пам'яті проекту."""
        import os

        total_files = 0
        total_size = 0

        for root, _dirs, files in os.walk(project_path):
            for file in files:
                if self._is_relevant_file(file):
                    file_path = os.path.join(root, file)
                    try:
                        size = os.path.getsize(file_path)
                        total_size += size
                        total_files += 1
                    except OSError:
                        continue

        estimated_tokens = total_size // 4  # Rough estimate: 4 chars per token

        return {
            "total_files": total_files,
            "total_size_bytes": total_size,
            "estimated_tokens": estimated_tokens,
            "recommended_chunks": max(1, estimated_tokens // 5000),
            "memory_warning": estimated_tokens > 6000
        }

    def _is_relevant_file(self, filename: str) -> bool:
        """Перевіряє, чи файл релевантний для аналізу."""
        relevant_extensions = {'.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.cpp',
                               '.c', '.h', '.cs', '.go', '.rs', '.php', '.rb', '.swift',
                               '.kt', '.scala', '.clj', '.hs', '.ml', '.pl', '.r',
                               '.md', '.txt', '.json', '.yaml', '.yml', '.toml', '.ini'}

        ignore_patterns = {'__pycache__', '.git', 'node_modules', '.pytest_cache',
                           '.vscode', '.idea', 'build', 'dist', 'target'}

        # Check if filename contains ignore patterns
        for pattern in ignore_patterns:
            if pattern in filename.lower():
                return False

        # Check file extension
        for ext in relevant_extensions:
            if filename.lower().endswith(ext):
                return True

        return False

    async def create_integrated_diff(self, behavior_state: BehaviorState, target_file: str | None = None) -> dict[str, Any]:
        """
        Створює інтегрований diff на основі результатів ultra deep аналізу та behavior modeling.

        Args:
            behavior_state: Стан поведінки з результатами аналізу
            target_file: Конкретний файл для якого створити diff (якщо None, створює для всіх файлів)

        Returns:
            Результати створення diff
        """
        try:
            print("🔄 Створення інтегрованого diff...")

            # Створюємо модель поведінки на основі результатів аналізу
            project_analysis = {
                "task_id": behavior_state.task_id,
                "project_path": behavior_state.project_path,
                "total_files": behavior_state.total_files,
                "relevant_files": behavior_state.relevant_files,
                "findings": behavior_state.findings,
                "current_phase": behavior_state.current_phase
            }

            # Генеруємо цілі на основі знахідок
            user_goals = []
            if "issues" in behavior_state.findings:
                user_goals.extend(
                    [f"Виправити: {issue}" for issue in behavior_state.findings["issues"][:3]])
            if "improvements" in behavior_state.findings:
                user_goals.extend(
                    [f"Покращити: {imp}" for imp in behavior_state.findings["improvements"][:3]])
            if not user_goals:
                user_goals = ["Оптимізувати код",
                              "Покращити архітектуру", "Підвищити якість"]

            # Створюємо behavior model
            behavior_model = await self.behavior_agent.create_behavior_model(
                project_analysis, user_goals
            )

            # Зберігаємо модель
            model_path = self.behavior_agent.save_model(behavior_model)
            print(f"✅ Behavior модель збережена: {model_path}")

            # Створюємо diff для конкретного файлу або для найбільш проблемних
            diff_results = {}

            if target_file:
                target_files = [target_file] if Path(
                    target_file).exists() else []
            else:
                # Вибираємо файли з найбільшими проблемами
                # Топ 5 файлів
                target_files = behavior_state.relevant_files[:5]

            for file_path in target_files:
                print(f"🔄 Створення diff для {file_path}...")

                # Створюємо diff запит
                diff_prompt = f"""
                Створи unified diff для файлу {file_path} на основі результатів ultra deep аналізу:

                Знахідки аналізу:
                {json.dumps(behavior_state.findings, ensure_ascii=False, indent=2)}

                Behavior model goals:
                {[goal.description for goal in behavior_model.goals]}

                Behavior model actions:
                {[f"{action.name}: {action.description}" for action in behavior_model.actions]}

                Прочитай вміст файлу {file_path} та створи конкретний unified diff, який:
                1. Виправляє знайдені проблеми
                2. Реалізує рекомендовані покращення
                3. Слідує принципам behavior моделі
                4. Зберігає функціональність коду

                Формат відповіді: unified diff який можна застосувати через `git apply`
                """

                try:
                    # Читаємо вміст файлу
                    with open(file_path, encoding='utf-8') as f:
                        file_content = f.read()

                    # Додаємо вміст файлу до запиту
                    full_prompt = f"{diff_prompt}\n\nВміст файлу:\n```\n{file_content}\n```"

                    # Генеруємо diff через reasoning агента
                    reasoning_result = await self.agent.reason(full_prompt)

                    if reasoning_result.get("status") == "success":
                        diff_content = reasoning_result.get("conclusion", "")

                        # Зберігаємо diff у файл
                        diff_filename = f"{Path(file_path).stem}_ultra_deep.diff"
                        diff_path = self.storage_path / diff_filename

                        with open(diff_path, 'w', encoding='utf-8') as f:
                            f.write(
                                f"# Ultra Deep Analysis Diff for {file_path}\n")
                            f.write(
                                f"# Generated at: {datetime.now().isoformat()}\n")
                            f.write(f"# Task ID: {behavior_state.task_id}\n")
                            f.write(
                                f"# Behavior Model: {behavior_model.model_id}\n\n")
                            f.write(diff_content)

                        diff_results[file_path] = {
                            "diff_path": str(diff_path),
                            "diff_content": diff_content,
                            "status": "success"
                        }

                        print(f"✅ Diff створено: {diff_path}")
                    else:
                        diff_results[file_path] = {
                            "status": "error",
                            "error": reasoning_result.get("error", "Не вдалося створити diff")
                        }
                        print(f"❌ Помилка створення diff для {file_path}")

                except Exception as e:
                    diff_results[file_path] = {
                        "status": "error",
                        "error": str(e)
                    }
                    print(f"❌ Помилка обробки файлу {file_path}: {e}")

            # Створюємо загальний diff-скрипт
            if diff_results:
                apply_script_path = self.storage_path / \
                    f"apply_ultra_deep_diffs_{behavior_state.task_id}.sh"

                with open(apply_script_path, 'w', encoding='utf-8') as f:
                    f.write("#!/bin/bash\n")
                    f.write("# Ultra Deep Analysis - Apply All Diffs\n")
                    f.write(f"# Generated at: {datetime.now().isoformat()}\n")
                    f.write(f"# Task ID: {behavior_state.task_id}\n\n")

                    for file_path, result in diff_results.items():
                        if result.get("status") == "success":
                            f.write(
                                f"echo 'Applying diff for {file_path}...'\n")
                            f.write(f"git apply '{result['diff_path']}'\n")
                            f.write(f"echo 'Done: {file_path}'\n\n")

                    f.write("echo 'All Ultra Deep diffs applied!'\n")

                # Робимо скрипт виконуваним
                import stat
                apply_script_path.chmod(
                    apply_script_path.stat().st_mode | stat.S_IEXEC)

                print(f"✅ Скрипт застосування diff: {apply_script_path}")

            # Створюємо підсумковий звіт
            summary_report = {
                "task_id": behavior_state.task_id,
                "behavior_model_id": behavior_model.model_id,
                "behavior_model_path": model_path,
                "processed_files": len(diff_results),
                "successful_diffs": len([r for r in diff_results.values() if r.get("status") == "success"]),
                "failed_diffs": len([r for r in diff_results.values() if r.get("status") == "error"]),
                "diff_results": diff_results,
                "apply_script": str(apply_script_path) if diff_results else None,
                "created_at": datetime.now().isoformat()
            }

            # Зберігаємо звіт
            report_path = self.storage_path / \
                f"ultra_deep_diff_report_{behavior_state.task_id}.json"
            with open(report_path, 'w', encoding='utf-8') as f:
                json.dump(summary_report, f, ensure_ascii=False, indent=2)

            print(f"✅ Звіт збережено: {report_path}")

            return summary_report

        except Exception as e:
            print(f"❌ Помилка створення інтегрованого diff: {e}")
            return {
                "status": "error",
                "error": str(e),
                "task_id": behavior_state.task_id if behavior_state else None
            }
