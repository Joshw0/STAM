
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    Gamepad2,
    Eye,
    EyeOff,
    LockKeyhole,
    Loader2,
    ShieldCheck
} from "lucide-react";

import api from "../../services/api";
import "./AdminLogin.css";

function AdminLogin() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Please enter your email and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post(
                "/accounts/admin/login/",
                {
                    email: email.trim(),
                    password: password
                }
            );

            if (response.data.success && response.data.token) {

                // Remove previous admin sessions
                sessionStorage.removeItem("admin_token");
                localStorage.removeItem("admin_token");

                const token = response.data.token;

                // Store admin authentication token
                if (rememberMe) {
                    localStorage.setItem("admin_token", token);
                } else {
                    sessionStorage.setItem("admin_token", token);
                }

                navigate("/admin/dashboard", {
                    replace: true
                });

            } else {
                setError(
                    response.data.message || "Admin login failed."
                );
            }

        } catch (err) {

            if (err.response?.status === 401) {
                setError("Invalid admin email or password.");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to connect to server. Please try again."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-login-page">

            {/* Main Container */}

            <div className="container-fluid admin-login-container">

                {/* Header */}

                <header className="admin-header">

                    <div className="admin-header-brand">

                        <div className="admin-logo">
                            <Gamepad2 size={17} />
                        </div>

                        <span className="brand-name">STAM</span>

                        <span className="admin-badge">
                            ADMIN
                        </span>

                    </div>

                    <div className="secure-access">
                        <ShieldCheck size={13} />
                        <span>Secure Admin Access</span>
                    </div>

                </header>

                {/* Login Card */}

                <main className="admin-login-main">

                    <div className="admin-login-card">

                        {/* Card Branding */}

                        <div className="login-brand">
                            <Gamepad2 size={12} />
                            <span>STAM MARKETPLACE CONSOLE</span>
                        </div>

                        {/* Heading */}

                        <h1>Administrator Login</h1>

                        <p className="login-description">
                            Restricted to authorized STAM Marketplace
                            operators. All sign-in attempts and console
                            sessions are logged and encrypted.
                        </p>

                        {/* Login Form */}

                        <form onSubmit={handleLogin}>

                            {/* Email */}

                            <div className="mb-3 form-group">

                                <label htmlFor="admin-email">
                                    Admin Email
                                </label>

                                <input
                                    id="admin-email"
                                    type="email"
                                    className="form-control admin-input"
                                    placeholder="admin@stamgames.com"
                                    value={email}
                                    onChange={(e) =>
                                        setEmail(e.target.value)
                                    }
                                    autoComplete="username"
                                    required
                                />

                            </div>

                            {/* Password */}

                            <div className="mb-3 form-group">

                                <label htmlFor="admin-password">
                                    Password
                                </label>

                                <div className="password-wrapper">

                                    <input
                                        id="admin-password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        className="form-control admin-input"
                                        placeholder="Enter administrator password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        autoComplete="current-password"
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff size={15} />
                                        ) : (
                                            <Eye size={15} />
                                        )}
                                    </button>

                                </div>

                            </div>

                            {/* Login Options */}

                            <div className="login-options">

                                <label className="remember-option">

                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) =>
                                            setRememberMe(e.target.checked)
                                        }
                                    />

                                    <span>Remember me</span>

                                </label>

                                <Link
                                    to="/admin/forgot-password"
                                    className="forgot-link"
                                >
                                    Forgot Password?
                                </Link>

                            </div>

                            {/* Error Message */}

                            {error && (
                                <div
                                    className="login-error"
                                    role="alert"
                                >
                                    {error}
                                </div>
                            )}

                            {/* Submit Button */}

                            <button
                                type="submit"
                                className="btn login-submit"
                                disabled={loading}
                            >

                                {loading ? (
                                    <>
                                        <Loader2
                                            size={15}
                                            className="spin"
                                        />
                                        Signing In...
                                    </>
                                ) : (
                                    <>
                                        <LockKeyhole size={14} />
                                        Sign In
                                    </>
                                )}

                            </button>

                        </form>

                        {/* Card Footer */}

                        <div className="login-footer">

                            <span>
                                TLS 1.3 Encrypted Session
                            </span>

                            <span className="admin-version">
                                v2.4 Admin
                            </span>

                        </div>

                    </div>

                </main>

                {/* Page Footer */}

                <footer className="admin-page-footer">
                    © 2026 STAM Digital Marketplace · Internal Operations
                </footer>

            </div>

        </div>
    );
}

export default AdminLogin;
