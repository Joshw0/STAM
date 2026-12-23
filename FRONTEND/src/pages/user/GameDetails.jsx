import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import CustomerNavbar from "../../components/customer/CustomerNavbar";

// Store APIs
import {
    getGameDetails,
    getSimilarGames,
    getGameReviews,
} from "../../services/storeApi";

// Cart and Wishlist APIs
import {
    addToCart,
    addToWishlist,
} from "../../services/cartApi";

import "./GameDetails.css";

/* =========================================
   HELPER FUNCTIONS
========================================= */

const formatPrice = (price) => {
    if (price === null || price === undefined) return "0.00";
    return Number(price).toFixed(2);
};

const getImageUrl = (image) => {
    if (!image) return "";

    if (typeof image === "string") return image;

    return image.url || "";
};

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

const getReviewArray = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.reviews)) return data.reviews;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.results?.reviews)) return data.results.reviews;

    return [];
};

const getCategoryName = (category) => {
    if (!category) return "";

    return typeof category === "object"
        ? category.name || ""
        : category;
};

const getItemName = (item) => {
    if (!item) return "";

    return typeof item === "object"
        ? item.name || ""
        : item;
};


/* =========================================
   STAR RATING
========================================= */

const StarRating = ({ rating = 0, showNumber = false }) => {
    const roundedRating = Math.round(Number(rating));

    return (
        <div className="gd-star-rating">
            <div className="gd-stars">
                {[1, 2, 3, 4, 5].map((star) => (
                    <span
                        key={star}
                        className={
                            star <= roundedRating
                                ? "gd-star active"
                                : "gd-star"
                        }
                    >
                        ★
                    </span>
                ))}
            </div>

            {showNumber && (
                <strong>{Number(rating || 0).toFixed(1)}</strong>
            )}
        </div>
    );
};


/* =========================================
   MAIN COMPONENT
========================================= */

