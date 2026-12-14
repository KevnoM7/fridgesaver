import axios from 'axios';

const TOKEN_KEY = 'fridgesaver_token';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => sessionStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);

const api = axios.create({
  baseURL: `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')}/api`,
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const isPublic = ['/login', '/register'].includes(error.config?.url);
  if (!isPublic && error.response?.status === 401) {
    clearToken();
    window.location.replace('/login?expired=1');
  }
  return Promise.reject(error);
});

export default api;
