
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Attach admin token automatically
api.interceptors.request.use((config) => {

    const token =
        sessionStorage.getItem("admin_token") ||
        localStorage.getItem("admin_token");

    if (token) {
        config.headers.Authorization = `Token ${token}`;
    }

    return config;
});

export default api;

