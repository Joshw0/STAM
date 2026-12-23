import api from "./api";

const adminCategoryApi = {

    getCategories: (params = {}) =>
        api.get("/admin/categories/", { params }),

    getCategory: (id) =>
        api.get(`/admin/categories/${id}/`),

    getCategoryGames: (id, params = {}) =>
        api.get(`/admin/categories/${id}/games/`, { params }),

    createCategory: (formData) =>
        api.post("/admin/categories/create/", formData),

    updateCategory: (id, formData) =>
        api.patch(`/admin/categories/${id}/update/`, formData),

    softDeleteCategory: (id) =>
        api.post(`/admin/categories/${id}/soft-delete/`),

    restoreCategory: (id) =>
        api.post(`/admin/categories/${id}/restore/`),

    permanentDeleteCategory: (id, data = {}) =>
        api.delete(`/admin/categories/${id}/delete/`, { data }),
};

export default adminCategoryApi;