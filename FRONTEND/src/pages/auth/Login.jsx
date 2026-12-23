
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Gamepad2,
    Eye,
    EyeOff,
    Loader2,
    ArrowLeft,
    ShieldCheck
} from "lucide-react";

import api from "../../services/api";
import customerApi from "../../services/customerApi";

import "./Login.css";

function Login() {

    const navigate = useNavigate();

    // LOGIN STATES
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // FORGOT PASSWORD STATES
    const [resetLoading, setResetLoading] = useState(false);
    const [resetMessage, setResetMessage] = useState("");
    const [resetError, setResetError] = useState("");

    // LOGIN FUNCTION
    const handleLogin = async (e) => {

        e.preventDefault();

        setError("");
        setResetMessage("");
        setResetError("");

        try {

            setLoading(true);

            const response = await customerApi.post(
                "/accounts/login/",
                {
                    email: email.trim(),
                    password
                }
            );

            sessionStorage.removeItem("account_suspended");
            sessionStorage.removeItem("account_suspended_info");

            localStorage.setItem(
                "user_token",
                response.data.token
            );

            localStorage.setItem(
                "customer",
                JSON.stringify(response.data.user)
            );

            window.dispatchEvent(new Event("customerAuthChanged"));
            navigate("/", { replace: true });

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

            {/* BACKGROUND DECORATION */}

            <div className="login-glow login-glow-one"></div>
            <div className="login-glow login-glow-two"></div>


            {/* LOGIN CARD */}

            <div className="customer-login-card">

                {/* LOGO */}

                <Link to="/" className="customer-login-logo">

                    <Gamepad2 size={27} strokeWidth={2} />

                    <span>STAM</span>

                </Link>


                {/* HEADING */}

                <div className="login-heading">

                    <div className="login-tag">
                        <span className="login-status-dot"></span>
                        WELCOME BACK
                    </div>

                    <h1>
                        Welcome <span>Back.</span>
                    </h1>

                    <p>
                        Sign in to continue your gaming journey.
                    </p>

                </div>


                {/* LOGIN FORM */}

                <form onSubmit={handleLogin}>

                    {/* EMAIL */}

                    <div className="login-form-group">

                        <label htmlFor="login-email">
                            Email address
                        </label>

                        <input
                            id="login-email"
                            type="email"
                            placeholder="player@stam.com"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                setResetMessage("");
                                setResetError("");
                                setError("");
                            }}
                            autoComplete="email"
                            required
                        />

                    </div>


                    {/* PASSWORD */}

                    <div className="login-form-group">

                        <label htmlFor="login-password">
                            Password
                        </label>

                        <div className="customer-login-password">

                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setError("");
                                }}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >

                                {showPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}

                            </button>

                        </div>

                    </div>


                    {/* FORGOT PASSWORD */}

                    <div className="customer-forgot-password">

                        <button
                            type="button"
                            onClick={handleForgotPassword}
                            disabled={resetLoading}
                            className="forgot-password-link"
                        >

                            {resetLoading ? (
                                <>
                                    <Loader2 size={14} className="login-spinner" />
                                    Sending...
                                </>
                            ) : (
                                "Forgot Password?"
                            )}

                        </button>

                    </div>


                    {/* RESET SUCCESS */}

                    {resetMessage && (

                        <div
                            className="reset-message"
                            role="status"
                        >
                            {resetMessage}
                        </div>

                    )}


                    {/* RESET ERROR */}

                    {resetError && (

                        <div
                            className="reset-error"
                            role="alert"
                        >
                            {resetError}
                        </div>

                    )}


                    {/* LOGIN ERROR */}

                    {error && (

                        <div
                            className="customer-login-error"
                            role="alert"
                        >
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
                                <Loader2
                                    size={18}
                                    className="login-spinner"
                                />

                                Signing In...
                            </>

                        ) : (

                            <>
                                Login
                                <ArrowLeft
                                    size={17}
                                    className="login-button-arrow"
                                />
                            </>

                        )}

                    </button>

                </form>


                {/* SECURITY NOTE */}

                <div className="login-security-note">

                    <ShieldCheck size={16} />

                    <span>
                        Your account and gaming collection are protected.
                    </span>

                </div>


                {/* CREATE ACCOUNT */}

                <div className="customer-login-bottom">

                    Don't have an account?

                    <Link to="/register">
                        Create Account
                    </Link>

                </div>


                {/* BACK HOME */}

                <Link to="/" className="customer-back-home">

                    <ArrowLeft size={15} />

                    Back to Home

                </Link>

            </div>

        </div>

    );
}

export default Login;
