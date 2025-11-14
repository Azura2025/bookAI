from __future__ import annotations
from typing import List, Dict, Any, Tuple
import os

from ..config import settings


class LLMProvider:
    def generate(self, prompt: str) -> str:
        raise NotImplementedError


class OpenAIProvider(LLMProvider):
    def __init__(self, model: str):
        from openai import OpenAI  # type: ignore

        self.client = OpenAI()
        self.model = model

    def generate(self, prompt: str) -> str:
        resp = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
        )
        return resp.choices[0].message.content or ""


class OllamaProvider(LLMProvider):
    def __init__(self, model: str):
        import ollama  # type: ignore

        self.ollama = ollama
        self.model = model

    def generate(self, prompt: str) -> str:
        r = self.ollama.chat(model=self.model, messages=[{"role": "user", "content": prompt}])
        return r.get("message", {}).get("content", "")


class FallbackProvider(LLMProvider):
    def generate(self, prompt: str) -> str:
        return ""  # leave empty; pipeline will synthesize from passages


def get_llm() -> LLMProvider:
    if settings.llm_provider == "openai":
        return OpenAIProvider(settings.llm_model or "gpt-4o")
    if settings.llm_provider == "ollama":
        return OllamaProvider(settings.llm_model or "llama3.1:8b")
    return FallbackProvider()


def build_prompt(query: str, passages: List[Dict[str, Any]]) -> str:
    # passages: [{chunk_id, page_number, text, start_hint, end_hint}]
    lines = [
        "You are a precise assistant. Answer using only the provided passages.",
        "Cite sources inline by placing bracketed markers [chunk_id] immediately after the sentence supported by that chunk.",
        "If multiple chunks support the same sentence, append multiple markers like [12][34].",
        "Do not fabricate information.",
        "Question:",
        query,
        "\nPassages:",
    ]
    for p in passages:
        lines.append(f"[chunk:{p['chunk_id']} page:{p.get('page_number')}] {p['text']}")
    lines.append("\nAnswer:")
    return "\n".join(lines)


def extract_citation_spans(answer: str) -> List[Tuple[int, int, int]]:
    # Returns list of (chunk_id, start, end) spans where [chunk_id] markers appear; removes them from the text positions for highlighting is non-trivial.
    spans: List[Tuple[int, int, int]] = []
    i = 0
    while True:
        s = answer.find("[", i)
        if s == -1:
            break
        e = answer.find("]", s)
        if e == -1:
            break
        inside = answer[s + 1 : e]
        if inside.isdigit():
            chunk_id = int(inside)
            spans.append((chunk_id, s, e + 1))
        i = e + 1
    return spans


def build_summary_prompt(passages: List[Dict[str, Any]], mode: str, target_tokens: int) -> str:
    # passages: [{chunk_id, page_number, text}]
    lines = [
        f"You are a summarization assistant. Create a {mode} summary using only the provided passages.",
        f"Target length: approximately {target_tokens} tokens.",
        "Cite sources inline by placing bracketed markers [chunk_id] immediately after sentences supported by that chunk.",
        "If multiple chunks support the same content, append multiple markers like [12][34].",
        "Do not fabricate information.",
        "\nPassages:",
    ]
    for p in passages:
        lines.append(f"[chunk:{p['chunk_id']} page:{p.get('page_number')}] {p['text']}")
    lines.append(f"\n{mode.capitalize()} Summary:")
    return "\n".join(lines)