const GameDetails = () => {
    const { slug } = useParams();
    const navigate = useNavigate();

    const [game, setGame] = useState(null);
    const [similarGames, setSimilarGames] = useState([]);
    const [reviews, setReviews] = useState([]);

    const [reviewStats, setReviewStats] = useState({
        average_rating: 0,
        total_reviews: 0,
        rating_distribution: {},
    });

    const [selectedImage, setSelectedImage] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [reviewsLoading, setReviewsLoading] = useState(true);

    const [cartLoading, setCartLoading] = useState(false);
    const [wishlistLoading, setWishlistLoading] = useState(false);
    const [purchaseMessage, setPurchaseMessage] = useState("");


    /* =========================================
       CART + WISHLIST ACTIONS
    ========================================= */

    const handleAddToCart = async () => {
        try {
            setCartLoading(true);
            setPurchaseMessage("");

            await addToCart(game.id);

            navigate("/cart");
        } catch (error) {
            setPurchaseMessage(
                error.response?.data?.message || "Unable to add game to cart."
            );
        } finally {
            setCartLoading(false);
        }
    };

    const handleAddToWishlist = async () => {
        try {
            setWishlistLoading(true);
            setPurchaseMessage("");

            await addToWishlist(game.id);

            navigate("/wishlist");
        } catch (error) {
            setPurchaseMessage(
                error.response?.data?.message || "Unable to add game to wishlist."
            );
        } finally {
            setWishlistLoading(false);
        }
    };


    /* =========================================
       FETCH GAME DETAILS
    ========================================= */

    useEffect(() => {
        let isMounted = true;

        const fetchGameDetails = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getGameDetails(slug);

                const gameData =
                    response.data?.game || response.data;

                if (!gameData?.slug) {
                    throw new Error("Game details not found.");
                }

                if (!isMounted) return;

                setGame(gameData);

                const [similarResult] = await Promise.allSettled([
                    getSimilarGames(slug),
                ]);

                if (
                    isMounted &&
                    similarResult.status === "fulfilled"
                ) {
                    const similarData =
                        similarResult.value.data?.games ||
                        similarResult.value.data?.results ||
                        [];

                    setSimilarGames(
                        Array.isArray(similarData)
                            ? similarData
                            : []
                    );
                }

            } catch (err) {
                console.error("Game details error:", err);

                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load game details."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchGameDetails();

        return () => {
            isMounted = false;
        };
    }, [slug]);


    /* =========================================
       FETCH CUSTOMER REVIEWS
    ========================================= */

    useEffect(() => {
        let isMounted = true;

        const fetchReviews = async () => {
            try {
                setReviewsLoading(true);

                const response = await getGameReviews(slug);

                const data = response.data || {};

                const reviewList = getReviewArray(data);

                if (!isMounted) return;

                setReviews(reviewList);

                setReviewStats({
                    average_rating:
                        Number(
                            data.average_rating ??
                            data.average_rating_value ??
                            data.rating_average ??
                            0
                        ),

                    total_reviews:
                        Number(
                            data.total_reviews ??
                            data.total_ratings ??
                            data.count ??
                            reviewList.length
                        ),

                    rating_distribution:
                        data.rating_distribution || {},
                });

            } catch (err) {
                console.error("Unable to load reviews:", err);

                if (isMounted) {
                    setReviews([]);
                    setReviewStats({
                        average_rating: 0,
                        total_reviews: 0,
                        rating_distribution: {},
                    });
                }
            } finally {
                if (isMounted) {
                    setReviewsLoading(false);
                }
            }
        };

        fetchReviews();

        return () => {
            isMounted = false;
        };
    }, [slug]);


    /* =========================================
       GAME IMAGES
    ========================================= */

    const galleryImages = useMemo(() => {
        if (!game) return [];

        return [
            game.banner_image,
            game.cover_image,
            ...(game.gallery_images || []).map(
                (item) => item.image
            ),
        ]
            .map(getImageUrl)
            .filter(Boolean)
            .filter(
                (image, index, array) =>
                    array.indexOf(image) === index
            );
    }, [game]);


    const handlePreviousImage = () => {
        setSelectedImage((current) =>
            current === 0
                ? galleryImages.length - 1
                : current - 1
        );
    };

    const handleNextImage = () => {
        setSelectedImage((current) =>
            current === galleryImages.length - 1
                ? 0
                : current + 1
        );
    };


    /* =========================================
       RATING DISTRIBUTION
    ========================================= */

    const getRatingCount = (star) => {
        const distribution = reviewStats.rating_distribution || {};

        const value =
            distribution[star] ??
            distribution[String(star)] ??
            distribution[`${star}_star`] ??
            0;

        if (typeof value === "object" && value !== null) {
            return Number(value.count || value.total || 0);
        }

        return Number(value || 0);
    };

    const getRatingPercentage = (star) => {
        const distribution = reviewStats.rating_distribution || {};
        const value = distribution[star] ?? distribution[String(star)];

        if (typeof value === "object" && value !== null) {
            if (value.percentage !== undefined) {
                return Number(value.percentage);
            }

            const count = Number(value.count || value.total || 0);

            return reviewStats.total_reviews
                ? (count / reviewStats.total_reviews) * 100
                : 0;
        }

        const numericValue = Number(value || 0);

        // Supports APIs that return percentages directly.
        if (numericValue > 0 && numericValue <= 100) {
            const total = Object.values(distribution).reduce(
                (sum, item) => {
                    const amount =
                        typeof item === "object"
                            ? Number(item.count || item.total || 0)
                            : Number(item || 0);

                    return sum + amount;
                },
                0
            );

            if (total === 100) return numericValue;
        }

        return reviewStats.total_reviews
            ? (numericValue / reviewStats.total_reviews) * 100
            : 0;
    };


    /* =========================================
       LOADING / ERROR
    ========================================= */

    if (loading) {
        return (
            <div className="game-details-page">
                <CustomerNavbar />

                <div className="game-details-loading">
                    <div className="game-details-spinner"></div>
                    <p>Loading game details...</p>
                </div>
            </div>
        );
    }

    if (error || !game) {
        return (
            <div className="game-details-page">
                <CustomerNavbar />

                <div className="game-details-error">
                    <h2>Game Not Available</h2>
                    <p>{error || "This game could not be found."}</p>

                    <Link to="/store" className="game-back-button">
                        Back to Store
                    </Link>
                </div>
            </div>
        );
    }


    /* =========================================
       GAME DATA
    ========================================= */

    const categoryName = getCategoryName(game.category);

    const genres = game.genres || [];
    const platforms = game.platforms || [];

    const discountPercentage =
        Number(game.discount_percentage || 0);

    const discountedPrice =
        game.discounted_price ??
        (
            Number(game.regular_price || 0) *
            (1 - discountPercentage / 100)
        );

    const averageRating =
        Number(reviewStats.average_rating || 0);

    const totalReviews =
        Number(reviewStats.total_reviews || 0);

    const keyFeatures = Array.isArray(game.key_features)
        ? game.key_features
        : [];

    const mainImage = galleryImages[selectedImage] || "";

    const purchaseImage =
        getImageUrl(game.cover_image) ||
        getImageUrl(game.banner_image);


    /* =========================================
       REQUIREMENTS
    ========================================= */

    const renderRequirements = (requirements) => {
        if (!requirements) {
            return (
                <p className="gd-requirements-empty">
                    Not available yet.
                </p>
            );
        }

        if (typeof requirements === "object") {
            return (
                <div className="gd-requirements-content">
                    {Object.entries(requirements).map(
                        ([key, value]) => (
                            <div
                                className="gd-requirement-item"
                                key={key}
                            >
                                <span>
                                    {key.replaceAll("_", " ")}
                                </span>

                                <strong>{String(value)}</strong>
                            </div>
                        )
                    )}
                </div>
            );
        }

        return (
            <p className="gd-requirements-text">
                {requirements}
            </p>
        );
    };


    /* =========================================
       REVIEW CARD
    ========================================= */

    const renderReview = (review) => {
        const username =
            review.username ||
            review.user?.username ||
            "STAM Player";

        return (
            <article
                className="gd-review-card"
                key={review.id}
            >
                <div className="gd-review-top">

                    <div className="gd-review-user">
                        <div className="gd-review-avatar">
                            {username.charAt(0).toUpperCase()}
                        </div>

                        <div>
                            <h4>{username}</h4>

                            <span>
                                {review.hours_played
                                    ? `${review.hours_played} hrs on record`
                                    : "STAM Player"}
                            </span>
                        </div>
                    </div>

                    <div className="gd-review-rating">
                        <StarRating rating={review.rating} />
                        <strong>
                            {Number(review.rating || 0).toFixed(1)}
                        </strong>
                    </div>

                </div>

                {review.title && (
                    <h3 className="gd-review-title">
                        {review.title}
                    </h3>
                )}

                <p className="gd-review-comment">
                    {review.comment}
                </p>

                <div className="gd-review-footer">
                    <span>
                        Posted {formatDate(review.created_at)}
                    </span>

                    {review.verified_purchase && (
                        <span className="gd-verified-badge">
                            <span>✓</span>
                            Verified Purchase
                        </span>
                    )}
                </div>
            </article>
        );
    };


    /* =========================================
       MAIN UI
    ========================================= */

    return (
        <div className="game-details-page">

            <CustomerNavbar />

            <main className="game-details-container">

                {/* BREADCRUMB */}

                <div className="gd-breadcrumb">
                    <Link to="/">Home</Link>
                    <span>›</span>

                    <Link to="/store">Store</Link>
                    <span>›</span>

                    {categoryName && (
                        <>
                            <span>{categoryName}</span>
                            <span>›</span>
                        </>
                    )}

                    <span className="gd-breadcrumb-current">
                        {game.title}
                    </span>
                </div>


                {/* GAME HEADER */}

                <section className="gd-header">

                    <div className="gd-tags">
                        {categoryName && (
                            <span className="gd-tag">
                                {categoryName}
                            </span>
                        )}

                        {genres.map((genre, index) => (
                            <span
                                className="gd-tag"
                                key={`${getItemName(genre)}-${index}`}
                            >
                                {getItemName(genre)}
                            </span>
                        ))}
                    </div>

                    <h1>{game.title}</h1>

                    <div className="gd-meta">
                        <div>
                            <span>Developer</span>
                            <strong>
                                {game.developer || "Not available"}
                            </strong>
                        </div>

                        <div>
                            <span>Publisher</span>
                            <strong>
                                {game.publisher || "Not available"}
                            </strong>
                        </div>

                        <div>
                            <span>Release Date</span>
                            <strong>
                                {formatDate(game.release_date)}
                            </strong>
                        </div>
                    </div>

                    <div className="gd-header-rating">
                        <StarRating
                            rating={averageRating}
                            showNumber
                        />

                        <span>
                            ({totalReviews.toLocaleString("en-IN")} reviews)
                        </span>

                        <a href="#customer-reviews">
                            Read player reviews
                        </a>
                    </div>

                </section>


                {/* GAME GALLERY */}

                <section className="gd-gallery-section">

                    <div className="gd-gallery-main">

                        {mainImage ? (
                            <img
                                src={mainImage}
                                alt={game.title}
                            />
                        ) : (
                            <div className="gd-image-placeholder">
                                No game image available
                            </div>
                        )}

                        {galleryImages.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    className="gd-gallery-arrow previous"
                                    onClick={handlePreviousImage}
                                    aria-label="Previous image"
                                >
                                    ‹
                                </button>

                                <button
                                    type="button"
                                    className="gd-gallery-arrow next"
                                    onClick={handleNextImage}
                                    aria-label="Next image"
                                >
                                    ›
                                </button>
                            </>
                        )}

                    </div>

                    {galleryImages.length > 1 && (
                        <div className="gd-gallery-thumbnails">
                            {galleryImages.map((image, index) => (
                                <button
                                    type="button"
                                    key={`${image}-${index}`}
                                    className={
                                        selectedImage === index
                                            ? "active"
                                            : ""
                                    }
                                    aria-label={`Show image ${index + 1}`}
                                    aria-current={
                                        selectedImage === index
                                            ? "true"
                                            : undefined
                                    }
                                    onClick={() => setSelectedImage(index)}
                                >
                                    <img
                                        src={image}
                                        alt={`${game.title} ${index + 1}`}
                                        loading="lazy"
                                    />
                                </button>
                            ))}
                        </div>
                    )}

                </section>


                {/* MAIN CONTENT + PURCHASE PANEL */}

                <div className="gd-details-layout">

                    <div className="gd-main-content">

                        {/* ABOUT */}

                        <section className="gd-section">
                            <h2>About This Game</h2>

                            <p className="gd-description">
                                {game.full_description ||
                                    game.short_description ||
                                    "Description is not available yet."}
                            </p>
                        </section>


                        {/* KEY FEATURES */}

                        {keyFeatures.length > 0 && (
                            <section className="gd-section">
                                <h2>Key Features</h2>

                                <div className="gd-features-grid">
                                    {keyFeatures.map((feature, index) => (
                                        <div
                                            className="gd-feature-item"
                                            key={index}
                                        >
                                            <span>✦</span>
                                            {typeof feature === "object"
                                                ? feature.name || feature.title
                                                : feature}
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}


                        {/* PLATFORMS */}

                        <section className="gd-section">
                            <h2>Supported Platforms</h2>

                            <div className="gd-platforms">
                                {platforms.length > 0 ? (
                                    platforms.map((platform, index) => (
                                        <span key={index}>
                                            ▣ {getItemName(platform)}
                                        </span>
                                    ))
                                ) : (
                                    <p>
                                        Platform information unavailable.
                                    </p>
                                )}
                            </div>
                        </section>


                        {/* SYSTEM REQUIREMENTS */}

                        <section className="gd-section">
                            <h2>System Requirements</h2>

                            <div className="gd-requirements-grid">

                                <div className="gd-requirements-card">
                                    <h3>Minimum</h3>

                                    {renderRequirements(
                                        game.minimum_requirements
                                    )}
                                </div>

                                <div className="gd-requirements-card">
                                    <h3>Recommended</h3>

                                    {renderRequirements(
                                        game.recommended_requirements
                                    )}
                                </div>

                            </div>
                        </section>

                    </div>


                    {/* PURCHASE PANEL */}

                    <aside className="gd-purchase-card">

                        <div className="gd-purchase-image">
                            {purchaseImage ? (
                                <img
                                    src={purchaseImage}
                                    alt={game.title}
                                />
                            ) : (
                                <div className="gd-image-placeholder">
                                    No image available
                                </div>
                            )}
                        </div>

                        <div className="gd-availability">
                            <span></span>
                            Available Now
                        </div>

                        <p className="gd-digital-key">
                            Instant Digital Key
                        </p>

                        <h3>Standard Edition</h3>

                        <div className="gd-price">

                            {discountPercentage > 0 && (
                                <span className="gd-discount">
                                    -{discountPercentage}%
                                </span>
                            )}

                            <div>
                                {discountPercentage > 0 && (
                                    <del>
                                        ${formatPrice(game.regular_price)}
                                    </del>
                                )}

                                <strong>
                                    ${formatPrice(discountedPrice)}
                                </strong>
                            </div>

                        </div>

                        {purchaseMessage && (
                            <p className="gd-purchase-message" role="alert">
                                {purchaseMessage}
                            </p>
                        )}

                        <button
                            type="button"
                            className="gd-cart-button"
                            onClick={handleAddToCart}
                            disabled={cartLoading}
                        >
                            🛒 {cartLoading ? "Adding..." : "Add to Cart"}
                        </button>

                        <button
                            type="button"
                            className="gd-buy-button"
                            disabled
                            title="Checkout will be available after payment integration"
                        >
                            ⚡ Buy Now
                        </button>

                        <button
                            type="button"
                            className="gd-wishlist-button"
                            onClick={handleAddToWishlist}
                            disabled={wishlistLoading}
                        >
                            ♡ {wishlistLoading ? "Adding..." : "Add to Wishlist"}
                        </button>

                        <div className="gd-purchase-divider"></div>

                        <div className="gd-game-information">
                            <div>
                                <span>Developer</span>
                                <strong>
                                    {game.developer || "Not available"}
                                </strong>
                            </div>

                            <div>
                                <span>Publisher</span>
                                <strong>
                                    {game.publisher || "Not available"}
                                </strong>
                            </div>

                            <div>
                                <span>Release Date</span>
                                <strong>
                                    {formatDate(game.release_date)}
                                </strong>
                            </div>

                            {game.languages && (
                                <div>
                                    <span>Languages</span>
                                    <strong>{game.languages}</strong>
                                </div>
                            )}
                        </div>

                    </aside>

                </div>


                {/* CUSTOMER REVIEWS */}

                <section
                    className="gd-reviews-section"
                    id="customer-reviews"
                >

                    <div className="gd-reviews-heading">
                        <div>
                            <h2>Customer Reviews</h2>
                            <p>
                                Verified STAM player ratings and impressions.
                            </p>
                        </div>

                        <span>
                            {totalReviews.toLocaleString("en-IN")} total ratings
                        </span>
                    </div>


                    {reviewsLoading ? (
                        <div className="gd-reviews-loading">
                            Loading customer reviews...
                        </div>
                    ) : (
                        <>
                            <div className="gd-review-summary">

                                <div className="gd-average-rating">
                                    <strong>
                                        {averageRating.toFixed(1)}
                                    </strong>

                                    <StarRating rating={averageRating} />

                                    <span>
                                        out of 5
                                    </span>
                                </div>


                                <div className="gd-rating-distribution">

                                    {[5, 4, 3, 2, 1].map((star) => {
                                        const percentage =
                                            getRatingPercentage(star);

                                        return (
                                            <div
                                                className="gd-rating-row"
                                                key={star}
                                            >
                                                <span>{star} ★</span>

                                                <div className="gd-rating-track">
                                                    <div
                                                        className="gd-rating-fill"
                                                        style={{
                                                            width: `${Math.min(
                                                                100,
                                                                Math.max(0, percentage)
                                                            )}%`,
                                                        }}
                                                    ></div>
                                                </div>

                                                <span>
                                                    {Math.round(percentage)}%
                                                </span>
                                            </div>
                                        );
                                    })}

                                </div>

                            </div>


                            <div className="gd-review-list">

                                {reviews.length > 0 ? (
                                    reviews.map(renderReview)
                                ) : (
                                    <div className="gd-no-reviews">
                                        <h3>No reviews yet</h3>
                                        <p>
                                            Be the first to share your experience
                                            with this game.
                                        </p>
                                    </div>
                                )}

                            </div>
                        </>
                    )}

                </section>


                {/* SIMILAR GAMES */}

                {similarGames.length > 0 && (
                    <section className="gd-similar-section">

                        <div className="gd-similar-heading">
                            <h2>Similar Games</h2>

                            <Link to="/store">
                                Browse All →
                            </Link>
                        </div>

                        <div className="gd-similar-grid">

                            {similarGames.map((similarGame) => {
                                const similarImage = getImageUrl(
                                    similarGame.cover_image
                                );

                                return (
                                    <Link
                                        to={`/store/${similarGame.slug}`}
                                        className="gd-similar-card"
                                        key={
                                            similarGame.id ||
                                            similarGame.slug
                                        }
                                    >

                                        <div className="gd-similar-image">
                                            {similarImage ? (
                                                <img
                                                    src={similarImage}
                                                    alt={similarGame.title}
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="gd-image-placeholder">
                                                    No image
                                                </div>
                                            )}

                                            {Number(
                                                similarGame.discount_percentage || 0
                                            ) > 0 && (
                                                <span>
                                                    -{similarGame.discount_percentage}%
                                                </span>
                                            )}
                                        </div>

                                        <div className="gd-similar-info">
                                            <h3>{similarGame.title}</h3>

                                            <p>
                                                {getCategoryName(
                                                    similarGame.category
                                                )}
                                            </p>

                                            <strong>
                                                ${formatPrice(
                                                    similarGame.discounted_price ??
                                                    similarGame.regular_price
                                                )}
                                            </strong>
                                        </div>

                                    </Link>
                                );
                            })}

                        </div>

                    </section>
                )}

            </main>


            {/* FOOTER */}

            <footer className="gd-footer">
                <div className="gd-footer-inner">
                    <span>© 2026 STAM Digital Marketplace.</span>

                    <div>
                        <Link to="/about">About STAM</Link>
                        <Link to="/contact">Contact</Link>
                        <Link to="/privacy">Privacy Policy</Link>
                        <Link to="/terms">Terms and Conditions</Link>
                    </div>
                </div>
            </footer>

        </div>
    );
};


export default GameDetails;