
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Gamepad2,
    Eye,
    EyeOff,
    Loader2,
    ShieldCheck,
    ArrowRight,
    Sparkles
} from "lucide-react";

import customerApi from "../../services/customerApi";
import "./Register.css";

function Register() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        full_name: "",
        username: "",
        email: "",
        password: "",
        confirm_password: "",
        terms_accepted: false
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [generalError, setGeneralError] = useState("");

    // HANDLE INPUT CHANGES
    const handleChange = (e) => {

        const { name, value, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: ""
        }));

        setGeneralError("");
    };


    // PASSWORD STRENGTH
    const getPasswordStrength = () => {

        const password = formData.password;

        if (!password) return "";

        let score = 0;

        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        if (score <= 2) return "Weak";
        if (score <= 4) return "Medium";

        return "Strong";
    };


    // FIELD ERROR HANDLER
    const fieldError = (field) => {

        const error = errors[field];

        if (!error) return null;

        return (
            <small className="register-error" role="alert">
                {Array.isArray(error) ? error[0] : error}
            </small>
        );
    };


    // REGISTRATION FUNCTION
    const handleSubmit = async (e) => {

        e.preventDefault();

        setErrors({});
        setGeneralError("");

        if (formData.password !== formData.confirm_password) {

            setErrors({
                confirm_password: "Passwords do not match."
            });

            return;
        }

        if (!formData.terms_accepted) {

            setErrors({
                terms_accepted: "Please accept the terms."
            });

            return;
        }

        try {

            setLoading(true);

            const response = await customerApi.post(
                "/accounts/register/",
                formData
            );

            if (response.data.success) {

                sessionStorage.setItem(
                    "stam_verification",
                    JSON.stringify({
                        challenge_id: response.data.challenge_id,
                        email: response.data.email
                    })
                );

                navigate("/verify-email");

            } else {

                setGeneralError(
                    response.data.message ||
                    "Registration could not be completed."
                );

            }

        } catch (error) {

            const data = error.response?.data;

            if (data?.errors) {

                setErrors(data.errors);

            } else {

                setGeneralError(
                    data?.message ||
                    "Registration failed. Please try again."
                );

            }

        } finally {

            setLoading(false);

        }
    };


    const strength = getPasswordStrength();


    return (

        <div className="register-page">

            {/* BACKGROUND GLOW */}

            <div className="register-glow register-glow-one"></div>
            <div className="register-glow register-glow-two"></div>


            <div className="register-container">

                {/* =================================
                    LEFT VISUAL PANEL
                ================================= */}

                <section className="register-visual">

                    {/* LOGO */}

                    <Link to="/" className="register-logo">

                        <Gamepad2 size={27} />

                        <span>STAM</span>

                    </Link>


                    {/* VISUAL CONTENT */}

                    <div className="register-visual-content">

                        <div className="register-visual-tag">

                            <Sparkles size={15} />

                            YOUR GAMING WORLD STARTS HERE

                        </div>


                        {/* GAME DISC */}

                        <div className="visual-disc">

                            <div className="disc-inner"></div>

                        </div>


                        {/* VISUAL DESCRIPTION */}

                        <div className="visual-description">

                            <h2>
                                Your library,
                                <br />
                                built for the long haul.
                            </h2>

                            <p>
                                One account for curated releases,
                                secure checkout, and every digital
                                title you own.
                            </p>

                        </div>

                    </div>


                    {/* BOTTOM NOTE */}

                    <div className="register-visual-footer">

                        <ShieldCheck size={16} />

                        <span>
                            A better home for your gaming collection.
                        </span>

                    </div>

                </section>


                {/* =================================
                    RIGHT FORM SECTION
                ================================= */}

                <section className="register-form-section">

                    <div className="register-form-content">


                        {/* FORM HEADING */}

                        <div className="register-heading">

                            <div className="register-heading-tag">
                                CREATE ACCOUNT
                            </div>

                            <h1>
                                Join <span>STAM.</span>
                            </h1>

                            <p className="register-subtitle">
                                Create your account and start building
                                your digital game library.
                            </p>

                        </div>


                        {/* REGISTRATION FORM */}

                        <form onSubmit={handleSubmit}>

                            {/* FULL NAME + USERNAME */}

                            <div className="register-two-column">


                                {/* FULL NAME */}

                                <div className="register-field">

                                    <label htmlFor="full_name">
                                        Full name
                                    </label>

                                    <input
                                        id="full_name"
                                        type="text"
                                        name="full_name"
                                        placeholder="Alex Mercer"
                                        value={formData.full_name}
                                        onChange={handleChange}
                                        autoComplete="name"
                                        required
                                    />

                                    <small>
                                        Used for billing receipts.
                                    </small>

                                    {fieldError("full_name")}

                                </div>


                                {/* USERNAME */}

                                <div className="register-field">

                                    <label htmlFor="username">
                                        Username
                                    </label>

                                    <input
                                        id="username"
                                        type="text"
                                        name="username"
                                        placeholder="mercer_99"
                                        value={formData.username}
                                        onChange={handleChange}
                                        autoComplete="username"
                                        required
                                    />

                                    <small>
                                        3–20 characters, public handle.
                                    </small>

                                    {fieldError("username")}

                                </div>

                            </div>


                            {/* EMAIL */}

                            <div className="register-field">

                                <label htmlFor="email">
                                    Email address
                                </label>

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    placeholder="player@stam.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />

                                <small>
                                    Purchase confirmations and verification
                                    emails will be sent here.
                                </small>

                                {fieldError("email")}

                            </div>


                            {/* PASSWORD */}

                            <div className="register-field">

                                <label htmlFor="password">
                                    Password
                                </label>

                                <div className="register-password">

                                    <input
                                        id="password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        name="password"
                                        placeholder="Create a strong password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        required
                                    />

                                    <button
                                        type="button"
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
                                            <EyeOff size={18} />
                                        ) : (
                                            <Eye size={18} />
                                        )}

                                    </button>

                                </div>


                                {/* PASSWORD STRENGTH */}

                                {strength && (

                                    <div className="password-strength">

                                        <div
                                            className={`strength-bar ${strength.toLowerCase()}`}
                                        >
                                            <span></span>
                                        </div>

                                        <small className={`strength-text ${strength.toLowerCase()}`}>
                                            {strength}
                                        </small>

                                    </div>

                                )}

                                <small>
                                    Use at least 8 characters with
                                    letters, numbers or symbols.
                                </small>

                                {fieldError("password")}

                            </div>


                            {/* CONFIRM PASSWORD */}

                            <div className="register-field">

                                <label htmlFor="confirm_password">
                                    Confirm password
                                </label>

                                <div className="register-password">

                                    <input
                                        id="confirm_password"
                                        type={
                                            showConfirm
                                                ? "text"
                                                : "password"
                                        }
                                        name="confirm_password"
                                        placeholder="Re-enter your password"
                                        value={formData.confirm_password}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        required
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowConfirm(!showConfirm)
                                        }
                                        aria-label={
                                            showConfirm
                                                ? "Hide confirm password"
                                                : "Show confirm password"
                                        }
                                    >

                                        {showConfirm ? (
                                            <EyeOff size={18} />
                                        ) : (
                                            <Eye size={18} />
                                        )}

                                    </button>

                                </div>

                                <small>
                                    Must match your password.
                                </small>

                                {fieldError("confirm_password")}

                            </div>


                            {/* TERMS */}

                            <div className="register-terms-wrapper">

                                <label className="register-terms">

                                    <input
                                        type="checkbox"
                                        name="terms_accepted"
                                        checked={formData.terms_accepted}
                                        onChange={handleChange}
                                    />

                                    <span>
                                        I agree to the{" "}
                                        <Link to="/terms">
                                            Terms of Service
                                        </Link>
                                        {" "}and{" "}
                                        <Link to="/privacy">
                                            Privacy Policy
                                        </Link>.
                                    </span>

                                </label>

                                {fieldError("terms_accepted")}

                            </div>


                            {/* GENERAL ERROR */}

                            {generalError && (

                                <div
                                    className="register-general-error"
                                    role="alert"
                                >
                                    {generalError}
                                </div>

                            )}


                            {/* SUBMIT BUTTON */}

                            <button
                                type="submit"
                                className="register-submit"
                                disabled={loading}
                            >

                                {loading ? (

                                    <>
                                        <Loader2
                                            size={18}
                                            className="register-spinner"
                                        />

                                        Creating Account...
                                    </>

                                ) : (

                                    <>
                                        Create Account

                                        <ArrowRight size={18} />
                                    </>

                                )}

                            </button>

                        </form>


                        {/* SECURITY NOTE */}

                        <div className="register-security-note">

                            <ShieldCheck size={15} />

                            <span>
                                Your account information is protected.
                            </span>

                        </div>


                        {/* LOGIN LINK */}

                        <p className="register-login">

                            Already have an account?

                            <Link to="/login">
                                Login
                            </Link>

                        </p>


                        {/* BACK HOME */}

                        <Link to="/" className="register-back-home">

                            Back to Home

                        </Link>

                    </div>

                </section>

            </div>

        </div>

    );
}

export default Register;
