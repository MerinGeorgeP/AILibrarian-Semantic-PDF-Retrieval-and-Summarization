/**
 * AI Librarian API Client Service
 * Handles authentication headers, token storage, and REST calls.
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const TOKEN_KEY = 'ai_librarian_token';
const USER_KEY = 'ai_librarian_user';

export const storage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token) => localStorage.setItem(TOKEN_KEY, token),
  clearToken: () => localStorage.removeItem(TOKEN_KEY),
  getUser: () => localStorage.getItem(USER_KEY),
  setUser: (username) => localStorage.setItem(USER_KEY, username),
  clearUser: () => localStorage.removeItem(USER_KEY),
  clearAll: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

async function apiRequest(endpoint, options = {}) {
  const token = storage.getToken();
  const username = storage.getUser();
  const headers = { ...options.headers };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (username) {
    headers['X-Username'] = username;
  }

  // Only set Content-Type if not sending FormData
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const url = `${BASE_URL}${endpoint}`;
  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      // Unauthorized: clear token
      storage.clearAll();
      window.dispatchEvent(new Event('auth:logout'));
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Session expired. Please log in again.');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Request failed with status ${response.status}`);
    }

    // Handle binary / blob responses (e.g. file download)
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/pdf')) {
      return response.blob();
    }

    return await response.json();
  } catch (error) {
    console.error(`API Error on [${options.method || 'GET'}] ${endpoint}:`, error);
    throw error;
  }
}

export const api = {
  // --- Auth ---
  auth: {
    signup: async (username, password) => {
      const data = await apiRequest('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (data.token) {
        storage.setToken(data.token);
        storage.setUser(data.username);
      }
      return data;
    },
    login: async (username, password) => {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (data.token) {
        storage.setToken(data.token);
        storage.setUser(data.username);
      }
      return data;
    },
    me: async () => {
      return await apiRequest('/api/auth/me');
    },
    logout: () => {
      storage.clearAll();
      window.dispatchEvent(new Event('auth:logout'));
    },
  },

  // --- Statistics ---
  stats: {
    get: async () => {
      return await apiRequest('/api/stats');
    },
  },

  // --- Documents ---
  documents: {
    list: async () => {
      return await apiRequest('/api/documents');
    },
    upload: async (fileList) => {
      const formData = new FormData();
      for (const file of fileList) {
        formData.append('files', file);
      }
      return await apiRequest('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });
    },
    downloadUrl: (filename) => {
      const token = storage.getToken();
      return `${BASE_URL}/api/documents/${encodeURIComponent(filename)}/download?token=${encodeURIComponent(token || '')}`;
    },
    download: async (filename) => {
      const blob = await apiRequest(`/api/documents/${encodeURIComponent(filename)}/download`);
      // Trigger browser download
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    delete: async (filename) => {
      return await apiRequest(`/api/documents/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      });
    },
    clearAll: async () => {
      return await apiRequest('/api/documents', {
        method: 'DELETE',
      });
    },
  },

  // --- Vector Index ---
  index: {
    rebuild: async () => {
      return await apiRequest('/api/index/rebuild', {
        method: 'POST',
      });
    },
  },

  // --- Search ---
  search: {
    query: async (query, topK = 10) => {
      return await apiRequest('/api/search', {
        method: 'POST',
        body: JSON.stringify({ query, top_k: topK }),
      });
    },
  },

  // --- Summarizer ---
  summarize: {
    generate: async (filename, length = 'medium', method = 'llm', options = {}) => {
      return await apiRequest('/api/summarize', {
        method: 'POST',
        body: JSON.stringify({
          filename,
          length,
          method,
          max_input_tokens: options.max_input_tokens || 1024,
          chunked: options.chunked !== undefined ? options.chunked : true,
        }),
      });
    },
  },
};
