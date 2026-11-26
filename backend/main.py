"""FastAPI Application for AI Librarian.

Exposes REST endpoints for authentication, PDF management, semantic search,
and extractive document summarization with full CORS support.
"""

import os
import sys

# Prevent OpenMP runtime conflict between PyTorch and FAISS on macOS
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")

from pathlib import Path
from typing import List, Optional
from datetime import datetime

# Ensure project root is in sys.path so backend package can be imported reliably
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi import FastAPI, HTTPException, Depends, Header, UploadFile, File, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field

from backend.services.auth import (
    signup as auth_signup,
    login as auth_login,
    decode_access_token,
    get_user_paths,
)
from backend.services.pdf_utils import extract_text_from_pdf
from backend.services.summarize import summarize_text
from backend.services.vector_store import (
    load_data,
    save_data,
    clear_all_data,
    build_index_from_uploads,
    delete_document,
    search as vector_search,
)

app = FastAPI(
    title="AI Librarian API",
    description="Backend API for AI Librarian document management, semantic search & summarization",
    version="2.0.0",
)

# Configure CORS for local development & production frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# Schemas
# ============================================================

class AuthRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1)


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1)
    top_k: int = Field(default=10, ge=1, le=50)


class SummarizeRequest(BaseModel):
    filename: str
    length: str = Field(default="medium")  # short, medium, long
    method: str = Field(default="llm")     # llm, extractive
    max_input_tokens: int = Field(default=1024, ge=128, le=1024)
    chunked: bool = Field(default=True)


# ============================================================
# Auth Dependency
# ============================================================

def get_current_user(
    authorization: Optional[str] = Header(None),
    x_username: Optional[str] = Header(None),
) -> str:
    """Extract authenticated username from Bearer token or header."""
    if authorization and authorization.startswith("Bearer "):
        token = authorization[len("Bearer "):].strip()
        user = decode_access_token(token)
        if user:
            return user

    if x_username and x_username.strip():
        return x_username.strip()

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required. Please log in.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def format_file_size(size_bytes: int) -> str:
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    else:
        return f"{size_bytes / (1024 * 1024):.1f} MB"


# ============================================================
# Endpoints
# ============================================================

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "AI Librarian API",
        "timestamp": datetime.utcnow().isoformat(),
    }


# --- Authentication ---

@app.post("/api/auth/signup")
def register_user(req: AuthRequest):
    success, message, token = auth_signup(req.username, req.password)
    if not success:
        raise HTTPException(status_code=400, detail=message)
    return {
        "success": True,
        "message": message,
        "token": token,
        "username": req.username.strip(),
    }


@app.post("/api/auth/login")
def authenticate_user(req: AuthRequest):
    success, message, token = auth_login(req.username, req.password)
    if not success:
        raise HTTPException(status_code=401, detail=message)
    return {
        "success": True,
        "message": message,
        "token": token,
        "username": req.username.strip(),
    }


@app.get("/api/auth/me")
def get_user_profile(username: str = Depends(get_current_user)):
    return {"username": username}


# --- Overview & Stats ---

@app.get("/api/stats")
def get_stats(username: str = Depends(get_current_user)):
    paths = get_user_paths(username)
    upload_dir = paths["UPLOAD_DIR"]
    pdf_files = [f for f in os.listdir(upload_dir) if f.lower().endswith(".pdf")] if os.path.exists(upload_dir) else []
    index, doc_chunks = load_data(paths)

    return {
        "username": username,
        "pdf_count": len(pdf_files),
        "chunk_count": len(doc_chunks),
        "index_status": "Ready" if index is not None and len(doc_chunks) > 0 else "Not built",
    }


# --- Document Library Management ---

@app.get("/api/documents")
def list_documents(username: str = Depends(get_current_user)):
    paths = get_user_paths(username)
    upload_dir = paths["UPLOAD_DIR"]
    os.makedirs(upload_dir, exist_ok=True)

    items = []
    for filename in sorted(os.listdir(upload_dir)):
        if filename.lower().endswith(".pdf"):
            full_path = os.path.join(upload_dir, filename)
            stat = os.stat(full_path)
            items.append({
                "name": filename,
                "size_bytes": stat.st_size,
                "size_formatted": format_file_size(stat.st_size),
                "modified_at": datetime.fromtimestamp(stat.st_mtime).strftime("%b %d, %Y %H:%M"),
            })

    return {"documents": items, "total": len(items)}


