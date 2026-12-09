/* ===== API Service - Backend Integration ===== */

const API_URL = 'http://localhost:5000/api';

// API Helper class
class API {
  constructor() {
    this.token = localStorage.getItem('studymate_token') || null;
  }

  // Set auth token
  setToken(token) {
    this.token = token;
    localStorage.setItem('studymate_token', token);
  }

  // Remove auth token
  removeToken() {
    this.token = null;
    localStorage.removeItem('studymate_token');
  }

  // Get headers with auth
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  // Generic request method
  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: this.getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Auth endpoints
  async register(fullname, email, password) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullname, email, password }),
    });
  }

  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async getMe() {
    return this.request('/auth/me');
  }

  // LLM endpoint
  async generateStudyMaterials(text, options) {
    return this.request('/llm/generate', {
      method: 'POST',
      body: JSON.stringify({ text, options }),
    });
  }

  // File upload endpoint
  async uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_URL}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': this.token ? `Bearer ${this.token}` : '',
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'File upload failed');
      }

      return data;
    } catch (error) {
      console.error('File Upload Error:', error);
      throw error;
    }
  }

  // Study Sessions endpoints
  async createStudySession(title, textLength, result) {
    return this.request('/study-sessions', {
      method: 'POST',
      body: JSON.stringify({ title, textLength, result }),
    });
  }

  async getStudySessions() {
    return this.request('/study-sessions');
  }

  async getStudySession(id) {
    return this.request(`/study-sessions/${id}`);
  }

  async deleteStudySession(id) {
    return this.request(`/study-sessions/${id}`, {
      method: 'DELETE',
    });
  }

  // Flashcards endpoints
  async createFlashcard(question, answer) {
    return this.request('/flashcards', {
      method: 'POST',
      body: JSON.stringify({ question, answer }),
    });
  }

  async getFlashcards() {
    return this.request('/flashcards');
  }

  async deleteFlashcard(id) {
    return this.request(`/flashcards/${id}`, {
      method: 'DELETE',
    });
  }

  // Quiz Results endpoints
  async saveQuizResult(score, total, percentage) {
    return this.request('/quiz-results', {
      method: 'POST',
      body: JSON.stringify({ score, total, percentage }),
    });
  }

  async getQuizResults() {
    return this.request('/quiz-results');
  }

  async getQuizStats() {
    return this.request('/quiz-results/stats');
  }
}

// Export API instance
const api = new API();
