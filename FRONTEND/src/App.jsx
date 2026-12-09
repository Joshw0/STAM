
import React from "react";
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

// Admin
import AdminLogin from "./pages/admin/AdminLogin";
import AdminProtectedRoute from "./components/AdminProtectedRoute";

// User
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import HomeDashboard from "./pages/user/HomeDashboard";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ResetPassword from "./pages/auth/ResetPassword";




function AdminDashboard() {

    const logout = () => {
        sessionStorage.removeItem("admin_token");
        localStorage.removeItem("admin_token");

        window.location.href = "/admin/login";
    };

    return (
        <div
            style={{
                padding: "30px",
                color: "white",
                background: "#151218",
                minHeight: "100vh"
            }}
        >
            <h1>STAM Admin Dashboard</h1>

            <p>Welcome to STAM Marketplace Console.</p>

            <button onClick={logout}>
                Logout
            </button>
        </div>
    );
}


function App() {

    return (
        <BrowserRouter>


<Routes>

    {/* Public Landing Page */}
    <Route
        path="/"
        element={<Home />}
    />

    {/* Customer Authentication */}
    <Route
        path="/register"
        element={<Register />}
    />

    <Route
    path="/verify-email"
    element={<VerifyEmail />}
/>

    <Route
        path="/login"
        element={<Login />}
    />

    {/* Protected Customer Routes */}
    <Route element={<ProtectedRoute />}>

        <Route
            path="/home"
            element={<HomeDashboard />}
        />

    </Route>

    {/* Admin Login */}
    <Route
        path="/admin/login"
        element={<AdminLogin />}
    />

    {/* Protected Admin Routes */}
    <Route element={<AdminProtectedRoute />}>

        <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
        />

    </Route>

    {/* Invalid Routes */}
    <Route
        path="*"
        element={<Navigate to="/" replace />}
    />

    <Route
    path="/reset-password/:uidb64/:token"
    element={<ResetPassword />}
/>

</Routes>


        </BrowserRouter>
    );
}

export default App;
