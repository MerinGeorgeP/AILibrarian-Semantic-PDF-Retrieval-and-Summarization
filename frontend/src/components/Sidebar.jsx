import React from 'react';
import {
  LayoutDashboard,
  FolderOpen,
  Search,
  Sparkles,
  LogOut,
  Database,
  Layers,
  ChevronRight,
  BookOpen,
} from 'lucide-react';

export function Sidebar({ currentTab, onSelectTab, user, onLogout, stats }) {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Overview',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'library',
      label: 'Document Library',
      icon: FolderOpen,
      badge: stats?.pdf_count !== undefined ? `${stats.pdf_count}` : null,
    },
    {
      id: 'search',
      label: 'Semantic Search',
      icon: Search,
      badge: null,
    },
    {
      id: 'summarizer',
      label: 'AI Summarizer',
      icon: Sparkles,
      badge: 'AI',
    },
  ];

  return (
    <aside className="w-64 bg-[#0D131F]/90 border-r border-slate-800 flex flex-col h-screen select-none shrink-0 backdrop-blur-xl">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight flex items-center gap-1.5">
              AI Librarian
            </h1>
            <p className="text-[11px] text-slate-400 font-mono tracking-wide">v2.0 • FASTAPI + FAISS</p>
          </div>
        </div>
      </div>

      {/* User Card */}
      <div className="p-4 mx-3 my-3 rounded-xl bg-slate-900/60 border border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-indigo-950 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-semibold text-sm shrink-0 uppercase">
            {user ? user[0] : 'U'}
          </div>
          <div className="truncate">
            <p className="text-sm font-semibold text-slate-200 truncate">{user || 'Guest'}</p>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] text-slate-400">Authenticated</span>
            </div>
          </div>
        </div>
        <button
          onClick={onLogout}
          title="Sign Out"
          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <div className="px-3 py-2 flex-1 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm shadow-indigo-500/5'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold ${
                    isActive
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Index Status Footer */}
      <div className="p-4 m-3 rounded-xl bg-slate-900/40 border border-slate-800/60 text-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-400 flex items-center gap-1.5 font-medium">
            <Database className="w-3.5 h-3.5 text-indigo-400" /> FAISS Vector Store
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-medium font-mono ${
              stats?.index_status === 'Ready'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}
          >
            {stats?.index_status || 'Unknown'}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-500 text-[11px] font-mono">
          <span>Chunks: {stats?.chunk_count ?? 0}</span>
          <span>PDFs: {stats?.pdf_count ?? 0}</span>
        </div>
      </div>
    </aside>
  );
}
