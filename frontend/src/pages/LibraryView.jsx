import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  Trash2,
  Download,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Search,
  FolderOpen,
} from 'lucide-react';
import { api } from '../services/api';

export function LibraryView({
  documents,
  stats,
  onRefresh,
  onDownloadDoc,
  onNavigateToSummarize,
  showToast,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await uploadFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInputChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      await uploadFiles(Array.from(e.target.files));
      e.target.value = ''; // Reset input
    }
  };

  const uploadFiles = async (files) => {
    const pdfs = files.filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      showToast('Please select valid PDF files (.pdf)', 'error');
      return;
    }

    setUploading(true);
    try {
      const res = await api.documents.upload(pdfs);
      showToast(`Uploaded ${pdfs.length} document(s). Index updated (${res.total_chunks} chunks).`, 'success');
      await onRefresh();
    } catch (err) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (filename) => {
    if (!window.confirm(`Delete "${filename}" from your library?`)) return;
    try {
      await api.documents.delete(filename);
      showToast(`Deleted ${filename} and updated vector index.`, 'info');
      await onRefresh();
    } catch (err) {
      showToast(err.message || 'Failed to delete file.', 'error');
    }
  };

  const handleClearAll = async () => {
    try {
      await api.documents.clearAll();
      showToast('All PDFs and index cleared.', 'info');
      setConfirmClear(false);
      await onRefresh();
    } catch (err) {
      showToast(err.message || 'Failed to clear library.', 'error');
    }
  };

  const handleRebuildIndex = async () => {
    setRebuilding(true);
    try {
      const res = await api.index.rebuild();
      if (res.success) {
        showToast(`Index rebuilt successfully with ${res.total_chunks} chunks.`, 'success');
      } else {
        showToast(res.message || 'No text found to index.', 'info');
      }
      await onRefresh();
    } catch (err) {
      showToast(err.message || 'Rebuild failed.', 'error');
    } finally {
      setRebuilding(false);
    }
  };

  const filteredDocs = documents.filter((d) =>
    d.name.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all duration-200 relative overflow-hidden group ${
          isDragging
            ? 'border-indigo-400 bg-indigo-950/30 scale-[1.01]'
            : 'border-slate-700/80 hover:border-indigo-500/50 bg-slate-900/40 hover:bg-slate-900/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          multiple
          onChange={handleFileInputChange}
          className="hidden"
        />

        <div className="max-w-md mx-auto flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
            {uploading ? (
              <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
            ) : (
              <UploadCloud className="w-8 h-8" />
            )}
          </div>
          <h3 className="text-base font-bold text-white mb-1">
            {uploading ? 'Processing & Indexing PDFs...' : 'Drop your PDF files here'}
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Supports multiple documents. Files are parsed with pdfplumber and semantic embeddings are stored in FAISS immediately.
          </p>
          <button
            type="button"
            disabled={uploading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all"
          >
            Browse Local Files
          </button>
        </div>
      </div>

      {/* Library Controls & Listing */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-indigo-400" />
              <span>Library Contents</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-mono font-medium">
              {documents.length} {documents.length === 1 ? 'file' : 'files'}
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleRebuildIndex}
              disabled={rebuilding || documents.length === 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs font-semibold transition-all disabled:opacity-40"
              title="Re-extract text and rebuild FAISS index"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${rebuilding ? 'animate-spin text-indigo-400' : ''}`} />
              <span>{rebuilding ? 'Rebuilding...' : 'Rebuild Index'}</span>
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 p-1 rounded-xl">
                <button
                  onClick={handleClearAll}
                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-colors"
                >
                  Confirm Delete All
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 text-slate-400 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                disabled={documents.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>

        {/* Search input for filtering files */}
        {documents.length > 3 && (
          <div className="relative mb-4">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter stored documents..."
              className="w-full bg-slate-900/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        )}

        {/* Files Grid / List */}
        {documents.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30 text-slate-400" />
            <p className="text-sm font-medium">Your library is currently empty.</p>
            <p className="text-xs text-slate-500 mt-1">Upload a PDF above to begin semantic exploration.</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs">
            No documents matching "{searchFilter}"
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredDocs.map((doc, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0 pr-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500/15 to-rose-600/5 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="truncate">
                    <h4 className="text-sm font-semibold text-slate-200 truncate group-hover:text-white transition-colors">
                      {doc.name}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
                      <span>{doc.size_formatted}</span>
                      <span>•</span>
                      <span>{doc.modified_at}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onDownloadDoc(doc.name)}
                    title="Download Original PDF"
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onNavigateToSummarize(doc.name)}
                    title="Summarize Document"
                    className="p-2 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-600/15 rounded-lg transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDelete(doc.name)}
                    title="Delete PDF"
                    className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
