import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
});

// Interceptor para incluir token e fingerprint
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fatecweek_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const fingerprint = localStorage.getItem('fatecweek_fingerprint');
  if (fingerprint) {
    config.headers['X-Device-Fingerprint'] = fingerprint;
  }

  return config;
});

// Interceptor para tratar erros de autenticação
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('fatecweek_token');
      localStorage.removeItem('fatecweek_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
