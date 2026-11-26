import React, { useState } from 'react';
import {
  Search as SearchIcon,
  Sparkles,
  FileText,
  Download,
  SlidersHorizontal,
  ChevronDown,
  Layers,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';

export function SearchView({
  stats,
  documents,
  onDownloadDoc,
  onNavigateToSummarize,
  showToast,
}) {
  const [query, setQuery] = useState('');
  const [topK, setTopK] = useState(10);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [searchedQuery, setSearchedQuery] = useState('');

  const sampleQueries = [
    'Context-free grammars and languages',
    'Chomsky normal form',
    'Regular expressions vs automata',
    'Matrix rank and eigenvalues',
  ];

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    const cleanQuery = query.trim();
    if (!cleanQuery) {
      showToast('Please enter a search query.', 'error');
      return;
    }

    if (stats?.index_status !== 'Ready' || stats?.chunk_count === 0) {
      showToast('No indexed documents found. Please upload PDFs first in the Library tab.', 'info');
      return;
    }

    setLoading(true);
    try {
      const res = await api.search.query(cleanQuery, topK);
      setResults(res.results || []);
      setSearchedQuery(cleanQuery);
    } catch (err) {
      showToast(err.message || 'Search failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChipClick = (sample) => {
    setQuery(sample);
    setTimeout(() => {
      // Auto-trigger search with this query
      api.search.query(sample, topK)
        .then((res) => {
          setResults(res.results || []);
          setSearchedQuery(sample);
        })
        .catch((err) => showToast(err.message || 'Search failed.', 'error'));
    }, 50);
  };

  const getScoreColor = (score) => {
    if (score >= 70) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (score >= 50) return 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30';
    return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Search Input Box */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 shadow-xl">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="relative">
            <SearchIcon className="w-5 h-5 text-indigo-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask anything or search key concepts across all your PDFs..."
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-2xl pl-12 pr-32 py-3.5 text-base text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all font-sans"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs shadow-md shadow-indigo-600/30 disabled:opacity-40 transition-all flex items-center gap-1.5"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Search</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {/* Search options & suggested chips */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-400" /> Suggestions:
              </span>
              {sampleQueries.map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleChipClick(sample)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white text-[11px] font-medium border border-slate-700/60 transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0 text-xs text-slate-400">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Top results:</span>
              <select
                value={topK}
                onChange={(e) => setTopK(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </div>
          </div>
        </form>
      </div>

      {/* Results Section */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-4 bg-slate-800/60 rounded w-1/4" />
          {[1, 2, 3].map((n) => (
            <div key={n} className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-3">
              <div className="flex justify-between">
                <div className="h-5 bg-slate-800 rounded w-1/3" />
                <div className="h-5 bg-slate-800 rounded w-16" />
              </div>
              <div className="h-3 bg-slate-800/70 rounded w-full" />
              <div className="h-3 bg-slate-800/70 rounded w-4/5" />
            </div>
          ))}
        </div>
      ) : results !== null ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>
              Found <strong className="text-white">{results.length}</strong> matching document passages for "
              <span className="text-indigo-300 font-medium">{searchedQuery}</span>"
            </span>
            <span className="font-mono text-[11px]">FAISS L2 Normalized</span>
          </div>

          {results.length === 0 ? (
            <div className="glass-panel rounded-2xl p-12 text-center text-slate-400 border border-slate-800">
              <SearchIcon className="w-10 h-10 mx-auto mb-3 opacity-30 text-indigo-400" />
              <h4 className="text-base font-semibold text-white">No relevant passages found</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Try rephrasing your search query or uploading additional PDFs with relevant subject matter.
              </p>
            </div>
          ) : (
            results.map((res, idx) => (
              <div
                key={idx}
                className="glass-panel p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all space-y-4"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <h4 className="text-sm font-bold text-white truncate">{res.filename}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Vector Distance: {res.distance}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border shrink-0 ${getScoreColor(
                      res.relevance_score
                    )}`}
                  >
                    {res.relevance_score}% Match
                  </span>
                </div>

                {/* Chunk text snippet */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-line">
                  {res.chunk}
                </div>

                {/* Footer action bar */}
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-slate-500 text-[11px] flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" /> Passages deduplicated by document
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onDownloadDoc(res.filename)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                    <button
                      onClick={() => onNavigateToSummarize(res.filename)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Summarize Document</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Empty / Initial State */
        <div className="glass-panel rounded-3xl p-12 text-center border border-slate-800/80">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mx-auto mb-4">
            <SearchIcon className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Semantic Passage Retrieval</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Enter any conceptual query, question, or keyword above. The FAISS vector database calculates cosine/L2
            distance against stored PDF embeddings to surface the exact relevant passages.
          </p>
        </div>
      )}
    </div>
  );
}
