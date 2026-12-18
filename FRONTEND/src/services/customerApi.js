
import axios from "axios";

const customerApi = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

customerApi.interceptors.request.use((config) => {

    const token = localStorage.getItem("user_token");

    if (token) {
        config.headers.Authorization = `Token ${token}`;
    }

    // Handle image upload using FormData
    if (config.data instanceof FormData) {
        delete config.headers["Content-Type"];
    }

    return config;
});

export default customerApi;
