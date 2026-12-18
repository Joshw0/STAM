import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import customerApi from "../../services/customerApi";
import CustomerNavbar from "../../components/customer/CustomerNavbar";
import "./CustomerProfile.css";
import CustomerSidebar from "../../components/customer/CustomerSidebar";

function CustomerProfile() {
    const navigate = useNavigate();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [fullName, setFullName] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch customer profile
    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await customerApi.get("/accounts/profile/");

            if (response.data.success) {
                const userData = response.data.user;

                setProfile(userData);
                setFullName(userData.full_name || "");
            }
        } catch (err) {
            console.error("Profile fetch error:", err.response?.data);

            if (err.response?.status === 401) {
                localStorage.removeItem("user_token");
                localStorage.removeItem("customer");
                navigate("/login", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                "Unable to load your profile."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    // Format account creation date
    const formatDate = (dateValue) => {
        if (!dateValue) return "Not available";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    // Start editing
    const handleEdit = () => {
        setFullName(profile.full_name || "");
        setError("");
        setSuccess("");
        setIsEditing(true);
    };

    // Cancel editing
    const handleCancel = () => {
        setFullName(profile.full_name || "");
        setIsEditing(false);
        setError("");
    };

    // Save profile changes
    const handleSaveProfile = async (e) => {
        e.preventDefault();

        const trimmedName = fullName.trim();

        if (trimmedName.length < 2) {
            setError("Full name must contain at least 2 characters.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await customerApi.patch(
                "/accounts/profile/",
                {
                    full_name: trimmedName,
                }
            );

            if (response.data.success) {
                // Use updated profile returned by backend
                if (response.data.user) {
                    setProfile(response.data.user);
                    setFullName(response.data.user.full_name || trimmedName);
                } else {
                    // Fallback if backend only returns success/message
                    setProfile((previous) => ({
                        ...previous,
                        full_name: trimmedName,
                    }));
                }

                setIsEditing(false);
                setSuccess("Your profile has been updated successfully.");
            }
        } catch (err) {
            console.error("Profile update error:", err.response?.data);

            const data = err.response?.data;

            if (data?.errors) {
                const messages = Object.values(data.errors)
                    .flat()
                    .join(" ");

                setError(messages);
            } else {
                setError(
                    data?.message ||
                    data?.detail ||
                    "Unable to update your profile."
                );
            }
        } finally {
            setSaving(false);
        }
    };

    const getProfileImageUrl = (imagePath) => {
        if (!imagePath) return null;

        if (imagePath.startsWith("http")) {
            return imagePath;
        }

        const apiUrl = new URL(import.meta.env.VITE_API_BASE_URL);

        return `${apiUrl.origin}${imagePath.startsWith("/") ? imagePath : `/${imagePath}`}`;
    };

    const getInitials = (name) => {
        if (!name) return "ST";

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    };

    if (loading) {
        return (
            <div className="stam-profile-page">
                <CustomerNavbar />
                <div className="stam-profile-loading">
                    <div className="spinner-border text-light" role="status"></div>
                    <p>Loading your profile...</p>
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="stam-profile-page">
                <CustomerNavbar />
                <div className="stam-profile-loading stam-profile-error">
                    <h4>Profile could not be loaded</h4>
                    <p>{error || "Please try again."}</p>
                    <button
                        type="button"
                        className="profile-save-button"
                        onClick={fetchProfile}
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    const memberSince = formatDate(profile.created_at);

    return (
        <div className="stam-profile-page">

            {/* Existing Navbar component */}
            <CustomerNavbar />

            <main className="stam-profile-main container">

                <div className="row g-4 align-items-start">

                    {/* ACCOUNT SIDEBAR */}
                    <aside className="col-12 col-lg-3">
                        <CustomerSidebar />
                    </aside>

                    {/* PROFILE CONTENT */}
                    <section className="col-12 col-lg-9">
                        <div className="profile-content">

                            {/* PROFILE HEADER */}
                            <div className="profile-header-card">

                                <div className="profile-header-user">

                                    <div className="profile-avatar">
                                        {profile.profile_image ? (
                                            <img
                                                src={getProfileImageUrl(profile.profile_image)}
                                                alt="Customer Profile"
                                                className="profile-avatar-image"
                                                onLoad={() => console.log("Profile image loaded")}
                                                onError={(e) => {
                                                    console.error(
                                                        "Profile image failed:",
                                                        e.currentTarget.src
                                                    );
                                                }}
                                            />
                                        ) : (
                                            getInitials(profile.full_name)
                                        )}
                                    </div>

                                    <div className="profile-header-details">

                                        <h1>
                                            {profile.full_name || "Customer"}
                                        </h1>

                                        <div className="profile-header-meta">
                                            <span className="profile-username">
                                                @{profile.username}
                                            </span>

                                            <span className="profile-email">
                                                {profile.email}
                                            </span>
                                        </div>

                                        <span className="profile-member-date">
                                            Member since {memberSince}
                                        </span>

                                    </div>
                                </div>

                                <Link
                                    to="/customer/edit-profile"
                                    className="profile-edit-button"
                                >
                                    <span className="material-symbols-outlined">
                                        edit
                                    </span>
                                    Edit Profile
                                </Link>

                            </div>

                            {/* ALERT MESSAGES */}
                            {error && (
                                <div className="alert alert-danger profile-alert" role="alert">
                                    {error}
                                </div>
                            )}

                            {success && (
                                <div className="alert alert-success profile-alert" role="status">
                                    {success}
                                </div>
                            )}

                            {/* ACCOUNT OVERVIEW */}
                            <section className="profile-overview-section">

                                <h2>Account Overview</h2>

                                <div className="row g-3">

                                    <div className="col-12 col-sm-6 col-xl-3">
                                        <div className="profile-stat-card">
                                            <div className="profile-stat-heading">
                                                <span>Purchased Games</span>
                                                <span className="material-symbols-outlined">
                                                    stadia_controller
                                                </span>
                                            </div>
                                            <strong>—</strong>
                                            <small>Coming soon</small>
                                        </div>
                                    </div>

                                    <div className="col-12 col-sm-6 col-xl-3">
                                        <div className="profile-stat-card">
                                            <div className="profile-stat-heading">
                                                <span>Total Orders</span>
                                                <span className="material-symbols-outlined">
                                                    receipt_long
                                                </span>
                                            </div>
                                            <strong>—</strong>
                                            <small>Coming soon</small>
                                        </div>
                                    </div>

                                    <div className="col-12 col-sm-6 col-xl-3">
                                        <div className="profile-stat-card">
                                            <div className="profile-stat-heading">
                                                <span>Wishlist Items</span>
                                                <span className="material-symbols-outlined">
                                                    favorite
                                                </span>
                                            </div>
                                            <strong>—</strong>
                                            <small>Coming soon</small>
                                        </div>
                                    </div>

                                    <div className="col-12 col-sm-6 col-xl-3">
                                        <div className="profile-stat-card">
                                            <div className="profile-stat-heading">
                                                <span>Total Spent</span>
                                                <span className="material-symbols-outlined">
                                                    payments
                                                </span>
                                            </div>
                                            <strong>—</strong>
                                            <small>Coming soon</small>
                                        </div>
                                    </div>

                                </div>
                            </section>

                            {/* PROFILE INFORMATION */}
                            <section className="profile-information-card">

                                <div className="profile-information-heading">
                                    <h2>Profile Information</h2>

                                    {!isEditing && (
                                        <span className="profile-save-status">
                                            {success ? "Changes saved" : ""}
                                        </span>
                                    )}
                                </div>

                                {!isEditing ? (

                                    /* READ VIEW */
                                    <div className="row g-4 profile-read-view">

                                        <div className="col-12 col-sm-6">
                                            <span className="profile-field-label">
                                                Full Name
                                            </span>
                                            <p>{profile.full_name || "Not provided"}</p>
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <span className="profile-field-label">
                                                Username
                                            </span>
                                            <p className="profile-mono">
                                                @{profile.username}
                                            </p>
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <span className="profile-field-label">
                                                Email Address
                                            </span>
                                            <p>{profile.email}</p>
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <span className="profile-field-label">
                                                Account Creation Date
                                            </span>
                                            <p className="profile-mono">
                                                {memberSince}
                                            </p>
                                        </div>

                                    </div>

                                ) : (

                                    /* EDIT VIEW */
                                    <form
                                        className="row g-3 profile-edit-form"
                                        onSubmit={handleSaveProfile}
                                    >

                                        <div className="col-12">
                                            <label
                                                className="profile-field-label"
                                                htmlFor="profile-full-name"
                                            >
                                                Full Name
                                            </label>

                                            <input
                                                id="profile-full-name"
                                                type="text"
                                                className="form-control profile-input"
                                                value={fullName}
                                                onChange={(e) =>
                                                    setFullName(e.target.value)
                                                }
                                                placeholder="Enter your full name"
                                                minLength={2}
                                                maxLength={150}
                                                required
                                            />
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <label
                                                className="profile-field-label"
                                                htmlFor="profile-username"
                                            >
                                                Username
                                            </label>

                                            <input
                                                id="profile-username"
                                                type="text"
                                                className="form-control profile-input"
                                                value={profile.username || ""}
                                                disabled
                                            />
                                            <small className="profile-input-note">
                                                Username cannot be changed here.
                                            </small>
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <label
                                                className="profile-field-label"
                                                htmlFor="profile-email"
                                            >
                                                Email Address
                                            </label>

                                            <input
                                                id="profile-email"
                                                type="email"
                                                className="form-control profile-input"
                                                value={profile.email || ""}
                                                disabled
                                            />
                                            <small className="profile-input-note">
                                                Email cannot be changed here.
                                            </small>
                                        </div>

                                        <div className="col-12 profile-edit-actions">

                                            <button
                                                type="button"
                                                className="profile-cancel-button"
                                                onClick={handleCancel}
                                                disabled={saving}
                                            >
                                                Cancel
                                            </button>

                                            <button
                                                type="submit"
                                                className="profile-save-button"
                                                disabled={saving}
                                            >
                                                {saving ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm me-2"></span>
                                                        Saving...
                                                    </>
                                                ) : (
                                                    "Save Changes"
                                                )}
                                            </button>

                                        </div>

                                    </form>
                                )}

                            </section>

                        </div>
                    </section>

                </div>
            </main>

        </div>
    );
}

export default CustomerProfile;