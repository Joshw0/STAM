
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import ImageCropModal from "../../../components/admin/ImageCropModal";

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


// Convert Django media paths into absolute URLs
const getMediaUrl = (value) => {
    if (!value) return "";

    const imageUrl =
        typeof value === "string"
            ? value
            : value.url || value.image || "";

    if (!imageUrl) return "";

    if (
        imageUrl.startsWith("http://") ||
        imageUrl.startsWith("https://") ||
        imageUrl.startsWith("blob:")
    ) {
        return imageUrl;
    }

    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

    if (!apiBaseUrl) return imageUrl;

    return new URL(
        imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`,
        apiBaseUrl
    ).href;
};


function EditGame() {

    const { gameId } = useParams();
    const navigate = useNavigate();

    const [form, setForm] = useState(initialForm);

    const [categories, setCategories] = useState([]);
    const [genres, setGenres] = useState([]);
    const [platforms, setPlatforms] = useState([]);

    const [cropFile, setCropFile] = useState(null);
    const [cropType, setCropType] = useState("");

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


    // Cleanup preview URLs
    useEffect(() => {
        return () => {
            if (coverPreview) {
                URL.revokeObjectURL(coverPreview);
            }

            if (bannerPreview) {
                URL.revokeObjectURL(bannerPreview);
            }
        };
    }, [coverPreview, bannerPreview]);


    // Load game and form options
    useEffect(() => {

        const loadPageData = async () => {

            try {
                setLoading(true);
                setError("");

                const [gameResponse, optionsResponse] = await Promise.all([
                    getGameDetails(gameId),
                    getGameFormOptions()
                ]);

                const responseData = gameResponse.data;

                const payload =
                    responseData.data || responseData;

                const gameData =
                    payload.game || responseData.game;

                if (!gameData) {
                    throw new Error("Game details could not be loaded.");
                }

                const options =
                    optionsResponse.data.data ||
                    optionsResponse.data;

                setCategories(options.categories || []);
                setGenres(options.genres || []);
                setPlatforms(options.platforms || []);

                const categoryId =
                    typeof gameData.category === "object"
                        ? gameData.category?.id
                        : gameData.category;

                const selectedGenres = (
                    gameData.genre_ids ||
                    gameData.genres ||
                    []
                ).map((item) =>
                    typeof item === "object"
                        ? item.id
                        : item
                );

                const selectedPlatforms = (
                    gameData.platform_ids ||
                    gameData.platforms ||
                    []
                ).map((item) =>
                    typeof item === "object"
                        ? item.id
                        : item
                );

                setForm({
                    title: gameData.title || "",
                    short_description: gameData.short_description || "",
                    full_description: gameData.full_description || "",
                    developer: gameData.developer || "",
                    publisher: gameData.publisher || "",
                    release_date: gameData.release_date || "",

                    category: categoryId
                        ? String(categoryId)
                        : "",

                    genre_ids: selectedGenres.map(Number),
                    platform_ids: selectedPlatforms.map(Number),

                    regular_price: gameData.regular_price ?? "",
                    discount_percentage:
                        gameData.discount_percentage ?? "0",

                    minimum_requirements:
                        gameData.minimum_requirements || "",

                    recommended_requirements:
                        gameData.recommended_requirements || "",

                    status: gameData.status || "draft",

                    installer_version:
                        payload.installer?.version ||
                        responseData.installer?.version ||
                        gameData.installer?.version ||
                        gameData.installer_version ||
                        ""
                });

                setExistingCover(gameData.cover_image || "");
                setExistingBanner(gameData.banner_image || "");

                setExistingGallery(
                    payload.gallery_images ||
                    responseData.gallery_images ||
                    gameData.gallery_images ||
                    []
                );

                setInstallerInfo(
                    payload.installer ||
                    responseData.installer ||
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

        loadPageData();

    }, [gameId]);


    // Input changes
    const handleChange = (e) => {

        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // Genre and platform selection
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


    // Cover image
const handleCoverChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        setError("Please select a valid cover image.");
        e.target.value = "";
        return;
    }

    setCropFile(file);
    setCropType("cover");
    e.target.value = "";
};

const handleBannerChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        setError("Please select a valid banner image.");
        e.target.value = "";
        return;
    }

    setCropFile(file);
    setCropType("banner");
    e.target.value = "";
};

const handleUseOriginal = (originalFile) => {
    const previewUrl = URL.createObjectURL(originalFile);

    if (cropType === "cover") {
        if (coverPreview.startsWith("blob:")) {
            URL.revokeObjectURL(coverPreview);
        }

        setCoverFile(originalFile);
        setCoverPreview(previewUrl);
    } else if (cropType === "banner") {
        if (bannerPreview.startsWith("blob:")) {
            URL.revokeObjectURL(bannerPreview);
        }

        setBannerFile(originalFile);
        setBannerPreview(previewUrl);
    }

    setCropFile(null);
    setCropType("");
};

const handleCropApply = (croppedFile) => {
    const preview = URL.createObjectURL(croppedFile);

    if (cropType === "cover") {
        if (coverPreview.startsWith("blob:")) {
            URL.revokeObjectURL(coverPreview);
        }

        setCoverFile(croppedFile);
        setCoverPreview(preview);
    } else if (cropType === "banner") {
        if (bannerPreview.startsWith("blob:")) {
            URL.revokeObjectURL(bannerPreview);
        }

        setBannerFile(croppedFile);
        setBannerPreview(preview);
    }

    setCropFile(null);
    setCropType("");
    setError("");
};

const handleCropCancel = () => {
    setCropFile(null);
    setCropType("");
};

const handleEditImage = async (type) => {
    try {
        const currentFile =
            type === "cover" ? coverFile : bannerFile;

        // If a local file is already selected or cropped,
        // reopen that exact file.
        if (currentFile) {
            setCropFile(currentFile);
            setCropType(type);
            return;
        }

        // Otherwise load the existing server image.
        const imageUrl =
            type === "cover"
                ? getMediaUrl(existingCover)
                : getMediaUrl(existingBanner);

        if (!imageUrl) {
            setError("Please select an image first.");
            return;
        }

        const response = await fetch(imageUrl);

        if (!response.ok) {
            throw new Error("Unable to load the existing image.");
        }

        const blob = await response.blob();

        const file = new File(
            [blob],
            type === "cover" ? "game-cover.jpg" : "game-banner.jpg",
            { type: blob.type || "image/jpeg" }
        );

        setCropFile(file);
        setCropType(type);
        setError("");

    } catch (err) {
        console.error("Edit image error:", err);
        setError("Unable to open image editor. Please try selecting the image again.");
    }
};

    // Gallery images
    const handleGalleryChange = (e) => {

        const files = Array.from(e.target.files || []);

        setGalleryFiles((prev) => [
            ...prev,
            ...files
        ]);

        e.target.value = "";
    };


    const removeGalleryFile = (index) => {

        setGalleryFiles((prev) =>
            prev.filter((_, fileIndex) => fileIndex !== index)
        );
    };


    const removeExistingGalleryImage = (imageId) => {

        setExistingGallery((prev) =>
            prev.filter((image) => image.id !== imageId)
        );
    };


    // Installer
    const handleInstallerChange = (e) => {

        const file = e.target.files?.[0];

        if (!file) return;

        setInstallerFile(file);
    };


    // Error handling
    const getErrorMessage = (err) => {

        const data = err.response?.data;

        if (!data) {
            return "Something went wrong. Please try again.";
        }

        if (typeof data.message === "string") {
            return data.message;
        }

        if (typeof data.detail === "string") {
            return data.detail;
        }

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


    // Submit updated game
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

        if (
            form.regular_price === "" ||
            Number(form.regular_price) < 0
        ) {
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

            if (
                key === "genre_ids" ||
                key === "platform_ids"
            ) {
                return;
            }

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

{cropFile && (
    <ImageCropModal
        file={cropFile}
        title={
            cropType === "cover"
                ? "Edit Game Cover"
                : "Edit Game Banner"
        }
        onCancel={() => {
            setCropFile(null);
            setCropType(null);
        }}
        onApply={handleCropApply}
        onUseOriginal={handleUseOriginal}
    />
)}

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


            <form
                onSubmit={handleSubmit}
                className="add-game-form"
            >

                {/* BASIC INFORMATION */}

                <section className="game-form-section">

                    <h2>Basic Information</h2>

                    <div className="game-form-grid">

                        <div className="game-form-group">
                            <label htmlFor="game-title">
                                Game Title *
                            </label>

                            <input
                                id="game-title"
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                required
                            />
                        </div>


                        <div className="game-form-group">
                            <label htmlFor="game-developer">
                                Developer
                            </label>

                            <input
                                id="game-developer"
                                name="developer"
                                value={form.developer}
                                onChange={handleChange}
                            />
                        </div>


                        <div className="game-form-group">
                            <label htmlFor="game-publisher">
                                Publisher
                            </label>

                            <input
                                id="game-publisher"
                                name="publisher"
                                value={form.publisher}
                                onChange={handleChange}
                            />
                        </div>


                        <div className="game-form-group">
                            <label htmlFor="game-release-date">
                                Release Date
                            </label>

                            <input
                                id="game-release-date"
                                type="date"
                                name="release_date"
                                value={form.release_date || ""}
                                onChange={handleChange}
                            />
                        </div>


                        <div className="game-form-group game-full-width">
                            <label htmlFor="game-short-description">
                                Short Description *
                            </label>

                            <textarea
                                id="game-short-description"
                                name="short_description"
                                value={form.short_description}
                                onChange={handleChange}
                                required
                            />
                        </div>


                        <div className="game-form-group game-full-width">
                            <label htmlFor="game-full-description">
                                Full Description
                            </label>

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


                {/* CATEGORY, GENRES AND PLATFORMS */}

                <section className="game-form-section">

                    <h2>Category, Genres & Platforms</h2>

                    <div className="game-form-group">

                        <label htmlFor="game-category">
                            Category *
                        </label>

                        <select
                            id="game-category"
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                            required
                        >
                            <option value="">
                                Select Category
                            </option>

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

                        <span className="game-field-label">
                            Genres
                        </span>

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

                        <span className="game-field-label">
                            Platforms
                        </span>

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


                    {/* COVER IMAGE */}

                    <div className="game-form-group">

                        <label htmlFor="game-cover">
                            Cover Image
                        </label>

{(coverPreview || existingCover) && (
    <div className="game-edit-image-wrapper">
        <img
            className="game-image-preview"
            src={coverPreview || getMediaUrl(existingCover)}
            alt="Game cover"
        />

        <button
            type="button"
            className="game-edit-image-btn"
            onClick={() => handleEditImage("cover")}
        >
            Edit Image
        </button>
    </div>
)}

                        <input
                            id="game-cover"
                            ref={coverInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleCoverChange}
                        />

                    </div>


                    {/* BANNER IMAGE */}

                    <div className="game-form-group">

                        <label htmlFor="game-banner">
                            Banner Image
                        </label>

{(bannerPreview || existingBanner) && (
    <div className="game-edit-image-wrapper">
        <img
            className="game-banner-preview"
            src={bannerPreview || getMediaUrl(existingBanner)}
            alt="Game banner"
        />

        <button
            type="button"
            className="game-edit-image-btn"
            onClick={() => handleEditImage("banner")}
        >
            Edit Image
        </button>
    </div>
)}

                        <input
                            id="game-banner"
                            ref={bannerInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleBannerChange}
                        />

                    </div>


                    {/* EXISTING GALLERY */}

                    <div className="game-form-group">

                        <span className="game-field-label">
                            Existing Gallery Images
                        </span>

                        <div className="game-gallery-preview">

                            {existingGallery.map((image) => (

                                <div key={image.id}>

                                    <img
                                        src={getMediaUrl(
                                            image.image || image.image_url
                                        )}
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


                    {/* ADD NEW GALLERY */}

                    <div className="game-form-group">

                        <label htmlFor="game-gallery">
                            Add New Gallery Images
                        </label>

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
                                    onClick={() =>
                                        removeGalleryFile(index)
                                    }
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

                        <label htmlFor="game-min-requirements">
                            Minimum Requirements
                        </label>

                        <textarea
                            id="game-min-requirements"
                            rows="5"
                            name="minimum_requirements"
                            value={form.minimum_requirements}
                            onChange={handleChange}
                        />

                    </div>


                    <div className="game-form-group">

                        <label htmlFor="game-rec-requirements">
                            Recommended Requirements
                        </label>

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

                            <label htmlFor="game-price">
                                Regular Price (₹) *
                            </label>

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

                            <label htmlFor="game-discount">
                                Discount Percentage (%)
                            </label>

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
                                {installerInfo.original_filename ||
                                    installerInfo.file_name ||
                                    installerInfo.filename ||
                                    "Uploaded installer"}
                            </p>

                            <p>
                                <strong>Version:</strong>{" "}
                                {installerInfo.version || "Not specified"}
                            </p>

                            <p>
                                <strong>File size:</strong>{" "}
                                {installerInfo.file_size
                                    ? `${(
                                        installerInfo.file_size /
                                        (1024 * 1024)
                                    ).toFixed(2)} MB`
                                    : "Not available"}
                            </p>

                            <p>
                                Leave this field empty to keep the existing installer.
                            </p>

                        </div>

                    )}

                    {!installerInfo && (

                        <div className="installer-info">
                            <p>No installer information available.</p>
                        </div>

                    )}


                    <div className="game-form-group">

                        <label htmlFor="game-installer">
                            Replace Installer File
                        </label>

                        <input
                            id="game-installer"
                            ref={installerInputRef}
                            type="file"
                            accept=".zip,.7z,.rar"
                            onChange={handleInstallerChange}
                        />

                        {installerFile && (

                            <p className="game-file-note">
                                Selected: {installerFile.name}
                            </p>

                        )}

                    </div>


                    <div className="game-form-group">

                        <label htmlFor="game-installer-version">
                            Installer Version
                        </label>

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

                        <label htmlFor="game-status">
                            Game Status
                        </label>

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


                {/* FORM ACTIONS */}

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
                        {submitting
                            ? "Updating..."
                            : "Save Changes"}
                    </button>

                </div>

            </form>

        </div>
    );
}

export default EditGame;
