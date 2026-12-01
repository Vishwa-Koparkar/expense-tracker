import axios from "axios";

const TOKEN_KEY = "ledger_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const api = axios.create({ baseURL: process.env.REACT_APP_API_URL || "" });

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

// A 401 on a request that sent the current token means the session has ended.
// Late replies to requests made with an older token are ignored.
api.interceptors.response.use(undefined, (error) => {
  const token = getToken();
  if (
    error.response?.status === 401 &&
    token &&
    error.config?.headers?.Authorization === `Bearer ${token}`
  ) {
    onUnauthorized(error.response.data?.message);
  }
  return Promise.reject(error);
});

export default api;
