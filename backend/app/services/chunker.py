from __future__ import annotations
from dataclasses import dataclass
from typing import List, Tuple, Dict, Any
import re

try:
    import tiktoken  # type: ignore
except Exception:  # fallback
    tiktoken = None


def _simple_tokenize(text: str) -> List[str]:
    return re.findall(r"\S+", text)


def count_tokens(text: str, enc_name: str = "cl100k_base") -> int:
    if tiktoken is None:
        return len(_simple_tokenize(text))
    enc = tiktoken.get_encoding(enc_name)
    return len(enc.encode(text))


def split_by_tokens(text: str, max_tokens: int, stride: int, enc_name: str = "cl100k_base") -> List[Tuple[str, Tuple[int, int]]]:
    # Returns list of (chunk_text, (char_start, char_end)) relative to the original text
    if tiktoken is None:
        # whitespace-based approximation
        words = _simple_tokenize(text)
        chunks = []
        start_word = 0
        while start_word < len(words):
            end_word = min(start_word + max_tokens, len(words))
            chunk_words = words[start_word:end_word]
            chunk_text = " ".join(chunk_words)
            # approximate char offsets by searching in text; for reliability, we track cumulative
            if chunks:
                prev_end = chunks[-1][1][1]
                char_start = prev_end
                char_end = char_start + len(chunk_text)
            else:
                char_start = text.find(chunk_words[0]) if chunk_words else 0
                char_end = char_start + len(chunk_text)
            chunks.append((chunk_text, (char_start, char_end)))
            if end_word == len(words):
                break
            start_word = max(0, end_word - stride)
        return chunks
    else:
        enc = tiktoken.get_encoding(enc_name)
        tokens = enc.encode(text)
        chunks = []
        start = 0
        while start < len(tokens):
            end = min(start + max_tokens, len(tokens))
            sub = tokens[start:end]
            chunk_text = enc.decode(sub)
            # char offsets are approximate due to byte-pair decoding
            if chunks:
                prev_end = chunks[-1][1][1]
                char_start = prev_end
            else:
                char_start = 0
            char_end = char_start + len(chunk_text)
            chunks.append((chunk_text, (char_start, char_end)))
            if end == len(tokens):
                break
            start = max(0, end - stride)
        return chunks


@dataclass
class LineBBox:
    text: str
    bbox: Tuple[float, float, float, float]


def detect_section_path(line_text: str) -> str | None:
    # Simple numeric header like 1 or 1.2.3
    m = re.match(r"^(\d+(?:\.\d+)*)\s+.+", line_text.strip())
    if m:
        return m.group(1)
    # ALL CAPS heuristic
    if len(line_text) > 0 and line_text.strip().upper() == line_text.strip() and len(line_text.strip()) <= 120:
        return line_text.strip()[:50]
    return None


def chunk_page_text(
    page_text: str,
    lines: List[LineBBox],
    max_tokens: int = 280,
    stride: int = 80,
) -> List[Dict[str, Any]]:
    # produce chunks with bbox arrays for contributing lines
    chunks: List[Dict[str, Any]] = []
    splits = split_by_tokens(page_text, max_tokens=max_tokens, stride=stride)
    cursor = 0
    for idx, (chunk_text, (cstart, cend)) in enumerate(splits):
        # gather lines overlapping [cstart, cend)
        taken: List[Dict[str, Any]] = []
        running = 0
        for ln in lines:
            ln_len = len(ln.text)
            if running + ln_len < cstart:
                running += ln_len
                continue
            if running > cend:
                break
            taken.append({"text": ln.text, "bbox": ln.bbox})
            running += ln_len
        # naive section detection from first contributing line
        section = None
        if taken:
            section = detect_section_path(taken[0]["text"]) or None
        chunks.append(
            {
                "chunk_index": idx,
                "text": chunk_text,
                "token_count": count_tokens(chunk_text),
                "bbox": [t["bbox"] for t in taken],
                "section_path": section,
                "char_start": cstart,
                "char_end": cend,
            }
        )
    return chunks

