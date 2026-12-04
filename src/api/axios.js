import axios from 'axios';

let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
    onUnauthorized = handler;
}

const apiClient = axios.create({
    baseURL: process.env.VUE_APP_API_URL || 'http://localhost:8080',
    timeout: 15000,
});

apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('user-token');
        const isAuthEndpoint = /\/(login|register)$/.test(config.url || '');

        if (token && !isAuthEndpoint) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const isAuthEndpoint = /\/(login|register)$/.test(error.config?.url || '');
        if (error.response?.status === 401 && !isAuthEndpoint) {
            localStorage.removeItem('user-token');
            onUnauthorized?.();
        }
        return Promise.reject(error);
    }
);

export default apiClient;