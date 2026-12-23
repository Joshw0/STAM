import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function GuestRoute() {
    const token = localStorage.getItem("user_token");

    if (token) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default GuestRoute;
