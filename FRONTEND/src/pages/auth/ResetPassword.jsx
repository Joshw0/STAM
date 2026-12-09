
import React, { useState } from "react";

import { Link, useNavigate, useParams } from "react-router-dom";

import {
    Gamepad2,
    LockKeyhole,
    Eye,
    EyeOff,
    CheckCircle2,
    Loader2
} from "lucide-react";

import api from "../../services/api";

import "./ResetPassword.css";


function ResetPassword() {

    const { uidb64, token } = useParams();

    const navigate = useNavigate();

    const [newPassword, setNewPassword] = useState("");

    const [confirmPassword, setConfirmPassword] = useState("");

    const [showNewPassword, setShowNewPassword] = useState(false);

    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);

    const [success, setSuccess] = useState(false);

    const [error, setError] = useState("");

    const [fieldErrors, setFieldErrors] = useState({});


    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");

        setFieldErrors({});

        if (newPassword !== confirmPassword) {

            setFieldErrors({
                confirm_password: "Passwords do not match."
            });

            return;
        }

        try {

            setLoading(true);

            const response = await api.post(
                `/accounts/reset-password/${uidb64}/${token}/`,
                {
                    new_password: newPassword,
                    confirm_password: confirmPassword
                }
            );

            if (response.data.success) {

                // Password successfully updated

                localStorage.removeItem("user_token");

                localStorage.removeItem("customer");

                sessionStorage.removeItem("stam_verification");

                setSuccess(true);

            }

        } catch (err) {

            const data = err.response?.data;

            if (data?.errors) {

                const errors = data.errors;

                setFieldErrors({
                    new_password:
                        errors.new_password?.[0] ||
                        errors.new_password?.[0]?.[0] ||
                        "",

                    confirm_password:
                        errors.confirm_password?.[0] || ""
                });

            } else {

                setError(
                    data?.message ||
                    "Unable to reset password. Please try again."
                );

            }

        } finally {

            setLoading(false);

        }

    };


    return (

        <main className="reset-page">

            <section className="reset-card">

                <header className="reset-header">

                    <Link to="/" className="reset-logo">

                        <Gamepad2 size={26} />

                        <span>STAM</span>

                    </Link>

                    <div className="reset-icon">
                        <LockKeyhole size={34} />
                    </div>

                    <h1>
                        {success
                            ? "Password Updated"
                            : "Create New Password"}
                    </h1>

                    <p>
                        {success
                            ? "Your STAM account password has been successfully updated."
                            : "Create a strong new password for your STAM account."}
                    </p>

                </header>


                {success ? (

                    <div className="reset-success">

                        <CheckCircle2 size={48} />

                        <p>
                            Your password has been changed successfully.
                            You can now sign in using your new password.
                        </p>

                        <button
                            onClick={() => navigate("/login", {
                                replace: true
                            })}
                            className="reset-submit"
                        >
                            Continue to Login
                        </button>

                    </div>

                ) : (

                    <form
                        onSubmit={handleSubmit}
                        className="reset-form"
                    >

                        <div className="reset-field">

                            <label htmlFor="new-password">
                                New Password
                            </label>

                            <div className="reset-input-wrapper">

                                <input
                                    id="new-password"
                                    type={
                                        showNewPassword
                                            ? "text"
                                            : "password"
                                    }
                                    placeholder="Enter new password"
                                    value={newPassword}
                                    onChange={(e) =>
                                        setNewPassword(e.target.value)
                                    }
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowNewPassword(!showNewPassword)
                                    }
                                    aria-label="Toggle new password visibility"
                                >

                                    {showNewPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }

                                </button>

                            </div>

                            {fieldErrors.new_password && (
                                <small className="reset-error">
                                    {fieldErrors.new_password}
                                </small>
                            )}

                        </div>


                        <div className="reset-field">

                            <label htmlFor="confirm-password">
                                Confirm Password
                            </label>

                            <div className="reset-input-wrapper">

                                <input
                                    id="confirm-password"
                                    type={
                                        showConfirmPassword
                                            ? "text"
                                            : "password"
                                    }
                                    placeholder="Re-enter new password"
                                    value={confirmPassword}
                                    onChange={(e) =>
                                        setConfirmPassword(e.target.value)
                                    }
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                    aria-label="Toggle confirm password visibility"
                                >

                                    {showConfirmPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }

                                </button>

                            </div>

                            {fieldErrors.confirm_password && (
                                <small className="reset-error">
                                    {fieldErrors.confirm_password}
                                </small>
                            )}

                        </div>


                        {error && (
                            <p className="reset-error">
                                {error}
                            </p>
                        )}


                        <p className="reset-hint">
                            Use at least 8 characters and follow
                            the password security requirements.
                        </p>


                        <button
                            type="submit"
                            disabled={loading}
                            className="reset-submit"
                        >

                            {loading ? (
                                <>
                                    <Loader2
                                        size={17}
                                        className="reset-spinner"
                                    />
                                    Updating Password...
                                </>
                            ) : (
                                "Reset Password"
                            )}

                        </button>

                    </form>

                )}


                {!success && (

                    <footer className="reset-footer">

                        <Link to="/login">
                            Back to Login
                        </Link>

                        <span>STAM Digital Marketplace</span>

                    </footer>

                )}

            </section>

        </main>

    );

}

export default ResetPassword;