@app.post("/api/documents/upload")
async def upload_documents(
    files: List[UploadFile] = File(...),
    username: str = Depends(get_current_user),
):
    paths = get_user_paths(username)
    upload_dir = paths["UPLOAD_DIR"]
    os.makedirs(upload_dir, exist_ok=True)

    saved_files = []
    for file in files:
        if not file.filename.lower().endswith(".pdf"):
            continue
        clean_name = os.path.basename(file.filename)
        dest_path = os.path.join(upload_dir, clean_name)
        content = await file.read()
        with open(dest_path, "wb") as f:
            f.write(content)
        saved_files.append(clean_name)

    if not saved_files:
        raise HTTPException(status_code=400, detail="No valid PDF files were provided.")

    # Rebuild FAISS index automatically
    index, doc_chunks = build_index_from_uploads(paths)

    return {
        "success": True,
        "message": f"Successfully uploaded {len(saved_files)} file(s).",
        "saved_files": saved_files,
        "total_chunks": len(doc_chunks),
        "index_built": index is not None,
    }


@app.get("/api/documents/{filename}/download")
def download_document(filename: str, username: str = Depends(get_current_user)):
    paths = get_user_paths(username)
    safe_name = os.path.basename(filename)
    file_path = os.path.join(paths["UPLOAD_DIR"], safe_name)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Requested file not found in library.")

    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=safe_name,
    )


@app.delete("/api/documents/{filename}")
def delete_single_document(filename: str, username: str = Depends(get_current_user)):
    paths = get_user_paths(username)
    safe_name = os.path.basename(filename)
    file_path = os.path.join(paths["UPLOAD_DIR"], safe_name)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File does not exist.")

    index, doc_chunks = delete_document(paths, safe_name)
    return {
        "success": True,
        "message": f"Document '{safe_name}' deleted.",
        "remaining_chunks": len(doc_chunks),
    }


@app.delete("/api/documents")
def clear_library(username: str = Depends(get_current_user)):
    paths = get_user_paths(username)
    clear_all_data(paths)
    return {
        "success": True,
        "message": "All stored PDFs and vector indices have been removed.",
    }


@app.post("/api/index/rebuild")
def rebuild_index(username: str = Depends(get_current_user)):
    paths = get_user_paths(username)
    index, doc_chunks = build_index_from_uploads(paths)
    if not doc_chunks:
        return {
            "success": False,
            "message": "No valid text could be extracted from PDFs in your library.",
            "total_chunks": 0,
        }
    return {
        "success": True,
        "message": f"FAISS index successfully rebuilt with {len(doc_chunks)} chunks.",
        "total_chunks": len(doc_chunks),
    }


# --- Semantic Search ---

@app.post("/api/search")
def search_documents(req: SearchRequest, username: str = Depends(get_current_user)):
    query = req.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Search query cannot be empty.")

    paths = get_user_paths(username)
    index, doc_chunks = load_data(paths)

    if index is None or not doc_chunks:
        return {
            "query": query,
            "results": [],
            "message": "No indexed documents found. Please upload PDFs first.",
        }

    results = vector_search(index, doc_chunks, query, top_k=req.top_k)
    return {
        "query": query,
        "total_results": len(results),
        "results": results,
    }


# --- Document Summarization (BART LLM & Extractive) ---

@app.post("/api/summarize")
def summarize_document(req: SummarizeRequest, username: str = Depends(get_current_user)):
    paths = get_user_paths(username)
    safe_name = os.path.basename(req.filename)
    file_path = os.path.join(paths["UPLOAD_DIR"], safe_name)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"PDF '{safe_name}' not found.")

    try:
        text = extract_text_from_pdf(file_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to extract text: {str(e)}")

    if len(text.strip()) < 100:
        raise HTTPException(
            status_code=400,
            detail="Document text is too short or contains no readable text to summarize.",
        )

    summary, stats = summarize_text(
        text,
        length=req.length,
        method=req.method,
        max_input_tokens=req.max_input_tokens,
        chunked=req.chunked,
    )

    return {
        "filename": safe_name,
        "method": req.method,
        "summary": summary,
        "stats": stats,
    }
