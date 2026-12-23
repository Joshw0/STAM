import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import ImageCropModal from "../../../components/admin/ImageCropModal";

import {
    createGame,
    getGameFormOptions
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
    discount_percentage: 0,
    minimum_requirements: "",
    recommended_requirements: "",
    status: "draft",
    installer_version: ""
};

function AddGame() {

    const navigate = useNavigate();

    const [form, setForm] = useState(initialForm);

    const [categories, setCategories] = useState([]);
    const [genres, setGenres] = useState([]);
    const [platforms, setPlatforms] = useState([]);

    const [coverImage, setCoverImage] = useState(null);
    const [bannerImage, setBannerImage] = useState(null);
    const [galleryImages, setGalleryImages] = useState([]);
    const [installerFile, setInstallerFile] = useState(null);

    const [coverPreview, setCoverPreview] = useState("");
    const [bannerPreview, setBannerPreview] = useState("");
    const [galleryPreviews, setGalleryPreviews] = useState([]);

    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [cropFile, setCropFile] = useState(null);
    const [cropType, setCropType] = useState("");

    // Always holds the latest preview URLs so they can be released on unmount.
    const previewsRef = useRef({ cover: "", banner: "", gallery: [] });

    previewsRef.current = {
        cover: coverPreview,
        banner: bannerPreview,
        gallery: galleryPreviews
    };

    // Load form options once, and release preview URLs only when leaving the page.
    // (Previously this effect re-ran on every preview change, which re-fetched the
    // options and revoked the URLs of images that were still on screen.)
    useEffect(() => {
        loadOptions();

        return () => {
            const previews = previewsRef.current;

            if (previews.cover.startsWith("blob:")) {
                URL.revokeObjectURL(previews.cover);
            }

            if (previews.banner.startsWith("blob:")) {
                URL.revokeObjectURL(previews.banner);
            }

            previews.gallery.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);

const loadOptions = async () => {
    try {
        const response = await getGameFormOptions();

        console.log("GAME FORM OPTIONS:", response.data);

        const data = response.data.data;

        console.log("PLATFORMS:", data.platforms);

        setCategories(data.categories || []);
        setGenres(data.genres || []);
        setPlatforms(data.platforms || []);

    } catch (err) {
        console.error("OPTIONS ERROR:", err);

        setError(
            err.response?.data?.message ||
            "Unable to load game form options."
        );
    } finally {
        setPageLoading(false);
    }
};

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleMultiSelect = (e, field) => {
        const id = Number(e.target.value);

        setForm(prev => ({
            ...prev,
            [field]: e.target.checked
                ? [...prev[field], id]
                : prev[field].filter(item => item !== id)
        }));
    };

const handleImage = (e, type) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        setError("Please select a valid image.");
        e.target.value = "";
        return;
    }

    setCropFile(file);
    setCropType(type);
    e.target.value = "";
};



const handleUseOriginal = (originalFile) => {
    const previewUrl = URL.createObjectURL(originalFile);

    if (cropType === "cover") {
        if (coverPreview.startsWith("blob:")) {
            URL.revokeObjectURL(coverPreview);
        }

        setCoverImage(originalFile);
        setCoverPreview(previewUrl);
    } else if (cropType === "banner") {
        if (bannerPreview.startsWith("blob:")) {
            URL.revokeObjectURL(bannerPreview);
        }

        setBannerImage(originalFile);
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

        setCoverImage(croppedFile);
        setCoverPreview(preview);
    } else if (cropType === "banner") {
        if (bannerPreview.startsWith("blob:")) {
            URL.revokeObjectURL(bannerPreview);
        }

        setBannerImage(croppedFile);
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

const handleEditImage = (type) => {
    const file = type === "cover" ? coverImage : bannerImage;

    if (!file) return;

    setCropFile(file);
    setCropType(type);
};

    const handleGallery = (e) => {
        const files = Array.from(e.target.files || []);

        if (files.some(file => !file.type.startsWith("image/"))) {
            setError("Gallery must contain only image files.");
            e.target.value = "";
            return;
        }

        setGalleryImages(prev => [...prev, ...files]);

        setGalleryPreviews(prev => [
            ...prev,
            ...files.map(file => URL.createObjectURL(file))
        ]);

        e.target.value = "";
        setError("");
    };

    const removeGalleryImage = (index) => {
        URL.revokeObjectURL(galleryPreviews[index]);

        setGalleryImages(prev =>
            prev.filter((_, i) => i !== index)
        );

        setGalleryPreviews(prev =>
            prev.filter((_, i) => i !== index)
        );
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

        if (!form.short_description.trim()) {
            setError("Short description is required.");
            return;
        }

        if (form.regular_price === "" || Number(form.regular_price) < 0) {
            setError("Please enter a valid game price.");
            return;
        }

        const formData = new FormData();

        Object.entries(form).forEach(([key, value]) => {
            if (key === "genre_ids" || key === "platform_ids") {
                value.forEach(id => formData.append(key, id));
            } else if (value !== null && value !== "") {
                formData.append(key, value);
            }
        });

        if (coverImage) {
            formData.append("cover_image", coverImage);
        }

        if (bannerImage) {
            formData.append("banner_image", bannerImage);
        }

        galleryImages.forEach(file => {
            formData.append("gallery_images", file);
        });

        if (installerFile) {
            formData.append("installer_file", installerFile);
        }

        try {
            setLoading(true);

            await createGame(formData);

            setSuccess("Game created successfully!");

            setTimeout(() => {
                navigate("/admin/games");
            }, 1000);

        } catch (err) {
            const errors = err.response?.data?.errors;

            if (errors) {
                setError(
                    Object.entries(errors)
                        .map(([field, messages]) =>
                            `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`
                        )
                        .join(" | ")
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to create game."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    if (pageLoading) {
        return <div className="game-form-loading">Loading game form...</div>;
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
                    <h1>Add New Game</h1>
                    <p>Add a new game to the STAM marketplace.</p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate("/admin/games")}
                    className="game-back-btn"
                >
                    Cancel
                </button>
            </div>

            {error && <div className="game-alert error" role="alert">{error}</div>}
            {success && <div className="game-alert success" role="status">{success}</div>}

            <form onSubmit={handleSubmit} className="add-game-form">

                <section className="game-form-section">
                    <h2>Basic Information</h2>

                    <label htmlFor="game-title">Game Title *</label>
                    <input
                        id="game-title"
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        required
                        maxLength={200}
                    />

                    <label htmlFor="game-short-description">Short Description *</label>
                    <textarea
                        id="game-short-description"
                        name="short_description"
                        value={form.short_description}
                        onChange={handleChange}
                        required
                        maxLength={300}
                    />

                    <label htmlFor="game-full-description">Full Description</label>
                    <textarea
                        id="game-full-description"
                        name="full_description"
                        value={form.full_description}
                        onChange={handleChange}
                        rows={6}
                    />

                    <div className="game-form-grid">
                        <div>
                            <label htmlFor="game-developer">Developer</label>
                            <input
                                id="game-developer"
                                name="developer"
                                value={form.developer}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label htmlFor="game-publisher">Publisher</label>
                            <input
                                id="game-publisher"
                                name="publisher"
                                value={form.publisher}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label htmlFor="game-release-date">Release Date</label>
                            <input
                                id="game-release-date"
                                type="date"
                                name="release_date"
                                value={form.release_date}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label htmlFor="game-category">Category *</label>
                            <select
                                id="game-category"
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select category</option>

                                {categories.map(category => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </section>

                <section className="game-form-section">
                    <h2>Genres</h2>

                    <div className="game-checkbox-grid">
                        {genres.map(genre => (
                            <label key={genre.id}>
                                <input
                                    type="checkbox"
                                    value={genre.id}
                                    checked={form.genre_ids.includes(genre.id)}
                                    onChange={e => handleMultiSelect(e, "genre_ids")}
                                />
                                {genre.name}
                            </label>
                        ))}
                    </div>
                </section>

                <section className="game-form-section">
                    <h2>Platforms</h2>

                    <div className="game-checkbox-grid">
                        {platforms.map(platform => (
                            <label key={platform.id}>
                                <input
                                    type="checkbox"
                                    value={platform.id}
                                    checked={form.platform_ids.includes(platform.id)}
                                    onChange={e => handleMultiSelect(e, "platform_ids")}
                                />
                                {platform.name}
                            </label>
                        ))}
                    </div>
                </section>

                <section className="game-form-section">
                    <h2>Game Media</h2>

                    <label htmlFor="game-cover">Cover Image</label>
                    <input
                        id="game-cover"
                        type="file"
                        accept="image/*"
                        onChange={e => handleImage(e, "cover")}
                    />

{coverPreview && (
    <div className="game-edit-image-wrapper">
        <img
            src={coverPreview}
            alt="Cover preview"
            className="game-image-preview"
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

                    <label htmlFor="game-banner">Banner Image</label>
                    <input
                        id="game-banner"
                        type="file"
                        accept="image/*"
                        onChange={e => handleImage(e, "banner")}
                    />

{bannerPreview && (
    <div className="game-edit-image-wrapper">
        <img
            src={bannerPreview}
            alt="Banner preview"
            className="game-banner-preview"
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

                    <label htmlFor="game-gallery">Gallery Screenshots</label>
                    <input
                        id="game-gallery"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleGallery}
                    />

                    <div className="game-gallery-preview">
                        {galleryPreviews.map((preview, index) => (
                            <div key={preview}>
                                <img src={preview} alt={`Screenshot ${index + 1}`} />

                                <button
                                    type="button"
                                    className="game-remove-btn"
                                    onClick={() => removeGalleryImage(index)}
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="game-form-section">
                    <h2>System Requirements</h2>

                    <label htmlFor="game-min-requirements">Minimum Requirements</label>
                    <textarea
                        id="game-min-requirements"
                        name="minimum_requirements"
                        value={form.minimum_requirements}
                        onChange={handleChange}
                        rows={5}
                    />

                    <label htmlFor="game-rec-requirements">Recommended Requirements</label>
                    <textarea
                        id="game-rec-requirements"
                        name="recommended_requirements"
                        value={form.recommended_requirements}
                        onChange={handleChange}
                        rows={5}
                    />
                </section>

                <section className="game-form-section">
                    <h2>Pricing</h2>

                    <div className="game-form-grid">
                        <div>
                            <label htmlFor="game-price">Regular Price</label>
                            <input
                                id="game-price"
                                type="number"
                                name="regular_price"
                                min="0"
                                step="0.01"
                                value={form.regular_price}
                                onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label htmlFor="game-discount">Discount Percentage</label>
                            <input
                                id="game-discount"
                                type="number"
                                name="discount_percentage"
                                min="0"
                                max="100"
                                value={form.discount_percentage}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </section>

                <section className="game-form-section">
                    <h2>Game Installer</h2>

                    <p>
                        Upload the actual game package customers will download
                        after purchase.
                    </p>

                    <input
                        type="file"
                        accept=".zip,.7z,.rar"
                        aria-label="Game installer file"
                        onChange={e => setInstallerFile(e.target.files?.[0] || null)}
                    />

                    {installerFile && (
                        <p>
                            {installerFile.name} -
                            {" "}
                            {(installerFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                    )}

                    <label htmlFor="game-installer-version">Installer Version</label>
                    <input
                        id="game-installer-version"
                        name="installer_version"
                        value={form.installer_version}
                        onChange={handleChange}
                        placeholder="e.g. 1.0.0"
                    />
                </section>

                <section className="game-form-section">
                    <h2>Publication Settings</h2>

                    <label htmlFor="game-status">Visibility</label>

                    <select
                        id="game-status"
                        name="status"
                        value={form.status}
                        onChange={handleChange}
                    >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                    </select>
                </section>

                <div className="game-form-actions">
                    <button
                        type="button"
                        onClick={() => navigate("/admin/games")}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Create Game"}
                    </button>
                </div>

            </form>
        </div>
    );
}

export default AddGame;