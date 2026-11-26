"""Document summarization service supporting both neural LLM (facebook/bart-large-cnn)
with chunk-aware map-reduce processing, and fast extractive sentence ranking.
"""

import re
import logging
from typing import Dict, Any, Tuple, List
import torch

from backend.services.models import load_bart_summarizer

logger = logging.getLogger(__name__)


def _split_into_sentences(text: str) -> List[str]:
    """Split text into sentences, handling periods, question marks, exclamation marks, and paragraphs."""
    cleaned = re.sub(r'\r\n', '\n', text)
    raw_units = re.split(r'(?<=[.!?])\s+|\n\n+', cleaned)
    units = []
    for u in raw_units:
        line = u.strip()
        if not line:
            continue
        if '\n' in line and len(line.split()) > 25:
            for sub in line.split('\n'):
                sub_clean = sub.strip()
                if len(sub_clean.split()) >= 4:
                    units.append(sub_clean)
        elif len(line.split()) >= 3:
            units.append(line)
    return units


def _clean_sentence_endings(text: str) -> str:
    """Ensure generated summary text finishes cleanly on a sentence boundary."""
    s = text.strip()
    if not s:
        return ""
    # If already ends with terminal punctuation, return
    if s[-1] in ('.', '!', '?'):
        return s

    # Find the last terminal punctuation
    last_period = max(s.rfind('.'), s.rfind('!'), s.rfind('?'))
    if last_period > len(s) * 0.6:
        # If we have a reasonable complete sentence block (>60% of text), keep up to last period
        return s[:last_period + 1].strip()
    # Otherwise just append a period
    return s + "."


def _generate_chunk_summary(
    text: str,
    tokenizer,
    model,
    min_length: int,
    max_length: int,
    num_beams: int = 2,
) -> str:
    """Generate abstractive summary for a single text chunk with BART."""
    inputs = tokenizer(text, max_length=1024, return_tensors="pt", truncation=True)
    input_ids = inputs["input_ids"]

    # Clamp min/max length relative to input size to avoid generation warnings
    input_token_count = input_ids.shape[1]
    effective_max = min(max_length, max(30, int(input_token_count * 0.85)))
    effective_min = min(min_length, max(15, int(effective_max * 0.4)))

    with torch.no_grad():
        summary_ids = model.generate(
            input_ids,
            num_beams=num_beams,
            min_length=effective_min,
            max_length=effective_max,
            early_stopping=True,
            no_repeat_ngram_size=3,
            forced_bos_token_id=0,
        )

    decoded = tokenizer.decode(summary_ids[0], skip_special_tokens=True)
    return _clean_sentence_endings(decoded)


def split_text_into_token_chunks(
    text: str,
    tokenizer,
    max_chunk_tokens: int = 650,
) -> List[str]:
    """
    Split large text into coherent chunks that each stay safely within max_chunk_tokens
    (well below the 1024 BART ceiling).
    """
    # Break by paragraphs first, then sentences
    paragraphs = [p.strip() for p in text.split("\n") if p.strip()]
    if not paragraphs:
        return []

    chunks = []
    current_lines = []
    current_tokens = 0

    for para in paragraphs:
        para_tokens = len(tokenizer.encode(para, add_special_tokens=False))

        # If a single paragraph is too large on its own, split by sentences
        if para_tokens > max_chunk_tokens:
            sentences = _split_into_sentences(para)
            for sent in sentences:
                sent_tokens = len(tokenizer.encode(sent, add_special_tokens=False))
                if current_tokens + sent_tokens > max_chunk_tokens and current_lines:
                    chunks.append(" ".join(current_lines))
                    current_lines = [sent]
                    current_tokens = sent_tokens
                else:
                    current_lines.append(sent)
                    current_tokens += sent_tokens
        else:
            if current_tokens + para_tokens > max_chunk_tokens and current_lines:
                chunks.append(" ".join(current_lines))
                current_lines = [para]
                current_tokens = para_tokens
            else:
                current_lines.append(para)
                current_tokens += para_tokens

    if current_lines:
        chunks.append(" ".join(current_lines))

    return chunks


