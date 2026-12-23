
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function AdminGuestRoute() {
    const token =
        sessionStorage.getItem("admin_token") ||
        localStorage.getItem("admin_token");

    // Already logged-in admin
    if (token) {
        return <Navigate to="/admin/customers" replace />;
    }

    // Guest can access admin login
    return <Outlet />;
}

export default AdminGuestRoute;
