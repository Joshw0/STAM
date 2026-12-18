import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getGameDetails,
    getGameFormOptions,
    updateGame
} from "../../../services/gameService";

import "./AddGame.css";

const initialForm = {
    title: "",
    short_description: "",
    full_description: "",
    developer: "",
    publisher: "",
    release_date: "",
    category: "",
    genre_ids: [],
    platform_ids: [],
    regular_price: "",
    discount_percentage: "0",
    minimum_requirements: "",
    recommended_requirements: "",
    status: "draft",
    installer_version: ""
};

function EditGame() {
    const { gameId } = useParams();
    const navigate = useNavigate();

    const [form, setForm] = useState(initialForm);

    const [categories, setCategories] = useState([]);
    const [genres, setGenres] = useState([]);
    const [platforms, setPlatforms] = useState([]);

    const [existingCover, setExistingCover] = useState("");
    const [existingBanner, setExistingBanner] = useState("");
    const [existingGallery, setExistingGallery] = useState([]);
    const [installerInfo, setInstallerInfo] = useState(null);

    const [coverFile, setCoverFile] = useState(null);
    const [bannerFile, setBannerFile] = useState(null);
    const [galleryFiles, setGalleryFiles] = useState([]);
    const [installerFile, setInstallerFile] = useState(null);

    const [coverPreview, setCoverPreview] = useState("");
    const [bannerPreview, setBannerPreview] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const coverInputRef = useRef(null);
    const bannerInputRef = useRef(null);
    const galleryInputRef = useRef(null);
    const installerInputRef = useRef(null);

    // Preview URL cleanup
    useEffect(() => {
        return () => {
            if (coverPreview) URL.revokeObjectURL(coverPreview);
            if (bannerPreview) URL.revokeObjectURL(bannerPreview);
        };
    }, [coverPreview, bannerPreview]);

    useEffect(() => {
        loadPageData();
    }, [gameId]);

    const loadPageData = async () => {
        try {
            setLoading(true);
            setError("");

            const [gameResponse, optionsResponse] = await Promise.all([
                getGameDetails(gameId),
                getGameFormOptions()
            ]);

            const gameData =
                gameResponse.data.game || gameResponse.data.data?.game;

            if (!gameData) {
                throw new Error("Game details could not be loaded.");
            }

            const options = optionsResponse.data.data || optionsResponse.data;

            setCategories(options.categories || []);
            setGenres(options.genres || []);
            setPlatforms(options.platforms || []);

            const categoryId =
                typeof gameData.category === "object"
                    ? gameData.category?.id
                    : gameData.category;

            const selectedGenres = (
                gameData.genre_ids || gameData.genres || []
            ).map((item) =>
                typeof item === "object" ? item.id : item
            );

            const selectedPlatforms = (
                gameData.platform_ids || gameData.platforms || []
            ).map((item) =>
                typeof item === "object" ? item.id : item
            );

            setForm({
                title: gameData.title || "",
                short_description: gameData.short_description || "",
                full_description: gameData.full_description || "",
                developer: gameData.developer || "",
                publisher: gameData.publisher || "",
                release_date: gameData.release_date || "",
                category: categoryId ? String(categoryId) : "",
                genre_ids: selectedGenres,
                platform_ids: selectedPlatforms,
                regular_price: gameData.regular_price ?? "",
                discount_percentage: gameData.discount_percentage ?? "0",
                minimum_requirements: gameData.minimum_requirements || "",
                recommended_requirements: gameData.recommended_requirements || "",
                status: gameData.status || "draft",
                installer_version:
                    gameData.installer_version ||
                    gameResponse.data.installer?.version ||
                    ""
            });

            setExistingCover(gameData.cover_image || "");
            setExistingBanner(gameData.banner_image || "");

            setExistingGallery(
                gameResponse.data.gallery_images ||
                gameData.gallery_images ||
                []
            );

            setInstallerInfo(
                gameResponse.data.installer ||
                gameData.installer ||
                null
            );

        } catch (err) {
            console.error("Edit game loading error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load game details."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleMultiSelect = (e, field) => {
        const id = Number(e.target.value);

        setForm((prev) => {
            const selected = prev[field];

            return {
                ...prev,
                [field]: selected.includes(id)
                    ? selected.filter((item) => item !== id)
                    : [...selected, id]
            };
        });
    };

    const handleCoverChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setCoverFile(file);
        setCoverPreview(URL.createObjectURL(file));
    };

    const handleBannerChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setBannerFile(file);
        setBannerPreview(URL.createObjectURL(file));
    };

    const handleGalleryChange = (e) => {
        const files = Array.from(e.target.files || []);

        setGalleryFiles((prev) => [...prev, ...files]);

        // Allow selecting the same file again later.
        e.target.value = "";
    };

    const removeGalleryFile = (index) => {
        setGalleryFiles((prev) =>
            prev.filter((_, fileIndex) => fileIndex !== index)
        );
    };

    const removeExistingGalleryImage = (imageId) => {
        // This only hides the image in the form.
        // Backend deletion requires a separate gallery-delete API.
        setExistingGallery((prev) =>
            prev.filter((image) => image.id !== imageId)
        );
    };

    const handleInstallerChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setInstallerFile(file);
    };

    const getErrorMessage = (err) => {
        const data = err.response?.data;

        if (!data) return "Something went wrong. Please try again.";

        if (typeof data.message === "string") return data.message;
        if (typeof data.detail === "string") return data.detail;

        return Object.entries(data)
            .map(([key, value]) => {
                const message = Array.isArray(value)
                    ? value.join(", ")
                    : typeof value === "string"
                        ? value
                        : JSON.stringify(value);

                return `${key}: ${message}`;
            })
            .join("\n");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.title.trim()) {
            setError("Game title is required.");
            return;
        }

        if (!form.category) {
            setError("Please select a category.");
            return;
        }

        if (form.regular_price === "" || Number(form.regular_price) < 0) {
            setError("Enter a valid game price.");
            return;
        }

        if (
            Number(form.discount_percentage) < 0 ||
            Number(form.discount_percentage) > 100
        ) {
            setError("Discount must be between 0 and 100.");
            return;
        }

        const formData = new FormData();

        Object.entries(form).forEach(([key, value]) => {
            if (key === "genre_ids" || key === "platform_ids") return;

            formData.append(key, value ?? "");
        });

        form.genre_ids.forEach((id) => {
            formData.append("genre_ids", id);
        });

        form.platform_ids.forEach((id) => {
            formData.append("platform_ids", id);
        });

        if (coverFile) {
            formData.append("cover_image", coverFile);
        }

        if (bannerFile) {
            formData.append("banner_image", bannerFile);
        }

        galleryFiles.forEach((file) => {
            formData.append("gallery_images", file);
        });

        if (installerFile) {
            formData.append("installer_file", installerFile);
        }

        try {
            setSubmitting(true);

            await updateGame(gameId, formData);

            setSuccess("Game updated successfully!");

            setTimeout(() => {
                navigate("/admin/games");
            }, 1000);

        } catch (err) {
            console.error("Update game error:", err);
            setError(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="game-form-loading">
                Loading game details...
            </div>
        );
    }

    return (
        <div className="add-game-page">

            <div className="add-game-header">
                <div>
                    <h1>Edit Game</h1>
                    <p>Update game information, media and installer.</p>
                </div>

                <button
                    type="button"
                    className="game-back-btn"
                    onClick={() => navigate("/admin/games")}
                >
                    Back to Games
                </button>
            </div>

            {error && (
                <div className="game-alert error" role="alert">
                    <pre>{error}</pre>
                </div>
            )}

            {success && (
                <div className="game-alert success" role="status">
                    {success}
                </div>
            )}

            <form onSubmit={handleSubmit} className="add-game-form">

                {/* BASIC INFORMATION */}
                <section className="game-form-section">
                    <h2>Basic Information</h2>

                    <div className="game-form-grid">

                        <div className="game-form-group">
                            <label htmlFor="game-title">Game Title *</label>
                            <input
                                id="game-title"
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="game-form-group">
                            <label htmlFor="game-developer">Developer</label>
                            <input
                                id="game-developer"
                                name="developer"
                                value={form.developer}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="game-form-group">
                            <label htmlFor="game-publisher">Publisher</label>
                            <input
                                id="game-publisher"
                                name="publisher"
                                value={form.publisher}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="game-form-group">
                            <label htmlFor="game-release-date">Release Date</label>
                            <input
                                id="game-release-date"
                                type="date"
                                name="release_date"
                                value={form.release_date || ""}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="game-form-group game-full-width">
                            <label htmlFor="game-short-description">Short Description *</label>
                            <textarea
                                id="game-short-description"
                                name="short_description"
                                value={form.short_description}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="game-form-group game-full-width">
                            <label htmlFor="game-full-description">Full Description</label>
                            <textarea
                                id="game-full-description"
                                rows="6"
                                name="full_description"
                                value={form.full_description}
                                onChange={handleChange}
                            />
                        </div>

                    </div>
                </section>

                {/* CATEGORY AND GENRES */}
                <section className="game-form-section">
                    <h2>Category, Genres & Platforms</h2>

                    <div className="game-form-group">
                        <label htmlFor="game-category">Category *</label>
                        <select
                            id="game-category"
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select Category</option>

                            {categories.map((category) => (
                                <option
                                    key={category.id}
                                    value={category.id}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="game-form-group">
                        <span className="game-field-label">Genres</span>

                        <div className="game-checkbox-grid">
                            {genres.map((genre) => (
                                <label key={genre.id}>
                                    <input
                                        type="checkbox"
                                        checked={form.genre_ids.includes(genre.id)}
                                        onChange={(e) =>
                                            handleMultiSelect(e, "genre_ids")
                                        }
                                        value={genre.id}
                                    />
                                    {genre.name}
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="game-form-group">
                        <span className="game-field-label">Platforms</span>

                        <div className="game-checkbox-grid">
                            {platforms.map((platform) => (
                                <label key={platform.id}>
                                    <input
                                        type="checkbox"
                                        checked={form.platform_ids.includes(platform.id)}
                                        onChange={(e) =>
                                            handleMultiSelect(e, "platform_ids")
                                        }
                                        value={platform.id}
                                    />
                                    {platform.name}
                                </label>
                            ))}
                        </div>
                    </div>
                </section>

                {/* GAME MEDIA */}
                <section className="game-form-section">
                    <h2>Game Media</h2>

                    <div className="game-form-group">
                        <label htmlFor="game-cover">Cover Image</label>

                        {coverPreview || existingCover ? (
                            <img
                                className="game-image-preview"
                                src={coverPreview || existingCover}
                                alt="Game cover"
                            />
                        ) : null}

                        <input
                            id="game-cover"
                            ref={coverInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleCoverChange}
                        />
                    </div>

                    <div className="game-form-group">
                        <label htmlFor="game-banner">Banner Image</label>

                        {bannerPreview || existingBanner ? (
                            <img
                                className="game-banner-preview"
                                src={bannerPreview || existingBanner}
                                alt="Game banner"
                            />
                        ) : null}

                        <input
                            id="game-banner"
                            ref={bannerInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleBannerChange}
                        />
                    </div>

                    <div className="game-form-group">
                        <span className="game-field-label">Existing Gallery Images</span>

                        <div className="game-gallery-preview">
                            {existingGallery.map((image) => (
                                <div key={image.id}>
                                    <img
                                        src={image.image || image.image_url}
                                        alt="Game screenshot"
                                    />

                                    <button
                                        type="button"
                                        className="game-remove-btn"
                                        onClick={() =>
                                            removeExistingGalleryImage(image.id)
                                        }
                                    >
                                        Remove from view
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="game-form-group">
                        <label htmlFor="game-gallery">Add New Gallery Images</label>

                        <input
                            id="game-gallery"
                            ref={galleryInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleGalleryChange}
                        />

                        {galleryFiles.map((file, index) => (
                            <div
                                key={`${file.name}-${index}`}
                                className="game-file-row"
                            >
                                <span>{file.name}</span>

                                <button
                                    type="button"
                                    className="game-remove-btn"
                                    onClick={() => removeGalleryFile(index)}
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>
                </section>

                {/* SYSTEM REQUIREMENTS */}
                <section className="game-form-section">
                    <h2>System Requirements</h2>

                    <div className="game-form-group">
                        <label htmlFor="game-min-requirements">Minimum Requirements</label>
                        <textarea
                            id="game-min-requirements"
                            rows="5"
                            name="minimum_requirements"
                            value={form.minimum_requirements}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="game-form-group">
                        <label htmlFor="game-rec-requirements">Recommended Requirements</label>
                        <textarea
                            id="game-rec-requirements"
                            rows="5"
                            name="recommended_requirements"
                            value={form.recommended_requirements}
                            onChange={handleChange}
                        />
                    </div>
                </section>

                {/* PRICING */}
                <section className="game-form-section">
                    <h2>Pricing</h2>

                    <div className="game-form-grid">
                        <div className="game-form-group">
                            <label htmlFor="game-price">Regular Price (₹) *</label>
                            <input
                                id="game-price"
                                type="number"
                                min="0"
                                step="0.01"
                                name="regular_price"
                                value={form.regular_price}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="game-form-group">
                            <label htmlFor="game-discount">Discount Percentage (%)</label>
                            <input
                                id="game-discount"
                                type="number"
                                min="0"
                                max="100"
                                name="discount_percentage"
                                value={form.discount_percentage}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </section>

                {/* INSTALLER */}
                <section className="game-form-section">
                    <h2>Game Installer</h2>

                    {installerInfo && (
                        <div className="installer-info">
                            <p>
                                <strong>Current installer:</strong>{" "}
                                {installerInfo.original_filename || "Uploaded installer"}
                            </p>

                            <p>
                                <strong>Version:</strong>{" "}
                                {installerInfo.version || "Not specified"}
                            </p>

                            <p>
                                <strong>File size:</strong>{" "}
                                {installerInfo.file_size
                                    ? `${(installerInfo.file_size / (1024 * 1024)).toFixed(2)} MB`
                                    : "Not available"}
                            </p>

                            <p>
                                Leave this field empty to keep the existing installer.
                            </p>
                        </div>
                    )}

                    <div className="game-form-group">
                        <label htmlFor="game-installer">Replace Installer File</label>

                        <input
                            id="game-installer"
                            ref={installerInputRef}
                            type="file"
                            accept=".zip,.7z,.rar"
                            onChange={handleInstallerChange}
                        />

                        {installerFile && (
                            <p className="game-file-note">Selected: {installerFile.name}</p>
                        )}
                    </div>

                    <div className="game-form-group">
                        <label htmlFor="game-installer-version">Installer Version</label>

                        <input
                            id="game-installer-version"
                            name="installer_version"
                            value={form.installer_version}
                            onChange={handleChange}
                            placeholder="Example: 1.0.0"
                        />
                    </div>
                </section>

                {/* PUBLICATION */}
                <section className="game-form-section">
                    <h2>Publication Settings</h2>

                    <div className="game-form-group">
                        <label htmlFor="game-status">Game Status</label>

                        <select
                            id="game-status"
                            name="status"
                            value={form.status}
                            onChange={handleChange}
                        >
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="archived">Archived</option>
                        </select>
                    </div>
                </section>

                <div className="game-form-actions">
                    <button
                        type="button"
                        onClick={() => navigate("/admin/games")}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting ? "Updating..." : "Save Changes"}
                    </button>
                </div>

            </form>
        </div>
    );
}

export default EditGame;