"""Backend services package for AI Librarian."""

import os

# Prevent OpenMP runtime conflict between PyTorch and FAISS on macOS
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")