def summarize_with_llm(
    text: str,
    length: str = "medium",
    max_input_tokens: int = 1024,
    chunked: bool = True,
) -> Tuple[str, Dict[str, Any]]:
    """
    Abstractive summarization using facebook/bart-large-cnn.
    Handles token limits (1024) via intelligent multi-chunk map-reduce processing.
    """
    clean_text = (text or "").strip()
    words = clean_text.split()
    original_word_count = len(words)

    if not clean_text or original_word_count < 25:
        summary = clean_text if clean_text else "Text too short to summarize effectively."
        return summary, {
            "original_words": original_word_count,
            "summary_words": len(summary.split()),
            "compression_ratio": 100.0,
            "method": "llm",
            "model": "facebook/bart-large-cnn",
            "chunks_processed": 0,
        }

    tokenizer, model = load_bart_summarizer()

    # Determine generation length parameters
    norm_length = (length or "medium").lower()
    if "short" in norm_length:
        single_min, single_max = 35, 90
        chunk_min, chunk_max = 20, 55
        synth_min, synth_max = 40, 100
    elif "long" in norm_length:
        single_min, single_max = 120, 300
        chunk_min, chunk_max = 45, 110
        synth_min, synth_max = 130, 320
    else:  # medium
        single_min, single_max = 70, 180
        chunk_min, chunk_max = 30, 80
        synth_min, synth_max = 75, 200

    # Check total input tokens
    total_tokens = len(tokenizer.encode(clean_text, add_special_tokens=False))
    safe_single_limit = min(max_input_tokens, 850)

    # If within token limits and not requiring multi-chunk
    if total_tokens <= safe_single_limit or not chunked:
        logger.info(f"Summarizing in single pass ({total_tokens} tokens)...")
        summary = _generate_chunk_summary(
            clean_text,
            tokenizer,
            model,
            min_length=single_min,
            max_length=single_max,
            num_beams=3,
        )
        summary_words = len(summary.split())
        ratio = round((summary_words / max(original_word_count, 1)) * 100, 1)

        return summary, {
            "original_words": original_word_count,
            "summary_words": summary_words,
            "compression_ratio": ratio,
            "method": "llm-single",
            "model": "facebook/bart-large-cnn",
            "chunks_processed": 1,
            "total_tokens": total_tokens,
        }

    # Document exceeds single-pass limit: use chunk-aware map-reduce
    logger.info(f"Document has {total_tokens} tokens. Splitting into chunks...")
    chunks = split_text_into_token_chunks(clean_text, tokenizer, max_chunk_tokens=650)
    logger.info(f"Split into {len(chunks)} chunks for BART processing.")

    if not chunks:
        chunks = [clean_text[:3000]]

    # Step 1 (Map): Summarize each chunk
    chunk_summaries = []
    for i, c in enumerate(chunks):
        c_summary = _generate_chunk_summary(
            c,
            tokenizer,
            model,
            min_length=chunk_min,
            max_length=chunk_max,
            num_beams=2,
        )
        if c_summary:
            chunk_summaries.append(c_summary)

    # Step 2 (Reduce / Synthesize):
    if len(chunk_summaries) == 1:
        final_summary = chunk_summaries[0]
    elif "long" in norm_length and len(chunk_summaries) > 3:
        # For detailed long summaries of multi-page docs, format into clean sections
        final_summary = "\n\n".join(chunk_summaries)
    else:
        # Synthesize combined chunk summaries into a cohesive unified narrative
        combined_text = " ".join(chunk_summaries)
        combined_tokens = len(tokenizer.encode(combined_text, add_special_tokens=False))

        if combined_tokens <= 1000:
            final_summary = _generate_chunk_summary(
                combined_text,
                tokenizer,
                model,
                min_length=synth_min,
                max_length=synth_max,
                num_beams=3,
            )
        else:
            # If combined summaries are still large, join clean paragraphs
            final_summary = "\n\n".join(chunk_summaries)

    final_summary = _clean_sentence_endings(final_summary)
    summary_words = len(final_summary.split())
    ratio = round((summary_words / max(original_word_count, 1)) * 100, 1)

    return final_summary, {
        "original_words": original_word_count,
        "summary_words": summary_words,
        "compression_ratio": ratio,
        "method": "llm-chunked",
        "model": "facebook/bart-large-cnn",
        "chunks_processed": len(chunks),
        "total_tokens": total_tokens,
    }


