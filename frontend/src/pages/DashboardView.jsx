import React from 'react';
import {
  FolderOpen,
  Search,
  Sparkles,
  Database,
  Layers,
  ArrowUpRight,
  FileText,
  Cpu,
  Clock,
  Download,
  CheckCircle2,
} from 'lucide-react';

export function DashboardView({ stats, documents, onNavigate, onDownloadDoc }) {
  const statCards = [
    {
      title: 'Stored PDFs',
      value: stats?.pdf_count ?? documents.length,
      unit: 'documents',
      icon: FolderOpen,
      color: 'from-blue-500/20 to-indigo-500/10 border-blue-500/30 text-blue-400',
    },
    {
      title: 'Indexed Chunks',
      value: stats?.chunk_count ?? 0,
      unit: 'text embeddings',
      icon: Layers,
      color: 'from-indigo-500/20 to-purple-500/10 border-indigo-500/30 text-indigo-400',
    },
    {
      title: 'Vector Index Status',
      value: stats?.index_status || 'Unknown',
      unit: 'FAISS FlatL2',
      icon: Database,
      color:
        stats?.index_status === 'Ready'
          ? 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-400'
          : 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-400',
    },
    {
      title: 'Embedding Model',
      value: 'MiniLM-L6',
      unit: '384 dimensions',
      icon: Cpu,
      color: 'from-violet-500/20 to-fuchsia-500/10 border-violet-500/30 text-violet-400',
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`p-5 rounded-2xl bg-gradient-to-br ${card.color} border bg-[#111827]/70 backdrop-blur-sm relative overflow-hidden group`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {card.title}
                </span>
                <div className="p-2 rounded-xl bg-slate-900/60 border border-white/5">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-white tracking-tight">
                  {card.value}
                </span>
                <span className="text-xs font-mono text-slate-400">{card.unit}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          onClick={() => onNavigate('library')}
          className="glass-card p-6 rounded-2xl cursor-pointer transition-all hover:-translate-y-1 group"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4 group-hover:scale-105 transition-transform">
            <FolderOpen className="w-6 h-6" />
          </div>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-base font-bold text-white group-hover:text-blue-300 transition-colors">
              Upload & Manage PDFs
            </h3>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Drop in PDF research papers or slides. Text is extracted with pdfplumber and auto-indexed.
          </p>
        </div>

        <div
          onClick={() => onNavigate('search')}
          className="glass-card p-6 rounded-2xl cursor-pointer transition-all hover:-translate-y-1 group"
        >
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-105 transition-transform">
            <Search className="w-6 h-6" />
          </div>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
              Semantic Search
            </h3>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Search in natural language. FAISS finds the most relevant passages across your entire library.
          </p>
        </div>

        <div
          onClick={() => onNavigate('summarizer')}
          className="glass-card p-6 rounded-2xl cursor-pointer transition-all hover:-translate-y-1 group"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-4 group-hover:scale-105 transition-transform">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
              AI Summarizer
            </h3>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-purple-400 transition-colors" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Extractive summarization with custom length presets, word stats, and compression ratios.
          </p>
        </div>
      </div>

      {/* Recent Documents Table */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">Stored Documents</h3>
          </div>
          <button
            onClick={() => onNavigate('library')}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Manage All ({documents.length}) →
          </button>
        </div>

        {documents.length === 0 ? (
          <div className="text-center py-10 text-slate-500">
            <FolderOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No PDFs uploaded yet.</p>
            <button
              onClick={() => onNavigate('library')}
              className="mt-3 px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-xl text-xs font-semibold border border-indigo-500/30 transition-all"
            >
              Upload your first PDF
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {documents.slice(0, 5).map((doc, i) => (
              <div
                key={i}
                className="py-3.5 flex items-center justify-between hover:bg-slate-800/30 px-3 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <p className="text-sm font-medium text-slate-200 truncate">{doc.name}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500 font-mono mt-0.5">
                      <span>{doc.size_formatted}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {doc.modified_at}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onDownloadDoc(doc.name)}
                    className="p-2 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-white transition-colors"
                    title="Download PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('summarizer', { selectedFile: doc.name });
                    }}
                    className="px-3 py-1.5 bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/30 text-indigo-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Summarize</span>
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
