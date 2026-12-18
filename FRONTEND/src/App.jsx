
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

import AdminLayout from "./layouts/AdminLayout";
import Customers from "./pages/admin/customers/Customers";
import CustomerDetails from "./pages/admin/customers/CustomerDetails";
import CustomerManagement from "./pages/admin/customers/CustomerManagement";

// Customer
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import HomeDashboard from "./pages/user/HomeDashboard";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ResetPassword from "./pages/auth/ResetPassword";

import ChangePassword from "./pages/user/ChangePassword";
import CustomerProfile from "./pages/user/CustomerProfile";
import EditProfile from "./pages/user/EditProfile";

import GuestRoute from "./components/GuestRoute";
import AdminGuestRoute from "./components/AdminGuestRoute";

import CategoryList from "./pages/admin/categories/CategoryList";
import CategoryForm from "./pages/admin/categories/CategoryForm";

import ManageGames from "./pages/admin/games/ManageGames";
import AddGame from "./pages/admin/games/AddGame";
import EditGame from "./pages/admin/games/EditGame";

function App() {

    return (
        <BrowserRouter>

            <Routes>

                {/* PUBLIC LANDING PAGE */}

                <Route
                    path="/"
                    element={<Home />}
                />



                {/* CUSTOMER AUTHENTICATION */}

                <Route element={<GuestRoute />}>

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                </Route>

                <Route
                    path="/verify-email"
                    element={<VerifyEmail />}
                />

                <Route
                    path="/reset-password/:uidb64/:token"
                    element={<ResetPassword />}
                />





                {/* CUSTOMER PROTECTED ROUTES */}

                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/home"
                        element={<HomeDashboard />}
                    />

                    <Route
                        path="user/change-password"
                        element={<ChangePassword />}
                    />

                    <Route
                        path="user/profile"
                        element={<CustomerProfile />}
                    />

                </Route>


                <Route
                    path="/customer/edit-profile"
                    element={<EditProfile />}
                />



                {/* ADMIN LOGIN */}

                <Route
                    element={<AdminGuestRoute />}
                >
                    <Route
                        path="/admin/login"
                        element={<AdminLogin />}
                    />
                </Route>

                {/* ADMIN PROTECTED ROUTES */}

{/* ADMIN PROTECTED ROUTES */}

<Route element={<AdminProtectedRoute />}>

    <Route
        path="/admin"
        element={<AdminLayout />}
    >

        {/* Default Admin Page */}

        <Route
            index
            element={
                <Navigate
                    to="customers"
                    replace
                />
            }
        />

        {/* Customer Management */}

        <Route
            path="customers"
            element={<Customers />}
        />

        <Route
            path="customers/:id"
            element={<CustomerDetails />}
        />

        <Route
            path="customers/:id/manage"
            element={<CustomerManagement />}
        />

        {/* Category Management */}

        <Route
            path="categories"
            element={<CategoryList />}
        />

        <Route
            path="categories/add"
            element={<CategoryForm />}
        />

        <Route
            path="categories/:id/edit"
            element={<CategoryForm />}
        />

        {/* Game Management */}

<Route
    path="games"
    element={<ManageGames />}
/>

<Route
    path="games/add"
    element={<AddGame />}
/>

<Route
    path="games/:gameId/edit"
    element={<EditGame />}
/>

    </Route>

</Route>


                {/* INVALID ROUTES */}

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>

        </BrowserRouter>
    );

}

export default App;
