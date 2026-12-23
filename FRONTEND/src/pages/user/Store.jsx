
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getStoreGames,
    getStoreFilters,
} from "../../services/storeApi";

import "./Store.css";
import CustomerNavbar from "../../components/customer/CustomerNavbar";

const initialFilters = {
    search: "",
    category: "",
    genre: "",
    platform: "",
    min_price: "",
    max_price: "",
    min_discount: "",
    ordering: "newest",
};

const Store = () => {
    const navigate = useNavigate();

    const [games, setGames] = useState([]);
    const [categories, setCategories] = useState([]);
    const [genres, setGenres] = useState([]);
    const [platforms, setPlatforms] = useState([]);

    const [filters, setFilters] = useState(initialFilters);

    const [debouncedSearch, setDebouncedSearch] = useState("");
    const requestIdRef = useRef(0);

    const [page, setPage] = useState(1);
    const [pageSize] = useState(12);
    const [totalGames, setTotalGames] = useState(0);
    const [nextPage, setNextPage] = useState(null);
    const [previousPage, setPreviousPage] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(filters.search.trim());
        }, 500);

        return () => clearTimeout(timer);
    }, [filters.search]);

    // Load available filters
    useEffect(() => {
        const loadFilters = async () => {
            try {
                const response = await getStoreFilters();

                setCategories(response.data.categories || []);
                setGenres(response.data.genres || []);
                setPlatforms(response.data.platforms || []);
            } catch (err) {
                console.error("Store filters error:", err);
            }
        };

        loadFilters();
    }, []);

    // Load games whenever filters or page changes
    const loadGames = useCallback(async () => {
        const currentRequestId = ++requestIdRef.current;

        setLoading(true);
        setError("");

        try {
            const params = {
                page,
                page_size: pageSize,
                ordering: filters.ordering,
                search: debouncedSearch,
            };

            Object.entries(filters).forEach(([key, value]) => {
                if (
                    value !== "" &&
                    key !== "ordering" &&
                    key !== "search"
                ) {
                    params[key] = value;
                }
            });

            const response = await getStoreGames(params);

            // Ignore outdated API responses
            if (currentRequestId !== requestIdRef.current) return;

            const result = response.data;

            setGames(result.results?.games || []);
            setTotalGames(result.count || 0);
            setNextPage(result.next || null);
            setPreviousPage(result.previous || null);

        } catch (err) {
            if (currentRequestId !== requestIdRef.current) return;

            console.error("Game listing error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load games. Please try again."
            );

            setGames([]);
            setTotalGames(0);
            setNextPage(null);
            setPreviousPage(null);

        } finally {
            if (currentRequestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [
        filters.category,
        filters.genre,
        filters.platform,
        filters.min_price,
        filters.max_price,
        filters.min_discount,
        filters.ordering,
        debouncedSearch,
        page,
        pageSize,
    ]);

    useEffect(() => {
    loadGames();
}, [loadGames]);

    const updateFilter = (key, value) => {
        setFilters((previous) => ({
            ...previous,
            [key]: value,
        }));

        setPage(1);
    };

    const clearFilters = () => {
        setFilters(initialFilters);
        setPage(1);
    };

    const applySpecialOffers = () => {
        setFilters({
            ...initialFilters,
            min_discount: "20",
        });

        setPage(1);
    };

    const formatPrice = (price) => {
        return `$${Number(price || 0).toFixed(2)}`;
    };

    const getDiscountedPrice = (game) => {
        if (game.discounted_price !== undefined) {
            return Number(game.discounted_price);
        }

        return (
            Number(game.regular_price) *
            (1 - Number(game.discount_percentage || 0) / 100)
        );
    };

    const totalPages = Math.ceil(totalGames / pageSize);

    const goToGame = (slug) => {
        navigate(`/store/${slug}`);
    };

    return (
        <div className="stam-store-page">
            <CustomerNavbar />
            {/* Promotional Banner */}
            <main className="stam-store-container">

                <section className="store-promo">
                    <div className="store-promo-content">
                        <span className="store-promo-label">
                            AUTUMN CURATION
                        </span>

                        <h2>
                            Save up to 50% on Featured Sci-Fi & Indie Titles
                        </h2>

                        <p>
                            Curated deals on critically acclaimed PC releases.
                        </p>

                        <button
                            type="button"
                            onClick={applySpecialOffers}
                            className="store-primary-button"
                        >
                            View Special Offers
                        </button>
                    </div>
                </section>

                {/* Page Header */}
                <section className="store-heading">

                    <div className="store-heading-top">
                        <div>
                            <h1>Explore Games</h1>

                            <p>
                                Showing {games.length} of {totalGames} available games
                            </p>
                        </div>

                        <div className="store-heading-actions">

                            <button
                                className="store-filter-toggle"
                                onClick={() =>
                                    setMobileFiltersOpen(!mobileFiltersOpen)
                                }
                                type="button"
                            >
                                ☷ Filters
                            </button>

                            <div className="store-sort">
                                <label htmlFor="store-sort">
                                    Sort by
                                </label>

                                <select
                                    id="store-sort"
                                    value={filters.ordering}
                                    onChange={(e) =>
                                        updateFilter("ordering", e.target.value)
                                    }
                                >
                                    <option value="newest">Newest</option>
                                    <option value="price_low">
                                        Price: Low to High
                                    </option>
                                    <option value="price_high">
                                        Price: High to Low
                                    </option>
                                    <option value="name_asc">
                                        Name: A to Z
                                    </option>
                                    <option value="release_date">
                                        Release Date
                                    </option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="store-search">
                        <span>⌕</span>

                        <input
                            type="search"
                            placeholder="Search by title, developer or genre..."
                            value={filters.search}
                            onChange={(e) =>
                                updateFilter("search", e.target.value)
                            }
                        />
                    </div>
                </section>

                {/* Catalog */}
                <div className="store-layout">

                    {/* Filters Sidebar */}
                    <aside
                        className={`store-sidebar ${mobileFiltersOpen ? "store-sidebar-open" : ""
                            }`}
                    >
                        <div className="store-sidebar-heading">
                            <h3>Filters</h3>

                            <button
                                type="button"
                                onClick={clearFilters}
                            >
                                Clear all
                            </button>
                        </div>

                        {/* Category */}
                        <div className="store-filter-group">
                            <h4>Category</h4>

                            <select
                                value={filters.category}
                                onChange={(e) =>
                                    updateFilter("category", e.target.value)
                                }
                            >
                                <option value="">All Games</option>

                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.slug}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Genre */}
                        <div className="store-filter-group">
                            <h4>Genre</h4>

                            <select
                                value={filters.genre}
                                onChange={(e) =>
                                    updateFilter("genre", e.target.value)
                                }
                            >
                                <option value="">All Genres</option>

                                {genres.map((genre) => (
                                    <option
                                        key={genre.id}
                                        value={genre.slug}
                                    >
                                        {genre.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Platform */}
                        <div className="store-filter-group">
                            <h4>Platform</h4>

                            <select
                                value={filters.platform}
                                onChange={(e) =>
                                    updateFilter("platform", e.target.value)
                                }
                            >
                                <option value="">All Platforms</option>

                                {platforms.map((platform) => (
                                    <option
                                        key={platform.id}
                                        value={platform.slug}
                                    >
                                        {platform.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Price */}
                        <div className="store-filter-group">
                            <h4>Price Range ($)</h4>

                            <div className="store-price-inputs">
                                <input
                                    type="number"
                                    min="0"
                                    placeholder="Min"
                                    value={filters.min_price}
                                    onChange={(e) =>
                                        updateFilter("min_price", e.target.value)
                                    }
                                />

                                <input
                                    type="number"
                                    min="0"
                                    placeholder="Max"
                                    value={filters.max_price}
                                    onChange={(e) =>
                                        updateFilter("max_price", e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        {/* Discount */}
                        <div className="store-filter-group">
                            <h4>Discount</h4>

                            <select
                                value={filters.min_discount}
                                onChange={(e) =>
                                    updateFilter(
                                        "min_discount",
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">Any Discount</option>
                                <option value="20">20% off or more</option>
                                <option value="30">30% off or more</option>
                                <option value="40">40% off or more</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            className="store-clear-button"
                            onClick={clearFilters}
                        >
                            Clear all filters
                        </button>
                    </aside>

                    {/* Game Grid */}
                    <section className="store-results">

                        {loading ? (
                            <div className="store-message">
                                <div className="store-spinner"></div>
                                <p>Loading games...</p>
                            </div>
                        ) : error ? (
                            <div className="store-message store-error">
                                <p>{error}</p>

                                <button
                                    type="button"
                                    onClick={loadGames}
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : games.length === 0 ? (
                            <div className="store-empty">
                                <div className="store-empty-icon">⌕</div>

                                <h3>No games match your filters</h3>

                                <p>
                                    Try adjusting your search query, price range,
                                    or genre selection.
                                </p>

                                <button
                                    type="button"
                                    className="store-primary-button"
                                    onClick={clearFilters}
                                >
                                    Clear all filters
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="store-game-grid">

                                    {games.map((game) => (
                                        <article
                                            className="store-game-card"
                                            key={game.id}
                                            onClick={() => goToGame(game.slug)}
                                        >
                                            <div className="store-game-image">
                                                <img
                                                    src={
                                                        game.cover_image ||
                                                        "/images/game-placeholder.png"
                                                    }
                                                    alt={game.title}
                                                    loading="lazy"
                                                />

                                                {Number(game.discount_percentage) > 0 && (
                                                    <span className="store-discount">
                                                        -{game.discount_percentage}%
                                                    </span>
                                                )}
                                            </div>

                                            <div className="store-game-info">
                                                <div className="store-game-category">
                                                    {game.category}
                                                </div>

                                                <h3>{game.title}</h3>

                                                <p className="store-game-description">
                                                    {game.short_description}
                                                </p>

                                                <div className="store-game-genres">
                                                    {(game.genres || []).slice(0, 3).map(
                                                        (genre, index) => (
                                                            <span key={`${genre}-${index}`}>
                                                                {genre}
                                                            </span>
                                                        )
                                                    )}
                                                </div>

                                                <div className="store-game-bottom">
                                                    <div className="store-game-price">
                                                        {Number(game.discount_percentage) > 0 && (
                                                            <del>
                                                                {formatPrice(game.regular_price)}
                                                            </del>
                                                        )}

                                                        <strong>
                                                            {formatPrice(
                                                                getDiscountedPrice(game)
                                                            )}
                                                        </strong>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            goToGame(game.slug);
                                                        }}
                                                    >
                                                        View Game
                                                    </button>
                                                </div>
                                            </div>
                                        </article>
                                    ))}

                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="store-pagination">

                                        <button
                                            type="button"
                                            disabled={!previousPage}
                                            onClick={() =>
                                                setPage((current) => current - 1)
                                            }
                                        >
                                            ← Previous
                                        </button>

                                        <span>
                                            Page {page} of {totalPages}
                                        </span>

                                        <button
                                            type="button"
                                            disabled={!nextPage}
                                            onClick={() =>
                                                setPage((current) => current + 1)
                                            }
                                        >
                                            Next →
                                        </button>

                                    </div>
                                )}
                            </>
                        )}

                    </section>
                </div>

            </main>
        </div>
    );
};

export default Store;
