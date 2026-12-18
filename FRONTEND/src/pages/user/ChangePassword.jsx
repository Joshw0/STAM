import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import customerApi from "../../services/customerApi";
import CustomerNavbar from "../../components/customer/CustomerNavbar";
import CustomerSidebar from "../../components/customer/CustomerSidebar";
import "./ChangePassword.css";

function ChangePassword() {
    const navigate = useNavigate();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    // Password strength requirements
    const requirements = [
        {
            label: "At least 8 characters",
            valid: newPassword.length >= 8,
        },
        {
            label: "One uppercase letter",
            valid: /[A-Z]/.test(newPassword),
        },
        {
            label: "One lowercase letter",
            valid: /[a-z]/.test(newPassword),
        },
        {
            label: "One number or symbol",
            valid:
                /[0-9]/.test(newPassword) ||
                /[^a-zA-Z0-9]/.test(newPassword),
        },
    ];

    const strength = requirements.filter((item) => item.valid).length;

    const handleChangePassword = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (newPassword !== confirmPassword) {
            setError("New password and confirm password do not match.");
            return;
        }

        if (strength !== 4) {
            setError("Please satisfy all password requirements.");
            return;
        }

        setLoading(true);

        try {
            const response = await customerApi.post(
                "/accounts/change-password/",
                {
                    current_password: currentPassword,
                    new_password: newPassword,
                    confirm_password: confirmPassword,
                }
            );

            if (response.data.success) {
                // Update rotated token
                localStorage.setItem("user_token", response.data.token);

                setSuccess(
                    response.data.message ||
                    "Password changed successfully!"
                );

                setCurrentPassword("");
                setNewPassword("");
                setConfirmPassword("");

                setShowCurrent(false);
                setShowNew(false);
                setShowConfirm(false);
            }
        } catch (err) {
            const data = err.response?.data;

            if (err.response?.status === 401) {
                localStorage.removeItem("user_token");
                localStorage.removeItem("customer");
                navigate("/login", { replace: true });
                return;
            }

            if (data?.errors) {
                const messages = Object.values(data.errors)
                    .flat()
                    .join(" ");

                setError(messages);
            } else {
                setError(
                    data?.message ||
                    data?.detail ||
                    "Unable to change password. Please try again."
                );
            }

            console.error("Change password error:", data);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="change-password-page">

            {/* Existing Navbar */}
            <CustomerNavbar />

            <main className="container change-password-main">

                <div className="row g-4 align-items-start">

                    {/* Reusable Customer Sidebar */}
                    <aside className="col-12 col-lg-3">
                        <CustomerSidebar />
                    </aside>

                    {/* Change Password Content */}
                    <section className="col-12 col-lg-9">

                        <div className="change-password-content">

                            {/* Page Heading */}
                            <div className="change-password-page-heading">

                                <Link
                                    to="/user/profile"
                                    className="change-password-back"
                                >
                                    <span className="material-symbols-outlined">
                                        arrow_back
                                    </span>
                                    Back to Profile
                                </Link>

                                <h1>Security Settings</h1>

                                <p>
                                    Manage your password and keep your STAM account secure.
                                </p>

                            </div>

                            {/* Password Card */}
                            <div className="change-password-container">

                                <div className="change-password-heading">

                                    <div className="password-icon">
                                        <i className="bi bi-shield-lock"></i>
                                    </div>

                                    <h2>Change Password</h2>

                                    <p>
                                        Choose a strong password to protect your account.
                                    </p>

                                </div>

                                {/* Success Message */}
                                {success && (
                                    <div className="alert alert-success" role="status">
                                        <i className="bi bi-check-circle me-2"></i>
                                        <span>{success}</span>
                                    </div>
                                )}

                                {/* Error Message */}
                                {error && (
                                    <div className="alert alert-danger" role="alert">
                                        <i className="bi bi-exclamation-circle me-2"></i>
                                        <span>{error}</span>
                                    </div>
                                )}

                                <form onSubmit={handleChangePassword}>

                                    {/* Current Password */}
                                    <div className="password-form-group">

                                        <label htmlFor="current-password">
                                            Current Password
                                        </label>

                                        <div className="password-input-wrapper">

                                            <input
                                                id="current-password"
                                                type={showCurrent ? "text" : "password"}
                                                className="form-control"
                                                placeholder="Enter current password"
                                                autoComplete="current-password"
                                                value={currentPassword}
                                                onChange={(e) =>
                                                    setCurrentPassword(e.target.value)
                                                }
                                                required
                                            />

                                            <button
                                                type="button"
                                                className="password-toggle"
                                                aria-label={
                                                    showCurrent
                                                        ? "Hide current password"
                                                        : "Show current password"
                                                }
                                                onClick={() =>
                                                    setShowCurrent(!showCurrent)
                                                }
                                            >
                                                <i
                                                    className={`bi ${
                                                        showCurrent
                                                            ? "bi-eye-slash"
                                                            : "bi-eye"
                                                    }`}
                                                ></i>
                                            </button>

                                        </div>
                                    </div>

                                    {/* New Password */}
                                    <div className="password-form-group">

                                        <label htmlFor="new-password">
                                            New Password
                                        </label>

                                        <div className="password-input-wrapper">

                                            <input
                                                id="new-password"
                                                type={showNew ? "text" : "password"}
                                                className="form-control"
                                                placeholder="Enter new password"
                                                autoComplete="new-password"
                                                value={newPassword}
                                                onChange={(e) =>
                                                    setNewPassword(e.target.value)
                                                }
                                                required
                                            />

                                            <button
                                                type="button"
                                                className="password-toggle"
                                                aria-label={
                                                    showNew
                                                        ? "Hide new password"
                                                        : "Show new password"
                                                }
                                                onClick={() =>
                                                    setShowNew(!showNew)
                                                }
                                            >
                                                <i
                                                    className={`bi ${
                                                        showNew
                                                            ? "bi-eye-slash"
                                                            : "bi-eye"
                                                    }`}
                                                ></i>
                                            </button>

                                        </div>

                                        {/* Password Strength */}
                                        <div className="password-strength">

                                            <div className="strength-bars">
                                                {[1, 2, 3, 4].map((bar) => (
                                                    <div
                                                        key={bar}
                                                        className={`strength-bar ${
                                                            strength >= bar
                                                                ? "active"
                                                                : ""
                                                        }`}
                                                    ></div>
                                                ))}
                                            </div>

                                            <small>
                                                {newPassword.length === 0
                                                    ? "Password strength"
                                                    : strength <= 1
                                                    ? "Weak"
                                                    : strength <= 3
                                                    ? "Medium"
                                                    : "Strong"}
                                            </small>

                                        </div>

                                        {/* Requirements */}
                                        <div className="password-requirements">

                                            <p>Password must contain:</p>

                                            {requirements.map((item, index) => (
                                                <div
                                                    key={index}
                                                    className={item.valid ? "valid" : ""}
                                                >
                                                    <i
                                                        className={`bi ${
                                                            item.valid
                                                                ? "bi-check-circle-fill"
                                                                : "bi-circle"
                                                        }`}
                                                    ></i>

                                                    <span>{item.label}</span>
                                                </div>
                                            ))}

                                        </div>
                                    </div>

                                    {/* Confirm Password */}
                                    <div className="password-form-group">

                                        <label htmlFor="confirm-password">
                                            Confirm New Password
                                        </label>

                                        <div className="password-input-wrapper">

                                            <input
                                                id="confirm-password"
                                                type={showConfirm ? "text" : "password"}
                                                className="form-control"
                                                placeholder="Confirm new password"
                                                autoComplete="new-password"
                                                value={confirmPassword}
                                                onChange={(e) =>
                                                    setConfirmPassword(e.target.value)
                                                }
                                                required
                                            />

                                            <button
                                                type="button"
                                                className="password-toggle"
                                                aria-label={
                                                    showConfirm
                                                        ? "Hide confirm password"
                                                        : "Show confirm password"
                                                }
                                                onClick={() =>
                                                    setShowConfirm(!showConfirm)
                                                }
                                            >
                                                <i
                                                    className={`bi ${
                                                        showConfirm
                                                            ? "bi-eye-slash"
                                                            : "bi-eye"
                                                    }`}
                                                ></i>
                                            </button>

                                        </div>
                                    </div>

                                    {/* Submit */}
                                    <button
                                        type="submit"
                                        className="btn change-password-btn w-100"
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2"></span>
                                                Updating Password...
                                            </>
                                        ) : (
                                            <>
                                                <i className="bi bi-shield-check me-2"></i>
                                                Update Password
                                            </>
                                        )}
                                    </button>

                                </form>

                                <div className="password-security-note">
                                    <i className="bi bi-info-circle"></i>
                                    Your password will be updated securely.
                                </div>

                            </div>
                        </div>

                    </section>
                </div>
            </main>
        </div>
    );
}

export default ChangePassword;