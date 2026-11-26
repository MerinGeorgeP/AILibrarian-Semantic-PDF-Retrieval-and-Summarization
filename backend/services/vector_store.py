"""FAISS vector store and similarity search services."""

import os
import pickle
import shutil
from typing import Dict, List, Tuple, Any, Optional

import faiss
import numpy as np

from backend.services.models import load_sentence_model
from backend.services.pdf_utils import extract_text_from_pdf, chunk_text


def build_faiss_index(doc_chunks: List[Tuple[str, str]]):
    """Build a normalized L2 FAISS index from document chunks."""
    if not doc_chunks:
        return None

    model = load_sentence_model()
    texts = [chunk for _, chunk in doc_chunks]
    embeddings = model.encode(texts, convert_to_tensor=False)
    embeddings = np.array(embeddings, dtype=np.float32)
    faiss.normalize_L2(embeddings)
    index = faiss.IndexFlatL2(embeddings.shape[1])
    index.add(embeddings)
    return index


def save_data(index, doc_chunks: List[Tuple[str, str]], paths: Dict[str, str]) -> None:
    """Persist FAISS index and chunk metadata to disk."""
    if index is not None:
        faiss.write_index(index, paths["INDEX_PATH"])
    with open(paths["DOC_CHUNKS_PATH"], "wb") as f:
        pickle.dump(doc_chunks, f)


def load_data(paths: Dict[str, str]) -> Tuple[Optional[Any], List[Tuple[str, str]]]:
    """Load FAISS index and doc_chunks from disk."""
    index = None
    doc_chunks = []
    if os.path.exists(paths["INDEX_PATH"]) and os.path.exists(paths["DOC_CHUNKS_PATH"]):
        try:
            index = faiss.read_index(paths["INDEX_PATH"])
            with open(paths["DOC_CHUNKS_PATH"], "rb") as f:
                doc_chunks = pickle.load(f)
        except Exception:
            index = None
            doc_chunks = []
    return index, doc_chunks


def clear_all_data(paths: Dict[str, str]) -> None:
    """Clear uploaded PDFs and delete FAISS index files for a user."""
    if os.path.exists(paths["UPLOAD_DIR"]):
        shutil.rmtree(paths["UPLOAD_DIR"])
    os.makedirs(paths["UPLOAD_DIR"], exist_ok=True)

    if os.path.exists(paths["INDEX_PATH"]):
        try:
            os.remove(paths["INDEX_PATH"])
        except OSError:
            pass

    if os.path.exists(paths["DOC_CHUNKS_PATH"]):
        try:
            os.remove(paths["DOC_CHUNKS_PATH"])
        except OSError:
            pass


def build_index_from_uploads(paths: Dict[str, str]) -> Tuple[Optional[Any], List[Tuple[str, str]]]:
    """
    Extract text from all stored PDFs, chunk them, build FAISS index, and persist.
    Returns (index, doc_chunks).
    """
    os.makedirs(paths["UPLOAD_DIR"], exist_ok=True)
    files = [f for f in os.listdir(paths["UPLOAD_DIR"]) if f.lower().endswith(".pdf")]
    doc_chunks = []

    for file in files:
        pdf_path = os.path.join(paths["UPLOAD_DIR"], file)
        try:
            text = extract_text_from_pdf(pdf_path)
            if text.strip():
                chunks = chunk_text(text)
                doc_chunks.extend([(file, c) for c in chunks])
        except Exception as e:
            print(f"Error extracting text from {file}: {e}")

    if not doc_chunks:
        if os.path.exists(paths["INDEX_PATH"]):
            try:
                os.remove(paths["INDEX_PATH"])
            except OSError:
                pass
        with open(paths["DOC_CHUNKS_PATH"], "wb") as f:
            pickle.dump([], f)
        return None, []

    index = build_faiss_index(doc_chunks)
    save_data(index, doc_chunks, paths)
    return index, doc_chunks


def delete_document(paths: Dict[str, str], filename: str) -> Tuple[Optional[Any], List[Tuple[str, str]]]:
    """Remove a specific document and rebuild the FAISS index."""
    file_path = os.path.join(paths["UPLOAD_DIR"], filename)
    if os.path.exists(file_path):
        os.remove(file_path)
    return build_index_from_uploads(paths)


def search(index, doc_chunks: List[Tuple[str, str]], query: str, top_k: int = 10) -> List[Dict[str, Any]]:
    """
    Semantic search over the FAISS index.
    Returns deduplicated results sorted by relevance.
    """
    if index is None or not doc_chunks or not query.strip():
        return []

    model = load_sentence_model()
    q_emb = model.encode([query])
    q_emb = np.array(q_emb, dtype=np.float32)
    faiss.normalize_L2(q_emb)

    k = min(top_k * 3, len(doc_chunks))  # Fetch extra to deduplicate per document
    distances, indices = index.search(q_emb, k)

    seen_files = set()
    results = []
    for idx, dist in zip(indices[0], distances[0]):
        if idx < 0 or idx >= len(doc_chunks):
            continue
        filename, chunk = doc_chunks[idx]
        if filename not in seen_files:
            seen_files.add(filename)
            distance_val = float(dist)
            # Normalized score calculation from L2 distance (0 to 2 for normalized vectors)
            # score = 100% when distance is 0, ~50% when distance is 1.0
            relevance_pct = max(0.0, min(100.0, round((1.0 - (distance_val / 2.0)) * 100, 1)))
            results.append({
                "filename": filename,
                "chunk": chunk,
                "distance": round(distance_val, 4),
                "relevance_score": relevance_pct
            })
            if len(results) >= top_k:
                break

    return results
