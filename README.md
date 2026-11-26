# 📚 AI Librarian (Full-Stack Edition)

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20+%20Vite-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![PyTorch](https://img.shields.io/badge/Deep%20Learning-PyTorch-EE4C2C?style=flat&logo=pytorch&logoColor=white)](https://pytorch.org)
[![HuggingFace](https://img.shields.io/badge/Transformers-BART%20%7C%20MiniLM-FFD21E?style=flat&logo=huggingface&logoColor=black)](https://huggingface.co)
[![FAISS](https://img.shields.io/badge/Vector%20Store-FAISS--CPU-blue?style=flat)](https://github.com/facebookresearch/faiss)

**AI Librarian** is a full-stack, AI-powered academic and research document management system. It replaces legacy monolithic Streamlit interfaces with a decoupled, high-performance architecture featuring a **FastAPI** backend and a bespoke **React + Vite + Tailwind CSS** dark-mode editorial frontend.

---

## 🌟 Key Features

### 🧠 Dual-Engine Document Summarizer
- **Neural LLM Mode (Default — `facebook/bart-large-cnn`)**:
  - Abstractive sequence-to-sequence document summarization.
  - **Chunk-Aware Map-Reduce Pipeline**: Automatically resolves the 1024-token context window limit of BART. Long multi-page PDFs are chunked into sentence-bounded segments ($\le 650$ tokens), mapped through BART, and synthesized in a secondary reduction pass into a single cohesive narrative.
  - Sentence-boundary cleanup eliminates mid-sentence truncations.
- **Extractive Mode**:
  - Heuristic sentence scoring based on positional weight and length.
  - Zero hallucination risk, providing fast verbatim excerpts of key findings.
- **Configurable Depths**:
  - **Concise**: ~60–100 words
  - **Balanced**: ~120–200 words
  - **Detailed**: ~200–350 words
- **Real-Time Analytics**: Reports original word count, summary word count, compression percentage, and chunk count.

### 🔍 Neural Semantic Vector Search
- **Embedding Model**: `all-MiniLM-L6-v2` dense passage retrieval (384-dimensional space).
- **Index Engine**: FAISS normalized $L_2$ vector index (equivalent to cosine similarity).
- **Relevance Scoring**: Automatically translates distance scores to human-readable confidence percentages ($0-100\%$).
- **Document Chunking**: Overlapping 1000-character windows with 200-character context buffers preserve boundary information.

### 📁 Multi-Tenant Document Library
- **Drag-and-Drop Ingestion**: Multi-file PDF uploads with automatic text extraction via `pdfplumber`.
- **Automatic Indexing**: Background index rebuilding whenever documents are added or removed.
- **User-Isolated Storage**: Dedicated document directories and serialized index files for each authenticated user (`users/<username>/`).
- **One-Click Export**: Download original PDFs or generated summaries directly in `.txt` format.

### 🔐 Authentication & Session Persistence
- Secure SHA-256 password hashing with salt.
- JWT (JSON Web Token) authentication with bearer header inspection and persistent client-side state.
- Graceful session recovery and fallback authorization.

### 🎨 Editorial Dark-Mode Interface
- Glassmorphic panels with subtle blur and high-contrast typography.
- Tab-based navigation across **Dashboard**, **Document Library**, **Semantic Search**, and **AI Summarizer**.
- Non-blocking asynchronous notifications and status indicators.

---

## 📐 Map-Reduce LLM Summarization Architecture

```
                                  [Uploaded PDF Document]
                                             │
                                   (pdfplumber extraction)
                                             │
                                     [Raw Text Stream]
                                             │
                     ┌───────────────────────┴───────────────────────┐
             Token Count ≤ 850                               Token Count > 850
                     │                                               │
             [Single-Pass BART]                      [Sentence-Bounded Chunker]
                     │                                   (≤ 650 tokens/chunk)
                     │                                               │
                     │                                 ┌─────────────┼─────────────┐
                     │                              Chunk 1       Chunk 2       Chunk N
                     │                                 │             │             │
                     │                            [BART Map]    [BART Map]    [BART Map]
                     │                                 │             │             │
                     │                                 └─────────────┬─────────────┘
                     │                                        [Merged Draft]
                     │                                               │
                     │                                         [BART Reduce]
                     │                                        (Synthesis Pass)
                     │                                               │
                     └───────────────────────┬───────────────────────┘
                                             │
                                 [Clean Sentence Trimmer]
                                             │
                              [Final Abstractive Summary]
```

---

## 🏗️ Project Structure

```
ai-librarian/
├── backend/
│   ├── main.py                  # FastAPI REST API server with CORS & endpoints
│   ├── requirements.txt         # Clean backend dependencies (no Streamlit)
│   └── services/
│       ├── __init__.py          # OpenMP and environment configuration
│       ├── auth.py              # User authentication, JWT encoding/decoding & path routing
│       ├── models.py            # Cached singleton loaders (BART & SentenceTransformer)
│       ├── pdf_utils.py         # PDF text extraction (pdfplumber) & chunking logic
│       ├── summarize.py         # Chunk-aware BART LLM & extractive summarizers
│       └── vector_store.py      # FAISS indexing, persistence & semantic search
├── frontend/
│   ├── package.json             # React, Vite, Tailwind CSS, Lucide icons
│   ├── vite.config.js           # Vite dev server with proxy to backend
│   ├── tailwind.config.js       # Editorial dark theme design system
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx      # Navigation sidebar with real-time stats
│   │   │   ├── Header.jsx       # User profile & logout controls
│   │   │   ├── Toast.jsx        # Non-blocking notification toasts
│   │   │   └── AuthModal.jsx    # Login / Sign up modal interface
│   │   ├── pages/
│   │   │   ├── DashboardView.jsx   # System metrics, quick actions & overview
│   │   │   ├── LibraryView.jsx     # Document upload, listing & deletion
│   │   │   ├── SearchView.jsx      # Semantic search with relevance rankings
│   │   │   └── SummarizerView.jsx  # Dual-engine summary generator & analytics
│   │   ├── services/
│   │   │   └── api.js           # API client handling JWT storage & requests
│   │   ├── styles/
│   │   │   └── index.css        # Tailwind directives, animations & glassmorphism
│   │   ├── App.jsx              # Application state coordinator
│   │   └── main.jsx             # React DOM root entry
├── users/                       # User data isolation root
│   ├── users_db.pkl             # Hashed credentials database
│   └── <username>/
│       ├── uploaded_pdfs/       # Stored source PDFs
│       ├── faiss_index.index    # Precomputed FAISS index
│       └── doc_chunks.pkl       # Serialized document passages
└── requirements.txt             # Root requirements specification
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Python**: 3.10, 3.11, or 3.12
- **Node.js**: 18.x or newer
- **npm**: 9.x or newer

---

### 2. Backend Setup

1. **Activate or create your Python virtual environment**:
   ```bash
   # From the project root:
   python3 -m venv .venv
   source .venv/bin/activate
   ```

2. **Install backend dependencies**:
   ```bash
   pip install -r backend/requirements.txt
   ```

3. **Start the FastAPI server**:
   ```bash
   uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   - REST API Root: `http://localhost:8000`
   - Interactive Swagger API Docs: `http://localhost:8000/docs`
   - ReDoc Documentation: `http://localhost:8000/redoc`

---

### 3. Frontend Setup

1. **Open a new terminal tab and navigate to the frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install frontend dependencies**:
   ```bash
   npm install
   ```

3. **Start the Vite development server**:
   ```bash
   npm run dev
   ```
   - Open your browser at `http://localhost:5173`

---

## 📡 REST API Reference

| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `POST` | `/api/auth/signup` | Register a new user account | No |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT access token | No |
| `GET` | `/api/auth/me` | Fetch active user identity | Yes |
| `GET` | `/api/stats` | Retrieve library and FAISS index statistics | Yes |
| `GET` | `/api/documents` | List all PDFs stored in user library | Yes |
| `POST` | `/api/documents/upload` | Upload one or multiple PDFs and update FAISS index | Yes |
| `GET` | `/api/documents/{filename}/download` | Stream and download source PDF | Yes |
| `DELETE` | `/api/documents/{filename}` | Delete a PDF and update FAISS index | Yes |
| `DELETE` | `/api/documents` | Clear all library files and wipe vector store | Yes |
| `POST` | `/api/index/rebuild` | Manually rebuild FAISS vector index | Yes |
| `POST` | `/api/search` | Execute dense passage semantic search | Yes |
| `POST` | `/api/summarize` | Generate abstractive (BART) or extractive summary | Yes |

### Example: Summarization Request
```http
POST /api/summarize
Content-Type: application/json
Authorization: Bearer <TOKEN>

{
  "filename": "quantum_computing.pdf",
  "length": "medium",
  "method": "llm",
  "max_input_tokens": 1024,
  "chunked": true
}
```

### Example: Summarization Response
```json
{
  "filename": "quantum_computing.pdf",
  "method": "llm",
  "summary": "Quantum computing utilizes the principles of quantum mechanics, such as superposition and entanglement, to perform computations that are intractable on classical systems. Recent developments in superconducting qubits have demonstrated significant advances toward fault-tolerant computing.",
  "stats": {
    "original_words": 2840,
    "summary_words": 37,
    "compression_ratio": 1.3,
    "method": "llm-chunked",
    "model": "facebook/bart-large-cnn",
    "chunks_processed": 5,
    "total_tokens": 3720
  }
}
```

---

## 🛠️ Production Build

To build the static production distribution of the frontend:
```bash
cd frontend
npm run build
```
Optimized assets are emitted to `frontend/dist/` and can be served via NGINX, Cloudflare Pages, Vercel, or FastAPI's static mount.

---

## 💡 Technical Notes

- **macOS OpenMP Optimization**: `backend/services/__init__.py` and `backend/main.py` explicitly set `KMP_DUPLICATE_LIB_OK=TRUE` and `OMP_NUM_THREADS=1` to prevent runtime collisions between PyTorch and FAISS.
- **Offline Model Fallback**: Both `SentenceTransformer` and BART loaders check local caches (`local_files_only=True`) first, enabling instant initialization and offline operation after the first load.

---

## 👨‍💻 Author

**Merin George P**
