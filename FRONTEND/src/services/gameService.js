
import api from "./api";

export const createGame = (formData) => {
    return api.post("/admin/games/create/", formData);
};

export const getGames = (params = {}) => {
    return api.get("/admin/games/", { params });
};

export const getGameDetails = (gameId) => {
    return api.get(`/admin/games/${gameId}/`);
};

export const updateGame = (gameId, formData) => {
    return api.patch(
        `/admin/games/${gameId}/`,
        formData
    );
};

export const updateGameVisibility = (gameId, status) => {
    return api.patch(
        `/admin/games/${gameId}/visibility/`,
        { status }
    );
};

export const deleteGame = (gameId) => {
    return api.delete(`/admin/games/${gameId}/delete/`);
};

export const getGameFormOptions = () => {
    return api.get("/admin/games/form-options/");
};
