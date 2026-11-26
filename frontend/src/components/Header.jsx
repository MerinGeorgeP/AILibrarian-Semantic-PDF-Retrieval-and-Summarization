import React from 'react';
import { RefreshCw, Sparkles, BookOpen } from 'lucide-react';

export function Header({ currentTab, stats, onRefresh, isRefreshing }) {
  const titles = {
    dashboard: {
      title: 'Dashboard Overview',
      subtitle: 'Monitor your document collection, semantic vectors, and system status.',
    },
    library: {
      title: 'PDF Library & Uploads',
      subtitle: 'Manage your documents. Uploaded PDFs are automatically chunked and indexed.',
    },
    search: {
      title: 'Semantic Vector Search',
      subtitle: 'Retrieve relevant passages using natural language queries powered by all-MiniLM-L6-v2.',
    },
    summarizer: {
      title: 'AI Document Summarizer',
      subtitle: 'Generate concise, length-controlled extractive summaries with statistical compression ratios.',
    },
  };

  const info = titles[currentTab] || { title: 'AI Librarian', subtitle: '' };

  return (
    <header className="px-8 py-5 border-b border-slate-800/80 bg-[#0B0F17]/80 backdrop-blur-md flex items-center justify-between sticky top-0 z-30">
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight">{info.title}</h2>
        <p className="text-xs text-slate-400 mt-0.5">{info.subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-medium transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-400' : ''}`} />
          <span>{isRefreshing ? 'Syncing...' : 'Sync Data'}</span>
        </button>
      </div>
    </header>
  );
}
