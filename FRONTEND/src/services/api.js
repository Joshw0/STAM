
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
});

// Attach admin token automatically
api.interceptors.request.use(
    (config) => {
        const token =
            sessionStorage.getItem("admin_token") ||
            localStorage.getItem("admin_token");

        if (token) {
            config.headers.Authorization = `Token ${token}`;
        }

        // Let Axios/browser set Content-Type automatically.
        // This is important for FormData image uploads.
        if (config.data instanceof FormData) {
            delete config.headers["Content-Type"];
        }

        return config;
    },
    (error) => Promise.reject(error)
);

export default api;
