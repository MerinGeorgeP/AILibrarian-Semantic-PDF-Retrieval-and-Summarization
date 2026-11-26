"""Model loaders with lazy singleton caching (zero Streamlit dependencies)."""

import functools
import logging
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)


@functools.lru_cache(maxsize=1)
def load_sentence_model():
    """Load and cache the sentence transformer embedding model.
    Tries local cached weights first for instant, offline loading.
    """
    logger.info("Loading SentenceTransformer model 'all-MiniLM-L6-v2'...")
    try:
        return SentenceTransformer("all-MiniLM-L6-v2", local_files_only=True)
    except Exception:
        return SentenceTransformer("all-MiniLM-L6-v2")


@functools.lru_cache(maxsize=1)
def load_bart_summarizer():
    """Load and cache the BART summarization model and tokenizer.
    Uses local cached weights first for instant, offline loading.
    """
    from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
    logger.info("Loading BART model 'facebook/bart-large-cnn'...")
    model_name = "facebook/bart-large-cnn"
    try:
        tokenizer = AutoTokenizer.from_pretrained(model_name, local_files_only=True)
        model = AutoModelForSeq2SeqLM.from_pretrained(model_name, local_files_only=True)
    except Exception:
        tokenizer = AutoTokenizer.from_pretrained(model_name)
        model = AutoModelForSeq2SeqLM.from_pretrained(model_name)

    model.eval()
    return tokenizer, model


@functools.lru_cache(maxsize=1)
def load_summarizer():
    """Load text-generation pipeline if needed."""
    from transformers import pipeline
    logger.info("Loading text-generation pipeline 'distilgpt2'...")
    try:
        return pipeline("text-generation", model="distilgpt2", device=-1, local_files_only=True)
    except Exception:
        return pipeline("text-generation", model="distilgpt2", device=-1)
