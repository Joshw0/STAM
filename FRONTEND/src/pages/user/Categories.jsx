
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStoreCategories } from "../../services/storeApi";
import CustomerNavbar from "../../components/customer/CustomerNavbar";

import {
    Gamepad2,
    ArrowRight,
    Search,
    Grid3X3,
} from "lucide-react";

import "./Categories.css";

const Categories = () => {
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadCategories = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getStoreCategories();

                if (response.data.success) {
                    setCategories(response.data.categories || []);
                }
            } catch (err) {
                console.error("Category loading error:", err);
                setError("Unable to load categories. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        loadCategories();
    }, []);

    const filteredCategories = categories.filter((category) =>
        category.name.toLowerCase().includes(search.toLowerCase())
    );

    const featuredCategory = categories.find(
        (category) => category.games_count > 0
    );

    const browseCategory = (slug) => {
        navigate(`/store/category/${slug}`);
    };

    return (
        <div className="stam-categories-page">
            <CustomerNavbar />

            <main className="stam-categories-container">

                {/* Header */}
                <section className="categories-header">
                    <div className="categories-header-text">
                        <span className="categories-eyebrow">
                            <Grid3X3 size={15} />
                            EXPLORE STAM
                        </span>

                        <h1>Browse Categories</h1>

                        <p>
                            Discover your next favorite game.
                            Explore different worlds, genres and experiences.
                        </p>
                    </div>

                    <div className="categories-total">
                        <Gamepad2 size={22} />
                        <div>
                            <strong>{categories.length}</strong>
                            <span>Categories</span>
                        </div>
                    </div>
                </section>

                {/* Featured Category */}
                {!loading && featuredCategory && (
                    <section className="featured-category">

                        <div className="featured-category-image">
                            {featuredCategory.image_url ? (
                                <img
                                    src={featuredCategory.image_url}
                                    alt={featuredCategory.name}
                                />
                            ) : (
                                <div className="category-image-placeholder">
                                    <Gamepad2 size={70} />
                                </div>
                            )}
                        </div>

                        <div className="featured-category-overlay">
                            <span>FEATURED CATEGORY</span>

                            <h2>{featuredCategory.name}</h2>

                            <p>
                                {featuredCategory.description ||
                                    "Explore exciting games in this category."}
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    browseCategory(featuredCategory.slug)
                                }
                            >
                                Explore Category
                                <ArrowRight size={17} />
                            </button>
                        </div>
                    </section>
                )}

                {/* Category Heading */}
                <section className="all-categories-section">

                    <div className="all-categories-heading">
                        <div>
                            <span>FIND YOUR NEXT ADVENTURE</span>
                            <h2>All Categories</h2>
                        </div>

                        <div className="categories-search">
                            <Search size={18} />

                            <input
                                type="search"
                                placeholder="Search categories..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    {loading ? (
                        <div className="categories-status">
                            <div className="categories-spinner"></div>
                            <p>Loading categories...</p>
                        </div>
                    ) : error ? (
                        <div className="categories-status categories-error">
                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : filteredCategories.length === 0 ? (
                        <div className="categories-empty">
                            <Gamepad2 size={42} />
                            <h3>No categories found</h3>
                            <p>Try another search term.</p>
                        </div>
                    ) : (
                        <div className="categories-grid">

                            {filteredCategories.map((category) => (
                                <article
                                    className="category-card"
                                    key={category.id}
                                    onClick={() =>
                                        browseCategory(category.slug)
                                    }
                                >
                                    <div className="category-card-image">
                                        {category.image_url ? (
                                            <img
                                                src={category.image_url}
                                                alt={category.name}
                                                loading="lazy"
                                            />
                                        ) : (
                                            <div className="category-image-placeholder">
                                                <Gamepad2 size={48} />
                                            </div>
                                        )}

                                        <span className="category-game-count">
                                            {category.games_count} Games
                                        </span>
                                    </div>

                                    <div className="category-card-content">
                                        <div>
                                            <h3>{category.name}</h3>

                                            <p>
                                                {category.description ||
                                                    "Explore games in this category."}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            aria-label={`Browse ${category.name}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                browseCategory(category.slug);
                                            }}
                                        >
                                            <ArrowRight size={19} />
                                        </button>
                                    </div>
                                </article>
                            ))}

                        </div>
                    )}

                </section>

            </main>
        </div>
    );
};

export default Categories;
