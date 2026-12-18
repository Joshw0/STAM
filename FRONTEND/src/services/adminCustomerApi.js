
import api from "./api";


const getAdminConfig = () => {

    // Check both storage locations
    const token =
        localStorage.getItem("admin_token") ||
        sessionStorage.getItem("admin_token");

    if (!token) {
        throw new Error(
            "Admin token not found. Please login again."
        );
    }

    return {
        headers: {
            Authorization: `Token ${token}`
        }
    };

};


const adminCustomerApi = {

    getStats: () => {
        return api.get(
            "/admin/customers/stats/",
            getAdminConfig()
        );
    },

    getCustomers: (params = {}) => {
        return api.get(
            "/admin/customers/",
            {
                ...getAdminConfig(),
                params
            }
        );
    },

    getCustomer: (id) => {
        return api.get(
            `/admin/customers/${id}/`,
            getAdminConfig()
        );
    },

    getHistory: (id, params = {}) => {
        return api.get(
            `/admin/customers/${id}/history/`,
            {
                ...getAdminConfig(),
                params
            }
        );
    },

    updateAccount: (id, data) => {
        return api.post(
            `/admin/customers/${id}/action/`,
            data,
            getAdminConfig()
        );
    }

};


export default adminCustomerApi;
