import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import adminCategoryApi from "../../../services/adminCategoryApi";
import "./CategoryManagement.css";

const initialForm = {
    name: "",
    slug: "",
    description: "",
    status: "active",
};

function CategoryForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const fileInputRef = useRef(null);
    const previewUrlRef = useRef(null);

    const [form, setForm] = useState(initialForm);
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState("");
    const [existingImage, setExistingImage] = useState("");
    const [gamesCount, setGamesCount] = useState(0);

    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch category details in edit mode
    useEffect(() => {
        if (!isEdit) return;

        const fetchCategory = async () => {
            try {
                setLoading(true);

                const response = await adminCategoryApi.getCategory(id);
                const category = response.data.category;

                setForm({
                    name: category.name || "",
                    slug: category.slug || "",
                    description: category.description || "",
                    status: category.status || "active",
                });

                setExistingImage(category.image_url || "");
                setGamesCount(category.games_count || 0);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load category details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchCategory();
    }, [id, isEdit]);

    // Cleanup preview URL
    useEffect(() => {
        return () => {
            if (previewUrlRef.current) {
                URL.revokeObjectURL(previewUrlRef.current);
            }
        };
    }, []);

    // Generate slug
    const createSlug = (value) => {
        return value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    };

    // Category name change
    const handleNameChange = (e) => {
        const name = e.target.value;

        setForm((prev) => ({
            ...prev,
            name,
            ...(!slugManuallyEdited
                ? { slug: createSlug(name) }
                : {}),
        }));
    };

    // Slug change
    const handleSlugChange = (e) => {
        setSlugManuallyEdited(true);

        setForm((prev) => ({
            ...prev,
            slug: createSlug(e.target.value),
        }));
    };

    // Other form fields
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Image upload - stores actual File object
    const handleImageChange = (e) => {
        const selectedFile = e.target.files?.[0];

        if (!selectedFile) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(selectedFile.type)) {
            setError("Please select a JPG, PNG or WebP image.");
            e.target.value = "";
            return;
        }

        if (selectedFile.size > 2 * 1024 * 1024) {
            setError("Image size cannot exceed 2 MB.");
            e.target.value = "";
            return;
        }

        // Revoke previous preview URL
        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
        }

        const preview = URL.createObjectURL(selectedFile);

        previewUrlRef.current = preview;

        setImage(selectedFile);
        setImagePreview(preview);
        setError("");
    };

    // API error handler
    const getErrorMessage = (err) => {
        const data = err.response?.data;

        if (data?.message) return data.message;

        if (data?.errors) {
            return Object.entries(data.errors)
                .map(([field, messages]) => {
                    const message = Array.isArray(messages)
                        ? messages.join(" ")
                        : messages;

                    return `${field}: ${message}`;
                })
                .join(" ");
        }

        if (data && typeof data === "object") {
            return Object.entries(data)
                .map(([field, messages]) => {
                    const message = Array.isArray(messages)
                        ? messages.join(" ")
                        : String(messages);

                    return `${field}: ${message}`;
                })
                .join(" ");
        }

        return "Something went wrong. Please try again.";
    };

    // Submit category
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (form.name.trim().length < 2) {
            setError("Category name must contain at least 2 characters.");
            return;
        }

        if (!form.slug.trim()) {
            setError("Category slug is required.");
            return;
        }

        if (!isEdit && !(image instanceof File)) {
            setError("Please select a category image.");
            return;
        }

        const formData = new FormData();

        formData.append("name", form.name.trim());
        formData.append("slug", form.slug.trim());
        formData.append("description", form.description.trim());
        formData.append("status", form.status);

        // Append only actual File object
        if (image instanceof File) {
            formData.append("image", image, image.name);
        }

        try {
            setSaving(true);

            if (isEdit) {
                await adminCategoryApi.updateCategory(id, formData);
                setSuccess("Category updated successfully.");
            } else {
                await adminCategoryApi.createCategory(formData);
                setSuccess("Category created successfully.");
            }

            setTimeout(() => {
                navigate("/admin/categories");
            }, 700);

        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    // Delete category
    const handleDelete = async () => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${form.name}"?`
        );

        if (!confirmed) return;

        try {
            setDeleting(true);
            setError("");

            await adminCategoryApi.deleteCategory(id);

            navigate("/admin/categories", {
                state: {
                    message: "Category deleted successfully.",
                },
            });
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="category-loading">
                <div className="spinner-border text-light" />
                <p>Loading category...</p>
            </div>
        );
    }

    return (
        <div className="category-page category-page-form">

            {/* Header */}
            <div className="category-page-header">

                <div className="category-breadcrumb">
                    <Link to="/admin">Dashboard</Link>
                    <span>/</span>
                    <Link to="/admin/categories">Categories</Link>
                    <span>/</span>
                    <span>
                        {isEdit ? "Edit Category" : "Add Category"}
                    </span>
                </div>

                <div className="category-heading-row">
                    <div>
                        <h1>
                            {isEdit ? "Edit Category" : "Add New Category"}
                        </h1>

                        <p>
                            {isEdit
                                ? "Manage category information and storefront visibility."
                                : "Create a category to organize games in your storefront."}
                        </p>
                    </div>

                    {isEdit && (
                        <div className="category-games-count">
                            <span className="category-games-number">
                                {gamesCount}
                            </span>
                            <span>Associated Games</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Alerts */}
            {error && (
                <div
                    className="category-alert category-alert-error"
                    role="alert"
                >
                    {error}
                </div>
            )}

            {success && (
                <div
                    className="category-alert category-alert-success"
                    role="status"
                >
                    {success}
                </div>
            )}

            {/* Form */}
            <form
                className="category-form-card"
                onSubmit={handleSubmit}
                encType="multipart/form-data"
            >

                {/* Name and Slug */}
                <div className="row g-4">

                    <div className="col-md-6">
                        <label
                            className="category-label"
                            htmlFor="category-name"
                        >
                            Category Name <span>*</span>
                        </label>

                        <input
                            id="category-name"
                            type="text"
                            name="name"
                            className="form-control category-input"
                            placeholder="e.g. Tactical Strategy"
                            value={form.name}
                            onChange={handleNameChange}
                            maxLength={40}
                            required
                        />

                        <small className="category-help">
                            Required · 2 to 40 characters
                        </small>
                    </div>

                    <div className="col-md-6">
                        <label
                            className="category-label"
                            htmlFor="category-slug"
                        >
                            Category Slug <span>*</span>
                        </label>

                        <input
                            id="category-slug"
                            type="text"
                            name="slug"
                            className="form-control category-input"
                            placeholder="tactical-strategy"
                            value={form.slug}
                            onChange={handleSlugChange}
                            maxLength={60}
                            required
                        />

                        <small className="category-help">
                            URL: /store/category/
                            {form.slug || "category-slug"}
                        </small>
                    </div>

                </div>

                {/* Description */}
                <div>
                    <label
                        className="category-label"
                        htmlFor="category-description"
                    >
                        Category Description
                    </label>

                    <textarea
                        id="category-description"
                        name="description"
                        className="form-control category-input category-textarea"
                        rows="4"
                        placeholder="Summarize the types of titles grouped under this category..."
                        value={form.description}
                        onChange={handleChange}
                    />
                </div>

                {/* Image Upload */}
                <div className="row g-4 align-items-start">

                    <div className="col-md-7">

                        <span className="category-label" id="category-image-label">
                            {isEdit
                                ? "Replace Category Image"
                                : "Category Image"}
                            {!isEdit && <span>*</span>}
                        </span>

                        <div
                            className="category-upload-box"
                            onClick={() => fileInputRef.current?.click()}
                            role="button"
                            tabIndex={0}
                            aria-labelledby="category-image-label"
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                        >
                            <div className="category-upload-icon">
                                ↑
                            </div>

                            <strong>
                                {image
                                    ? image.name
                                    : "Choose an image"}
                            </strong>

                            <span>
                                JPG, PNG or WebP · Maximum 2 MB
                            </span>

                            <span>
                                Recommended size: 1280 × 720
                            </span>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            name="image"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            className="d-none"
                            onChange={handleImageChange}
                        />

                    </div>

                    {/* Image Preview */}
                    <div className="col-md-5">

                        <span className="category-label">
                            {imagePreview
                                ? "Selected Image"
                                : "Image Preview"}
                        </span>

                        {(imagePreview || existingImage) ? (
                            <img
                                src={imagePreview || existingImage}
                                alt="Category preview"
                                className="category-image-preview"
                            />
                        ) : (
                            <div className="category-image-empty">
                                No image selected
                            </div>
                        )}

                    </div>

                </div>

                {/* Status */}
                <div className="row g-4">

                    <div className="col-md-6">
                        <label
                            className="category-label"
                            htmlFor="category-status"
                        >
                            Status
                        </label>

                        <select
                            id="category-status"
                            name="status"
                            className="form-select category-input"
                            value={form.status}
                            onChange={handleChange}
                        >
                            <option value="active">
                                Active (Visible in Store)
                            </option>

                            <option value="inactive">
                                Inactive (Hidden)
                            </option>
                        </select>
                    </div>

                    {isEdit && (
                        <div className="col-md-6">
                            <span className="category-label">
                                Catalog Assignment
                            </span>

                            <div className="category-assignment">
                                <span>
                                    {gamesCount} games in this category
                                </span>

                                <Link to="/admin/games">
                                    View Games
                                </Link>
                            </div>
                        </div>
                    )}

                </div>

                {/* Actions */}
                <div className="category-form-actions">

                    {isEdit ? (
                        <button
                            type="button"
                            className="btn category-delete-btn"
                            onClick={handleDelete}
                            disabled={deleting || saving}
                        >
                            {deleting
                                ? "Deleting..."
                                : "Delete Category"}
                        </button>
                    ) : (
                        <span />
                    )}

                    <div className="d-flex gap-2 flex-wrap category-form-buttons">

                        <Link
                            to="/admin/categories"
                            className="btn category-cancel-btn"
                        >
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="btn category-primary-btn"
                            disabled={saving || deleting}
                        >
                            {saving
                                ? "Saving..."
                                : isEdit
                                    ? "Save Changes"
                                    : "Create Category"}
                        </button>

                    </div>
                </div>

            </form>
        </div>
    );
}

export default CategoryForm;