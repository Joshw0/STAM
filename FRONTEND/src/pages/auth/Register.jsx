
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Gamepad2,
    Eye,
    EyeOff,
    Loader2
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

                localStorage.setItem(
                    "user_token",
                    response.data.token
                );

                localStorage.setItem(
                    "customer",
                    JSON.stringify(response.data.user)
                );

                navigate("/home", { replace: true });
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

    const fieldError = (field) => {
        const error = errors[field];

        if (!error) return null;

        return (
            <small className="register-error">
                {Array.isArray(error) ? error[0] : error}
            </small>
        );
    };

    return (

        <div className="register-page">

            <div className="register-container">

                {/* LEFT PANEL */}

                <section className="register-visual">

                    <Link to="/" className="register-logo">
                        <Gamepad2 size={19} />
                        <span>STAM</span>
                    </Link>

                    <div className="visual-disc"></div>

                    <div className="visual-description">

                        <h2>
                            Your library, built for the long haul.
                        </h2>

                        <p>
                            One account for curated releases,
                            instant checkout, and every digital title
                            you own.
                        </p>

                    </div>

                </section>

                {/* RIGHT FORM */}

                <section className="register-form-section">

                    <div className="register-form-content">

                        <h1>Create your account</h1>

                        <p className="register-subtitle">
                            Set up your STAM profile to start building
                            your digital game library.
                        </p>

                        <form onSubmit={handleSubmit}>

                            {/* FULL NAME + USERNAME */}

                            <div className="register-two-column">

                                <div className="register-field">

                                    <label>Full name</label>

                                    <input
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

                                <div className="register-field">

                                    <label>Username</label>

                                    <input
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

                                <label>Email address</label>

                                <input
                                    type="email"
                                    name="email"
                                    placeholder="player@stam.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />

                                <small>
                                    We will send purchase confirmations here.
                                </small>

                                {fieldError("email")}

                            </div>

                            {/* PASSWORD */}

                            <div className="register-field">

                                <label>Password</label>

                                <div className="register-password">

                                    <input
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
                                    >
                                        {showPassword ?
                                            <EyeOff size={15} /> :
                                            <Eye size={15} />
                                        }
                                    </button>

                                </div>

                                {strength && (
                                    <div className="password-strength">

                                        <div className={`strength-bar ${strength.toLowerCase()}`}>
                                            <span></span>
                                        </div>

                                        <small>{strength}</small>

                                    </div>
                                )}

                                <small>
                                    Minimum 8 characters with letters,
                                    numbers, or symbols.
                                </small>

                                {fieldError("password")}

                            </div>

                            {/* CONFIRM PASSWORD */}

                            <div className="register-field">

                                <label>Confirm password</label>

                                <div className="register-password">

                                    <input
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
                                    >
                                        {showConfirm ?
                                            <EyeOff size={15} /> :
                                            <Eye size={15} />
                                        }
                                    </button>

                                </div>

                                <small>
                                    Must match the password entered above.
                                </small>

                                {fieldError("confirm_password")}

                            </div>

                            {/* TERMS */}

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

                            {generalError && (
                                <div className="register-general-error">
                                    {generalError}
                                </div>
                            )}

                            {/* SUBMIT */}

                            <button
                                type="submit"
                                className="register-submit"
                                disabled={loading}
                            >

                                {loading ? (
                                    <>
                                        <Loader2
                                            size={15}
                                            className="register-spinner"
                                        />
                                        Creating Account...
                                    </>
                                ) : (
                                    "Create Account"
                                )}

                            </button>

                        </form>

                        <p className="register-login">
                            Already have an account?
                            <Link to="/login"> Login</Link>
                        </p>

                    </div>

                </section>

            </div>

        </div>
    );
}

export default Register;
