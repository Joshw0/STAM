import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import customerApi from "../../services/customerApi";
import CustomerNavbar from "../../components/customer/CustomerNavbar";
import CustomerSidebar from "../../components/customer/CustomerSidebar";

import "./EditProfile.css";

function EditProfile() {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [profile, setProfile] = useState(null);

    const [fullName, setFullName] = useState("");
    const [username, setUsername] = useState("");

    const [profileImage, setProfileImage] = useState(null);
    const [imagePreview, setImagePreview] = useState("");
    const [removeImage, setRemoveImage] = useState(false);

    const [initialData, setInitialData] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Load profile
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await customerApi.get(
                    "/accounts/profile/"
                );

                if (response.data.success) {
                    const userData = response.data.user;

                    setProfile(userData);

                    setFullName(userData.full_name || "");
                    setUsername(userData.username || "");

                    setImagePreview(
                        getProfileImageUrl(userData.profile_image)
                    );

                    setInitialData({
                        full_name: userData.full_name || "",
                        username: userData.username || "",
                        profile_image: userData.profile_image || "",
                    });
                }

            } catch (err) {
                console.error(
                    "Profile fetch error:",
                    err.response?.data
                );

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

        fetchProfile();
    }, [navigate]);

    const getProfileImageUrl = (imagePath) => {
        if (!imagePath) return "";

        if (imagePath.startsWith("http")) {
            return imagePath;
        }

        const apiUrl = new URL(import.meta.env.VITE_API_BASE_URL);

        return `${apiUrl.origin}${imagePath.startsWith("/") ? imagePath : `/${imagePath}`
            }`;
    };

    // Get initials
    const getInitials = (name) => {
        if (!name) return "ST";

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    };

    // Select image
    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setError("");
        setSuccess("");

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Please select a JPG, PNG, or WEBP image.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be smaller than 5 MB.");
            e.target.value = "";
            return;
        }

        setProfileImage(file);
        setImagePreview(URL.createObjectURL(file));
        setRemoveImage(false);
    };

    // Remove image
    const handleRemoveImage = () => {
        setProfileImage(null);
        setImagePreview("");
        setRemoveImage(true);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    // Check whether form changed
    const hasChanges = () => {
        if (!initialData) return false;

        return (
            fullName.trim() !== initialData.full_name.trim() ||
            username.trim() !== initialData.username.trim() ||
            profileImage !== null ||
            removeImage
        );
    };

    // Cancel
    const handleCancel = () => {
        if (hasChanges()) {
            const confirmed = window.confirm(
                "You have unsaved changes. Do you want to discard them?"
            );

            if (!confirmed) return;
        }

        navigate("/customer/profile");
    };

    // Submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const trimmedName = fullName.trim();
        const trimmedUsername = username.trim();

        if (trimmedName.length < 2) {
            setError("Full name must contain at least 2 characters.");
            return;
        }

        if (trimmedName.length > 150) {
            setError("Full name cannot exceed 150 characters.");
            return;
        }

        if (!trimmedUsername) {
            setError("Username cannot be empty.");
            return;
        }

        if (trimmedUsername.length > 150) {
            setError("Username is too long.");
            return;
        }

        if (!hasChanges()) {
            setSuccess("No changes were made.");
            return;
        }

        try {
            setSaving(true);

            const formData = new FormData();

            formData.append("full_name", trimmedName);
            formData.append("username", trimmedUsername);

            if (profileImage) {
                formData.append("profile_image", profileImage);
            }

            // Empty image string asks backend to clear the image.
            if (removeImage) {
                formData.append("profile_image", "");
            }

            const response = await customerApi.patch(
                "/accounts/profile/",
                formData
            );

            if (response.data.success) {
                const updatedProfile = response.data.user;

                // Update customer data in localStorage
                const existingCustomer = JSON.parse(
                    localStorage.getItem("customer") || "{}"
                );

                const updatedCustomer = {
                    ...existingCustomer,
                    full_name: updatedProfile.full_name,
                    username: updatedProfile.username,
                };

                localStorage.setItem(
                    "customer",
                    JSON.stringify(updatedCustomer)
                );

                // Notify Navbar about profile update
                window.dispatchEvent(
                    new Event("customerProfileUpdated")
                );

                setProfile(updatedProfile);

                setFullName(updatedProfile.full_name || "");
                setUsername(updatedProfile.username || "");

                setImagePreview(
                    getProfileImageUrl(updatedProfile.profile_image)
                );

                setProfileImage(null);
                setRemoveImage(false);

                setInitialData({
                    full_name: updatedProfile.full_name || "",
                    username: updatedProfile.username || "",
                    profile_image: updatedProfile.profile_image || "",
                });

                setSuccess(
                    response.data.message ||
                    "Profile updated successfully."
                );
            }

        } catch (err) {
            console.error(
                "Profile update error:",
                err.response?.data
            );

            const data = err.response?.data;

            if (err.response?.status === 401) {
                localStorage.removeItem("user_token");
                localStorage.removeItem("customer");

                navigate("/login", { replace: true });
                return;
            }

            if (data?.errors) {
                const messages = Object.entries(data.errors)
                    .flatMap(([field, messages]) =>
                        messages.map((message) => {
                            const fieldName = field
                                .replaceAll("_", " ");

                            return `${fieldName}: ${message}`;
                        })
                    );

                setError(messages.join(" "));

            } else {
                setError(
                    data?.message ||
                    data?.detail ||
                    "Unable to save your profile changes."
                );
            }

        } finally {
            setSaving(false);
        }
    };

    // Loading
    if (loading) {
        return (
            <div className="edit-profile-page">
                <CustomerNavbar />

                <div className="edit-profile-loading">
                    <div
                        className="spinner-border text-light"
                        role="status"
                    />

                    <p>Loading profile...</p>
                </div>
            </div>
        );
    }

    // Profile error
    if (!profile) {
        return (
            <div className="edit-profile-page">
                <CustomerNavbar />

                <div className="edit-profile-loading edit-profile-error">
                    <h4>Unable to load profile</h4>

                    <p>{error}</p>

                    <button
                        type="button"
                        className="edit-primary-btn"
                        onClick={() =>
                            navigate("/user/profile")
                        }
                    >
                        Back to Profile
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="edit-profile-page">

            <CustomerNavbar />

            <main className="container edit-profile-main">

                <div className="row g-4 align-items-start">

                    {/* SIDEBAR */}
                    <aside className="col-12 col-lg-3">
                        <CustomerSidebar />
                    </aside>

                    {/* CONTENT */}
                    <section className="col-12 col-lg-9">

                        <div className="edit-profile-content">

                            {/* HEADING */}
                            <div className="edit-profile-heading">

                                <Link
                                    to="/user/profile"
                                    className="edit-back-link"
                                >
                                    <span className="material-symbols-outlined">
                                        arrow_back
                                    </span>

                                    Back to Profile
                                </Link>

                                <h1>Edit Profile</h1>

                                <p>
                                    Manage your personal information
                                    and account details.
                                </p>

                            </div>

                            {/* SUCCESS */}
                            {success && (
                                <div
                                    className="edit-success-banner"
                                    role="status"
                                >
                                    <span className="material-symbols-outlined">
                                        check_circle
                                    </span>

                                    <span>{success}</span>
                                </div>
                            )}

                            {/* ERROR */}
                            {error && (
                                <div
                                    className="alert alert-danger edit-alert"
                                    role="alert"
                                >
                                    {error}
                                </div>
                            )}

                            <form
                                className="edit-profile-form-card"
                                onSubmit={handleSubmit}
                            >

                                {/* PROFILE IMAGE */}
                                <div className="edit-avatar-section">

                                    <div className="edit-avatar">

                                        {imagePreview ? (
                                            <img
                                                src={imagePreview}
                                                alt="Profile"
                                                className="edit-avatar-image"
                                            />
                                        ) : (
                                            <span>
                                                {getInitials(fullName)}
                                            </span>
                                        )}

                                    </div>

                                    <div className="edit-avatar-details">

                                        <h3>Profile Image</h3>

                                        <p>
                                            Upload a JPG, PNG, or WEBP
                                            image. Maximum size 5 MB.
                                        </p>

                                        <div className="edit-image-actions">

                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                ref={fileInputRef}
                                                onChange={handleImageChange}
                                                hidden
                                            />

                                            <button
                                                type="button"
                                                className="edit-upload-btn"
                                                onClick={() =>
                                                    fileInputRef.current?.click()
                                                }
                                                disabled={saving}
                                            >
                                                <span className="material-symbols-outlined">
                                                    upload
                                                </span>

                                                Change Image
                                            </button>

                                            {(imagePreview || profileImage) && (
                                                <button
                                                    type="button"
                                                    className="edit-remove-image-btn"
                                                    onClick={handleRemoveImage}
                                                    disabled={saving}
                                                >
                                                    Remove
                                                </button>
                                            )}

                                        </div>

                                    </div>

                                </div>

                                <div className="edit-form-divider" />

                                {/* FULL NAME */}
                                <div className="edit-form-group">

                                    <label htmlFor="edit-full-name">
                                        Full Name
                                    </label>

                                    <input
                                        id="edit-full-name"
                                        type="text"
                                        className="form-control edit-profile-input"
                                        value={fullName}
                                        onChange={(e) =>
                                            setFullName(e.target.value)
                                        }
                                        placeholder="Enter your full name"
                                        minLength={2}
                                        maxLength={150}
                                        required
                                        disabled={saving}
                                    />

                                    <small>
                                        Enter your name as you want
                                        it displayed on STAM.
                                    </small>

                                </div>

                                {/* USERNAME */}
                                <div className="edit-form-group">

                                    <label htmlFor="edit-username">
                                        Username
                                    </label>

                                    <input
                                        id="edit-username"
                                        type="text"
                                        className="form-control edit-profile-input"
                                        value={username}
                                        onChange={(e) =>
                                            setUsername(e.target.value)
                                        }
                                        placeholder="Enter username"
                                        maxLength={150}
                                        required
                                        disabled={saving}
                                    />

                                    <small>
                                        Your username must be unique.
                                    </small>

                                </div>

                                {/* EMAIL */}
                                <div className="edit-form-group">

                                    <div className="edit-label-row">

                                        <label htmlFor="edit-email">
                                            Email Address
                                        </label>

                                        <span className="edit-verified-label">
                                            <span className="material-symbols-outlined">
                                                verified
                                            </span>

                                            Verified
                                        </span>

                                    </div>

                                    <input
                                        id="edit-email"
                                        type="email"
                                        className="form-control edit-profile-input edit-readonly-input"
                                        value={profile.email || ""}
                                        readOnly
                                    />

                                    <small>
                                        Email changes require OTP
                                        re-verification.
                                    </small>

                                </div>

                                {/* ACTIONS */}
                                <div className="edit-profile-actions">

                                    <button
                                        type="button"
                                        className="edit-cancel-btn"
                                        onClick={handleCancel}
                                        disabled={saving}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="edit-primary-btn"
                                        disabled={saving}
                                    >
                                        {saving ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2" />
                                                Saving...
                                            </>
                                        ) : (
                                            <>
                                                <span className="material-symbols-outlined">
                                                    save
                                                </span>

                                                Save Changes
                                            </>
                                        )}
                                    </button>

                                </div>

                            </form>

                        </div>
                    </section>

                </div>
            </main>
        </div>
    );
}

export default EditProfile;