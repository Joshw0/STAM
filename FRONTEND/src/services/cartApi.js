
import axios from "axios";

const cartApi = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 15000,
});

// Customer authentication
cartApi.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("user_token");

        if (token) {
            config.headers.Authorization = `Token ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);


// =====================================================
// CART APIs
// =====================================================

export const getCart = () => {
    return cartApi.get("/customer/cart/");
};

export const addToCart = (gameId) => {
    return cartApi.post("/customer/cart/add/", {
        game_id: gameId,
    });
};

export const removeFromCart = (itemId) => {
    return cartApi.delete(`/customer/cart/remove/${itemId}/`);
};

export const clearCart = () => {
    return cartApi.delete("/customer/cart/clear/");
};


// =====================================================
// WISHLIST APIs
// =====================================================

export const getWishlist = () => {
    return cartApi.get("/customer/wishlist/");
};

export const addToWishlist = (gameId) => {
    return cartApi.post("/customer/wishlist/add/", {
        game_id: gameId,
    });
};

export const removeFromWishlist = (itemId) => {
    return cartApi.delete(`/customer/wishlist/remove/${itemId}/`);
};

export const moveWishlistToCart = (itemId) => {
    return cartApi.post(
        `/customer/wishlist/move-to-cart/${itemId}/`
    );
};

export default cartApi;
