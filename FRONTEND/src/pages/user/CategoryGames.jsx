
import React, { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Search,
    ArrowLeft,
    SlidersHorizontal,
    Gamepad2,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    Loader2,
} from "lucide-react";

import CustomerNavbar from "../../components/customer/CustomerNavbar";
import {
    getStoreCategories,
    getStoreGames,
} from "../../services/storeApi";

import "./CategoryGames.css";

const PAGE_SIZE = 12;

function CategoryGames() {
    const { categorySlug } = useParams();
    const navigate = useNavigate();

    const [category, setCategory] = useState(null);
    const [games, setGames] = useState([]);

    const [search, setSearch] = useState("");
    const [ordering, setOrdering] = useState("newest");

    const [page, setPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch category information
    const fetchCategory = useCallback(async () => {
        try {
            const response = await getStoreCategories();

            const categories = response.data.categories || [];

            const selectedCategory = categories.find(
                (item) => item.slug === categorySlug
            );

            if (!selectedCategory) {
                setCategory(null);
                setError("Category not found.");
                return;
            }

            setCategory(selectedCategory);
            setError("");
        } catch (err) {
            console.error("Category fetch error:", err);
            setError("Unable to load category details.");
        }
    }, [categorySlug]);

    // Fetch category games
    const fetchGames = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                category: categorySlug,
                page,
                page_size: PAGE_SIZE,
                ordering,
            };

            if (search.trim()) {
                params.search = search.trim();
            }

            const response = await getStoreGames(params);

            const data = response.data;

            setGames(data.results?.games || []);
            setTotalCount(data.count || 0);
        } catch (err) {
            console.error("Category games fetch error:", err);
            setGames([]);
            setTotalCount(0);
            setError("Unable to load games. Please try again.");
        } finally {
            setLoading(false);
        }
    }, [categorySlug, page, ordering, search]);

    useEffect(() => {
        setPage(1);
        setSearch("");
        setOrdering("newest");
        setCategory(null);
        fetchCategory();
    }, [categorySlug, fetchCategory]);

    useEffect(() => {
        fetchGames();
    }, [fetchGames]);

    const totalPages = Math.ceil(totalCount / PAGE_SIZE);

    const handleSearch = (value) => {
        setSearch(value);
        setPage(1);
    };

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2,
        });
    };

    const handleGameClick = (slug) => {
        navigate(`/store/${slug}`);
    };

    return (
        <div className="category-games-page">
            <CustomerNavbar />

            <main className="category-games-container">

                <button
                    className="category-back-btn"
                    onClick={() => navigate("/categories")}
                >
                    <ArrowLeft size={17} />
                    Browse Categories
                </button>

                {/* CATEGORY HEADER */}
                <section className="category-games-hero">

                    {category?.image_url && (
                        <div className="category-hero-image">
                            <img
                                src={category.image_url}
                                alt={category.name}
                            />
                        </div>
                    )}

                    <div className="category-hero-content">
                        <span className="category-hero-label">
                            EXPLORE CATEGORY
                        </span>

                        <h1>
                            {category?.name || "Loading category..."}
                        </h1>

                        <p>
                            {category?.description ||
                                "Explore games from this category."}
                        </p>

                        <div className="category-game-count">
                            <Gamepad2 size={17} />
                            {totalCount} Games Available
                        </div>
                    </div>
                </section>

                {/* SEARCH AND FILTER */}
                <section className="category-games-toolbar">

                    <div className="category-game-search">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search games in this category..."
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                        />
                    </div>

                    <div className="category-game-sort">
                        <SlidersHorizontal size={17} />

                        <select
                            value={ordering}
                            onChange={(e) => {
                                setOrdering(e.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="newest">Newest First</option>
                            <option value="price_low">Price: Low to High</option>
                            <option value="price_high">Price: High to Low</option>
                            <option value="name_asc">Name: A to Z</option>
                            <option value="release_date">Release Date</option>
                        </select>
                    </div>

                </section>

                {/* GAMES */}
                <section className="category-games-section">

                    <div className="category-games-heading">
                        <div>
                            <h2>
                                {category?.name || "Category"} Games
                            </h2>
                            <p>
                                Discover games available in this category.
                            </p>
                        </div>

                        <span>{totalCount} Results</span>
                    </div>

                    {loading ? (
                        <div className="category-games-message">
                            <Loader2 className="category-loading-icon" size={30} />
                            <p>Loading games...</p>
                        </div>
                    ) : error ? (
                        <div className="category-games-message category-error">
                            <AlertCircle size={30} />
                            <p>{error}</p>

                            <button onClick={() => {
                                fetchCategory();
                                fetchGames();
                            }}>
                                Try Again
                            </button>
                        </div>
                    ) : games.length === 0 ? (
                        <div className="category-games-message">
                            <Gamepad2 size={38} />
                            <h3>No Games Found</h3>
                            <p>
                                There are no games matching your search in
                                this category.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="category-games-grid">
                                {games.map((game) => (
                                    <article
                                        className="category-game-card"
                                        key={game.id}
                                        onClick={() => handleGameClick(game.slug)}
                                    >
                                        <div className="category-game-cover">
                                            <img
                                                src={game.cover_image}
                                                alt={game.title}
                                                loading="lazy"
                                            />

                                            {Number(game.discount_percentage) > 0 && (
                                                <span className="category-game-discount">
                                                    -{game.discount_percentage}%
                                                </span>
                                            )}
                                        </div>

                                        <div className="category-game-info">
                                            <h3>{game.title}</h3>

                                            <p className="category-game-developer">
                                                {game.developer}
                                            </p>

                                            <div className="category-game-price">
                                                {Number(game.discount_percentage) > 0 && (
                                                    <del>
                                                        ₹{formatPrice(game.regular_price)}
                                                    </del>
                                                )}

                                                <strong>
                                                    {Number(game.discounted_price) === 0
                                                        ? "Free"
                                                        : `₹${formatPrice(game.discounted_price)}`}
                                                </strong>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>

                            {/* PAGINATION */}
                            {totalPages > 1 && (
                                <div className="category-games-pagination">

                                    <button
                                        disabled={page <= 1}
                                        onClick={() => setPage((prev) => prev - 1)}
                                    >
                                        <ChevronLeft size={18} />
                                        Previous
                                    </button>

                                    <span>
                                        Page {page} of {totalPages}
                                    </span>

                                    <button
                                        disabled={page >= totalPages}
                                        onClick={() => setPage((prev) => prev + 1)}
                                    >
                                        Next
                                        <ChevronRight size={18} />
                                    </button>

                                </div>
                            )}
                        </>
                    )}

                </section>

            </main>
        </div>
    );
}

export default CategoryGames;
