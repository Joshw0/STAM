
import axios from "axios";

const storeApi = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 15000,
});

export const getStoreGames = (params = {}) => {
    return storeApi.get("/customer/games/", { params });
};

export const getStoreFilters = () => {
    return storeApi.get("/customer/store-filters/");
};

export const getGameDetails = (slug) => {
    return storeApi.get(`/customer/games/${slug}/`);
};

export const getStoreCategories = () => {
    return storeApi.get("/customer/categories/");
};



export const getSimilarGames = (slug) => {
    return storeApi.get(`/customer/games/${slug}/similar/`);
};

export const getGameReviews = (slug, params = {}) => {
    return storeApi.get(`/customer/games/${slug}/reviews/`, { params });
};

export default storeApi;
