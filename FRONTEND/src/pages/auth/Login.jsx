import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gamepad2, Eye, EyeOff, Loader2 } from "lucide-react";

import api from "../../services/api";
import customerApi from "../../services/customerApi";

import "./Login.css";

function Login() {
    const navigate = useNavigate();

    // Login states
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Forgot password states
    const [resetLoading, setResetLoading] = useState(false);
    const [resetMessage, setResetMessage] = useState("");
    const [resetError, setResetError] = useState("");

    // LOGIN FUNCTION
    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);

            const response = await customerApi.post(
                "/accounts/login/",
                {
                    email: email.trim(),
                    password
                }
            );

            localStorage.setItem(
                "user_token",
                response.data.token
            );

            localStorage.setItem(
                "customer",
                JSON.stringify(response.data.user)
            );

            // Redirect to HomeDashboard
            navigate("/home", { replace: true });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Invalid email or password."
            );
        } finally {
            setLoading(false);
        }
    };

    // FORGOT PASSWORD FUNCTION
    const handleForgotPassword = async () => {
        setResetMessage("");
        setResetError("");

        if (!email.trim()) {
            setResetError(
                "Please enter your registered email address first."
            );
            return;
        }

        try {
            setResetLoading(true);

            const response = await api.post(
                "/accounts/forgot-password/",
                {
                    email: email.trim()
                }
            );

            setResetMessage(
                response.data.message ||
                "Password reset instructions have been sent to your email."
            );

        } catch (err) {
            setResetError(
                err.response?.data?.message ||
                "Unable to process your request. Please try again."
            );
        } finally {
            setResetLoading(false);
        }
    };

    return (
        <div className="customer-login-page">

            <div className="customer-login-card">

                {/* LOGO */}
                <Link to="/" className="customer-login-logo">
                    <Gamepad2 size={19} />
                    STAM
                </Link>

                <h1>Welcome Back</h1>

                <p>
                    Sign in to continue your gaming journey.
                </p>

                {/* LOGIN FORM */}
                <form onSubmit={handleLogin}>

                    {/* EMAIL */}
                    <label>Email address</label>

                    <input
                        type="email"
                        placeholder="player@stam.com"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setResetMessage("");
                            setResetError("");
                        }}
                        required
                    />

                    {/* PASSWORD */}
                    <label>Password</label>

                    <div className="customer-login-password">

                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ? (
                                <EyeOff size={16} />
                            ) : (
                                <Eye size={16} />
                            )}
                        </button>

                    </div>

                    {/* FORGOT PASSWORD */}
                    <div className="customer-forgot-password">

                        <button
                            type="button"
                            onClick={handleForgotPassword}
                            disabled={resetLoading}
                            className="forgot-password-link"
                        >
                            {resetLoading
                                ? "Sending..."
                                : "Forgot Password?"}
                        </button>

                    </div>

                    {/* RESET SUCCESS MESSAGE */}
                    {resetMessage && (
                        <p className="reset-message">
                            {resetMessage}
                        </p>
                    )}

                    {/* RESET ERROR MESSAGE */}
                    {resetError && (
                        <p className="reset-error">
                            {resetError}
                        </p>
                    )}

                    {/* LOGIN ERROR */}
                    {error && (
                        <div className="customer-login-error">
                            {error}
                        </div>
                    )}

                    {/* LOGIN BUTTON */}
                    <button
                        className="customer-login-submit"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={15} />
                                Signing In...
                            </>
                        ) : (
                            "Login"
                        )}
                    </button>

                </form>

                {/* CREATE ACCOUNT */}
                <div className="customer-login-bottom">
                    Don't have an account?
                    <Link to="/register">
                        {" "}Create Account
                    </Link>
                </div>

                {/* BACK HOME */}
                <Link to="/" className="customer-back-home">
                    Back to Home
                </Link>

            </div>

        </div>
    );
}

export default Login;