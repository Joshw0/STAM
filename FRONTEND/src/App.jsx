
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

import CategoryList from "./pages/admin/categories/CategoryList";
import CategoryForm from "./pages/admin/categories/CategoryForm";

import ManageGames from "./pages/admin/games/ManageGames";
import AddGame from "./pages/admin/games/AddGame";
import EditGame from "./pages/admin/games/EditGame";

// Customer Authentication
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import AdminGuestRoute from "./components/AdminGuestRoute";

import Home from "./pages/Home";
import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ResetPassword from "./pages/auth/ResetPassword";

// Customer Pages
import ChangePassword from "./pages/user/ChangePassword";
import CustomerProfile from "./pages/user/CustomerProfile";
import EditProfile from "./pages/user/EditProfile";

import Store from "./pages/user/Store";
import Categories from "./pages/user/Categories";
import CategoryGames from "./pages/user/CategoryGames";
import GameDetails from "./pages/user/GameDetails";
import Cart from "./pages/user/Cart";
import Wishlist from "./pages/user/Wishlist";

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* COMMON HOME PAGE */}
                <Route path="/" element={<Home />} />

                {/* OLD HOME URL REDIRECT */}
                <Route
                    path="/home"
                    element={<Navigate to="/" replace />}
                />

                {/* CUSTOMER AUTHENTICATION */}
                <Route element={<GuestRoute />}>
                    <Route path="/register" element={<Register />} />
                    <Route path="/login" element={<Login />} />
                </Route>

                {/* EMAIL VERIFICATION */}
                <Route
                    path="/verify-email"
                    element={<VerifyEmail />}
                />

                {/* PASSWORD RESET */}
                <Route
                    path="/reset-password/:uidb64/:token"
                    element={<ResetPassword />}
                />

                {/* PUBLIC STORE ROUTES */}
                <Route path="/store" element={<Store />} />

                {/* BROWSE CATEGORIES */}
                <Route
                    path="/categories"
                    element={<Categories />}
                />

                {/* CATEGORY-WISE GAMES */}
                <Route
                    path="/store/category/:categorySlug"
                    element={<CategoryGames />}
                />

                {/* INDIVIDUAL GAME DETAILS */}
                <Route
                    path="/store/:slug"
                    element={<GameDetails />}
                />

                {/* CUSTOMER PROTECTED ROUTES */}
                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/user/change-password"
                        element={<ChangePassword />}
                    />

                    <Route
                        path="/user/profile"
                        element={<CustomerProfile />}
                    />

                    <Route
                        path="/customer/edit-profile"
                        element={<EditProfile />}
                    />

                    <Route path="/cart" element={<Cart />} />

                    <Route path="/wishlist" element={<Wishlist />} />

                </Route>

                {/* ADMIN LOGIN */}
                <Route element={<AdminGuestRoute />}>
                    <Route
                        path="/admin/login"
                        element={<AdminLogin />}
                    />
                </Route>

                {/* ADMIN PROTECTED ROUTES */}
                <Route element={<AdminProtectedRoute />}>
                    <Route path="/admin" element={<AdminLayout />}>

                        <Route
                            index
                            element={<Navigate to="customers" replace />}
                        />

                        {/* CUSTOMER MANAGEMENT */}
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

                        {/* CATEGORY MANAGEMENT */}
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

                        {/* GAME MANAGEMENT */}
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
