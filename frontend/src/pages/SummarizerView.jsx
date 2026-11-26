import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  FileText,
  Copy,
  Check,
  Download,
  BarChart3,
  Sliders,
  ArrowRight,
  RefreshCw,
  FolderOpen,
  Cpu,
  Layers,
  Info,
} from 'lucide-react';
import { api } from '../services/api';

export function SummarizerView({
  documents,
  preselectedDoc,
  onDownloadDoc,
  onNavigateToLibrary,
  showToast,
}) {
  const [selectedFile, setSelectedFile] = useState('');
  const [summaryMethod, setSummaryMethod] = useState('llm'); // 'llm' or 'extractive'
  const [summaryLength, setSummaryLength] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (preselectedDoc) {
      setSelectedFile(preselectedDoc);
    } else if (documents.length > 0 && !selectedFile) {
      setSelectedFile(documents[0].name);
    }
  }, [preselectedDoc, documents]);

  const handleSummarize = async () => {
    if (!selectedFile) {
      showToast('Please select a PDF document to summarize.', 'error');
      return;
    }

    setLoading(true);
    setSummaryData(null);

    try {
      const res = await api.summarize.generate(selectedFile, summaryLength, summaryMethod);
      setSummaryData(res);
      const isLLM = res.stats?.method?.includes('llm') || res.method === 'llm';
      showToast(
        isLLM
          ? 'Neural LLM summary generated successfully!'
          : 'Extractive summary generated successfully!',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Summarization failed. Check if PDF contains extractable text.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!summaryData?.summary) return;
    navigator.clipboard.writeText(summaryData.summary);
    setCopied(true);
    showToast('Summary copied to clipboard!', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!summaryData?.summary) return;
    const blob = new Blob([summaryData.summary], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${summaryData.filename}_${summaryMethod}_summary.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const lengthOptions = [
    { id: 'short', label: 'Concise', words: '~60–100 words' },
    { id: 'medium', label: 'Balanced', words: '~120–200 words' },
    { id: 'long', label: 'Detailed', words: '~200–350 words' },
  ];

  if (documents.length === 0) {
    return (
      <div className="glass-panel max-w-2xl mx-auto rounded-3xl p-12 text-center border border-slate-800">
        <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-30 text-indigo-400" />
        <h3 className="text-lg font-bold text-white mb-2">No Documents Available</h3>
        <p className="text-xs text-slate-400 mb-6">
          Upload PDF documents in your Library first before generating summaries.
        </p>
        <button
          onClick={onNavigateToLibrary}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all"
        >
          Go to Document Library
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Configuration Card */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 shadow-xl space-y-6">
        {/* Engine Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Summarization Engine
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSummaryMethod('llm')}
              className={`p-3.5 rounded-2xl text-left border transition-all flex items-start gap-3 ${
                summaryMethod === 'llm'
                  ? 'bg-indigo-600/15 border-indigo-500/60 shadow-lg shadow-indigo-600/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  summaryMethod === 'llm'
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                <Cpu className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-white">Neural LLM (BART-large-CNN)</p>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Recommended
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                  Abstractive synthesis via transformer seq2seq. Automatic chunk-aware map-reduce handles long documents beyond the 1024 token limit.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSummaryMethod('extractive')}
              className={`p-3.5 rounded-2xl text-left border transition-all flex items-start gap-3 ${
                summaryMethod === 'extractive'
                  ? 'bg-indigo-600/15 border-indigo-500/60 shadow-lg shadow-indigo-600/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  summaryMethod === 'extractive'
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                <Layers className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-white">Extractive Ranking</p>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-700/50 text-slate-300">
                    Fast
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                  Scores and extracts verbatim key sentences based on position and frequency. Zero hallucinations, instantaneous processing.
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
          {/* Document selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Select Document
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedFile}
                onChange={(e) => setSelectedFile(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-8 py-3 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
              >
                {documents.map((doc, idx) => (
                  <option key={idx} value={doc.name}>
                    {doc.name} ({doc.size_formatted})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Length Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Target Summary Length
            </label>
            <div className="grid grid-cols-3 gap-2">
              {lengthOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSummaryLength(opt.id)}
                  className={`p-2.5 rounded-xl text-center border transition-all ${
                    summaryLength === opt.id
                      ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300 shadow-sm'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{opt.words}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Action Button & Info */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Info className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>
              {summaryMethod === 'llm'
                ? 'BART model processes 1024-token chunks and synthesizes them into a unified summary.'
                : 'Extractive preserves exact author sentences with 0% chance of hallucination.'}
            </span>
          </div>

          <button
            onClick={handleSummarize}
            disabled={loading || !selectedFile}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {summaryMethod === 'llm'
                    ? 'Synthesizing with BART LLM...'
                    : 'Extracting Key Sentences...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate Summary</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Summary Output */}
      {summaryData && (
        <div className="glass-panel rounded-3xl p-7 border border-slate-800 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                {summaryData.stats?.method?.includes('llm') || summaryData.method === 'llm' ? (
                  <Cpu className="w-5 h-5 text-indigo-400" />
                ) : (
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{summaryData.filename}</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-400 font-mono">
                    {summaryData.stats?.model || (summaryData.method === 'llm' ? 'BART-large-CNN' : 'Extractive Ranking')}
                  </span>
                  {summaryData.stats?.chunks_processed > 1 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      Map-Reduce: {summaryData.stats.chunks_processed} Chunks Synthesized
                    </span>
                  )}
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-400">
                    {summaryLength}
                  </span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={handleDownloadTxt}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .txt</span>
              </button>

              <button
                onClick={() => onDownloadDoc(summaryData.filename)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-medium transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Source PDF</span>
              </button>
            </div>
          </div>

          {/* Stats Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Original Text</p>
              <p className="text-base font-bold text-slate-200 mt-0.5">
                {summaryData.stats?.original_words?.toLocaleString() || 0} <span className="text-xs font-normal text-slate-500">words</span>
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Summary Length</p>
              <p className="text-base font-bold text-indigo-300 mt-0.5">
                {summaryData.stats?.summary_words?.toLocaleString() || 0} <span className="text-xs font-normal text-slate-500">words</span>
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Compression</p>
              <p className="text-base font-bold text-emerald-400 mt-0.5">
                {summaryData.stats?.compression_ratio}% <span className="text-xs font-normal text-slate-500">of original</span>
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Engine</p>
              <p className="text-xs font-bold text-slate-300 mt-1 truncate">
                {summaryData.stats?.method?.includes('llm') || summaryData.method === 'llm'
                  ? 'BART-large-CNN'
                  : 'Extractive'}
              </p>
            </div>
          </div>

          {/* Summary Text Body */}
          <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-sm text-slate-200 leading-relaxed font-sans whitespace-pre-line select-text">
            {summaryData.summary}
          </div>
        </div>
      )}
    </div>
  );
}
