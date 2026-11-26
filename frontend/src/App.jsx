import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Toast } from './components/Toast';
import { AuthModal } from './pages/AuthModal';
import { DashboardView } from './pages/DashboardView';
import { LibraryView } from './pages/LibraryView';
import { SearchView } from './pages/SearchView';
import { SummarizerView } from './pages/SummarizerView';
import { api, storage } from './services/api';

export function App() {
  const [user, setUser] = useState(() => storage.getUser());
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'info' });
  const [preselectedDoc, setPreselectedDoc] = useState('');

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
  }, []);

  const handleLogout = useCallback(() => {
    api.auth.logout();
    setUser(null);
    setStats(null);
    setDocuments([]);
    showToast('Signed out successfully.', 'info');
  }, [showToast]);

  const loadData = useCallback(async () => {
    if (!storage.getUser() && !storage.getToken()) return;
    setIsRefreshing(true);
    try {
      const [statsData, docsData] = await Promise.all([
        api.stats.get().catch(() => null),
        api.documents.list().catch(() => ({ documents: [] })),
      ]);
      if (statsData) setStats(statsData);
      if (docsData?.documents) setDocuments(docsData.documents);
    } catch (err) {
      console.error('Failed to sync library data:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Listen for auth logout events
  useEffect(() => {
    const onLogout = () => {
      setUser(null);
      setStats(null);
      setDocuments([]);
    };
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  // Load data when user logs in
  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  const handleLoginSuccess = (username) => {
    setUser(username);
    showToast(`Welcome to AI Librarian, ${username}!`, 'success');
  };

  const handleDownloadDoc = async (filename) => {
    try {
      showToast(`Downloading ${filename}...`, 'info');
      await api.documents.download(filename);
    } catch (err) {
      showToast(err.message || 'Download failed.', 'error');
    }
  };

  const handleNavigateToSummarize = (filename) => {
    setPreselectedDoc(filename);
    setCurrentTab('summarizer');
  };

  const handleNavigate = (tab, extra = {}) => {
    if (extra.selectedFile) {
      setPreselectedDoc(extra.selectedFile);
    }
    setCurrentTab(tab);
  };

  if (!user) {
    return <AuthModal onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex h-screen bg-[#070A0F] text-slate-100 overflow-hidden font-sans">
      {/* Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />

      {/* Main Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        user={user}
        onLogout={handleLogout}
        stats={stats}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          currentTab={currentTab}
          stats={stats}
          onRefresh={loadData}
          isRefreshing={isRefreshing}
        />

        <main className="flex-1 overflow-y-auto p-8 relative">
          {/* Subtle ambient lighting */}
          <div className="absolute top-12 left-1/4 w-96 h-96 bg-indigo-600/5 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute bottom-12 right-1/4 w-96 h-96 bg-cyan-600/5 rounded-full blur-[140px] pointer-events-none" />

          <div className="relative z-10">
            {currentTab === 'dashboard' && (
              <DashboardView
                stats={stats}
                documents={documents}
                onNavigate={handleNavigate}
                onDownloadDoc={handleDownloadDoc}
              />
            )}

            {currentTab === 'library' && (
              <LibraryView
                documents={documents}
                stats={stats}
                onRefresh={loadData}
                onDownloadDoc={handleDownloadDoc}
                onNavigateToSummarize={handleNavigateToSummarize}
                showToast={showToast}
              />
            )}

            {currentTab === 'search' && (
              <SearchView
                stats={stats}
                documents={documents}
                onDownloadDoc={handleDownloadDoc}
                onNavigateToSummarize={handleNavigateToSummarize}
                showToast={showToast}
              />
            )}

            {currentTab === 'summarizer' && (
              <SummarizerView
                documents={documents}
                preselectedDoc={preselectedDoc}
                onDownloadDoc={handleDownloadDoc}
                onNavigateToLibrary={() => setCurrentTab('library')}
                showToast={showToast}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
