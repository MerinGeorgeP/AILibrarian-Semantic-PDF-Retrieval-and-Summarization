"""PDF text extraction and chunking utilities."""

import os
from typing import List
import pdfplumber


def extract_text_from_pdf(pdf_path: str) -> str:
    """Extract all text pages from a PDF file using pdfplumber."""
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found at {pdf_path}")

    text = ""
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text.strip()


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
    """Split text into overlapping character chunks."""
    chunks = []
    start = 0
    clean_text = text.strip()
    if not clean_text:
        return []

    while start < len(clean_text):
        end = start + chunk_size
        chunks.append(clean_text[start:end])
        start += chunk_size - overlap
    return chunks