def summarize_text_extractive(
    text: str,
    length: str = "medium",
) -> Tuple[str, Dict[str, Any]]:
    """
    Extractive summarization using position and sentence length scoring.
    Supports lengths: 'short', 'medium', 'long'.
    Returns (summary_text, stats_dict).
    """
    clean_text = (text or "").strip()
    words = clean_text.split()
    original_word_count = len(words)

    if not clean_text or original_word_count < 25:
        summary = clean_text if clean_text else "Text too short to summarize effectively."
        return summary, {
            "original_words": original_word_count,
            "summary_words": len(summary.split()),
            "compression_ratio": 100.0,
            "method": "extractive",
        }

    sentences = _split_into_sentences(clean_text)

    if len(sentences) <= 3:
        summary = " ".join(sentences)
        if not summary.endswith("."):
            summary += "."
        summary_words = len(summary.split())
        ratio = round((summary_words / max(original_word_count, 1)) * 100, 1)
        return summary, {
            "original_words": original_word_count,
            "summary_words": summary_words,
            "compression_ratio": ratio,
            "method": "extractive",
        }

    scored_sentences = []
    total_sentences = len(sentences)
    for i, sentence in enumerate(sentences):
        position_score = 1.0 - (i / total_sentences)
        word_len = len(sentence.split())
        length_score = min(word_len / 20.0, 1.0)
        combined_score = (position_score * 0.55) + (length_score * 0.45)
        scored_sentences.append((combined_score, sentence, i))

    scored_sentences.sort(reverse=True, key=lambda x: x[0])

    norm_length = (length or "medium").lower()
    if "short" in norm_length:
        num_sentences = max(3, min(5, total_sentences // 4 or 3))
    elif "long" in norm_length:
        num_sentences = max(8, min(15, int(total_sentences * 0.4) or 8))
    else:
        num_sentences = max(5, min(9, int(total_sentences * 0.25) or 5))

    top_sentences = scored_sentences[:num_sentences]
    top_sentences.sort(key=lambda x: x[2])

    summary_sentences = [s[1] for s in top_sentences]
    summary = " ".join(summary_sentences)
    if not summary.endswith("."):
        summary += "."

    summary_words = len(summary.split())
    compression_ratio = round((summary_words / max(original_word_count, 1)) * 100, 1)

    return summary, {
        "original_words": original_word_count,
        "summary_words": summary_words,
        "compression_ratio": compression_ratio,
        "method": "extractive",
    }


def summarize_text(
    text: str,
    length: str = "medium",
    method: str = "llm",
    max_input_tokens: int = 1024,
    chunked: bool = True,
) -> Tuple[str, Dict[str, Any]]:
    """
    Unified summarization entry point. Dispatches to LLM (BART) or extractive method,
    with automatic graceful fallback to extractive if LLM fails.
    """
    norm_method = (method or "llm").lower()

    if "llm" in norm_method:
        try:
            return summarize_with_llm(
                text,
                length=length,
                max_input_tokens=max_input_tokens,
                chunked=chunked,
            )
        except Exception as e:
            logger.warning(f"LLM summarization failed ({e}); falling back to extractive: {e}")
            summary, stats = summarize_text_extractive(text, length=length)
            stats["fallback_from_llm"] = True
            stats["fallback_reason"] = str(e)
            return summary, stats

    return summarize_text_extractive(text, length=length)
