import api from "./api";

const adminCategoryApi = {
    getCategories: (params = {}) =>
        api.get("/admin/categories/", { params }),

    getCategory: (id) =>
        api.get(`/admin/categories/${id}/`),

    createCategory: (formData) =>
        api.post("/admin/categories/create/", formData),

    updateCategory: (id, formData) =>
        api.patch(`/admin/categories/${id}/update/`, formData),

    deleteCategory: (id) =>
        api.delete(`/admin/categories/${id}/delete/`),
};

export default adminCategoryApi;