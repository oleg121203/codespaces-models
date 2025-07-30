"""GitHub Models Client для роботи з Azure API."""

import os
import requests
from typing import Dict, List, Any, Optional
from ..config.settings import get_settings

class GitHubModelsClient:
    """Клієнт для роботи з GitHub Models API."""
    
    def __init__(self):
        self.settings = get_settings()
        self.token = self.settings.github_token or os.getenv("GITHUB_TOKEN")
        self.base_url = "https://models.inference.ai.azure.com"
        
    def list_models(self) -> List[Dict[str, Any]]:
        """Отримати список доступних моделей."""
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
        
        try:
            response = requests.get(f"{self.base_url}/models", headers=headers)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Error fetching models: {e}")
            return []
            
    def chat_completion(self, model: str, messages: List[Dict], **kwargs) -> Dict:
        """Виконати запит до моделі."""
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
        
        data = {
            "model": model,
            "messages": messages,
            **kwargs
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=data
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Error in chat completion: {e}")
            return {"error": str(e)}
    
    def get_available_models(self) -> Dict[str, str]:
        """Отримати мапінг доступних моделей."""
        models = self.list_models()
        chat_models = {}
        
        for model in models:
            if model.get('task') == 'chat-completion':
                # Створюємо короткий ключ з повного імені
                key = model['name'].lower().replace('-', '_')
                chat_models[key] = model['name']
        
        return chat_models
    
    def get_embedding_models(self) -> Dict[str, str]:
        """Отримати мапінг embedding моделей."""
        models = self.list_models()
        embedding_models = {}
        
        for model in models:
            if model.get('task') == 'embeddings':
                key = model['name'].lower().replace('-', '_')
                embedding_models[key] = model['name']
        
        return embedding_models
