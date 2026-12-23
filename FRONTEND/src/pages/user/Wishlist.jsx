
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import CustomerNavbar from "../../components/customer/CustomerNavbar";

import {
    getWishlist,
    removeFromWishlist,
    moveWishlistToCart,
} from "../../services/cartApi";

import "./Wishlist.css";

const formatPrice = (value) => `$${Number(value || 0).toFixed(2)}`;

const getImage = (game) => {
    const image =
        game?.cover_image ||
        game?.cover_image_url ||
        game?.image ||
        game?.banner_image;

    if (!image) return "";

    let imageUrl = typeof image === "string"
        ? image
        : image.url || "";

    if (!imageUrl) return "";

    // Already an absolute URL
    if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
        return imageUrl;
    }

    // Convert Django relative media path to absolute URL
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

    return new URL(
        imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`,
        apiBaseUrl
    ).href;
};

const getGenres = (game) => {
    if (Array.isArray(game?.genres)) {
        return game.genres
            .map((genre) => typeof genre === "string" ? genre : genre.name)
            .filter(Boolean)
            .join(" • ");
    }

    return game?.category?.name || "";
};

function Wishlist() {
    const [wishlist, setWishlist] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyItem, setBusyItem] = useState(null);
    const [message, setMessage] = useState("");

    const loadWishlist = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getWishlist();
            setWishlist(response.data.wishlist);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your wishlist. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadWishlist();
    }, [loadWishlist]);

    const items = wishlist?.items || [];

    const handleRemove = async (item) => {
        try {
            setBusyItem(item.id);
            setMessage("");

            const response = await removeFromWishlist(item.id);

            setWishlist(response.data.wishlist);
            setMessage("Game removed from your wishlist.");
        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Unable to remove this game."
            );
        } finally {
            setBusyItem(null);
        }
    };

    const handleMoveToCart = async (item) => {
        try {
            setBusyItem(item.id);
            setMessage("");

            const response = await moveWishlistToCart(item.id);

            setWishlist(response.data.wishlist);
            setMessage("Game successfully moved to your cart.");
        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Unable to move this game to your cart."
            );
        } finally {
            setBusyItem(null);
        }
    };

    return (
        <div className="stam-wishlist-page">
            <CustomerNavbar />

            <main className="stam-wishlist-main">
                <section className="wishlist-heading">
                    <div>
                        <span className="wishlist-eyebrow">YOUR COLLECTION</span>
                        <h1>My Wishlist <span>♡</span></h1>
                        <p>
                            Keep track of the games you love.
                            Your next adventure is just a click away.
                        </p>
                    </div>

                    <div className="wishlist-count">
                        <span>{items.length}</span>
                        <small>{items.length === 1 ? "GAME SAVED" : "GAMES SAVED"}</small>
                    </div>
                </section>

                {message && (
                    <div className="wishlist-message" role="status">
                        {message}
                        <button onClick={() => setMessage("")} aria-label="Close">
                            ×
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="wishlist-loading">
                        <div className="wishlist-spinner"></div>
                        <p>Loading your wishlist...</p>
                    </div>
                ) : error ? (
                    <div className="wishlist-error">
                        <h3>Something went wrong</h3>
                        <p>{error}</p>
                        <button onClick={loadWishlist}>Try Again</button>
                    </div>
                ) : items.length === 0 ? (
                    <section className="wishlist-empty">
                        <div className="wishlist-empty-icon">♡</div>
                        <h2>Your wishlist is waiting</h2>
                        <p>
                            You haven't saved any games yet.
                            Explore the STAM store and save the games
                            you want to play next.
                        </p>
                        <Link to="/store" className="wishlist-browse-button">
                            Explore Games
                        </Link>
                    </section>
                ) : (
                    <>
                        <div className="wishlist-toolbar">
                            <div>
                                <h2>Saved Games</h2>
                                <p>Your personal gaming wishlist</p>
                            </div>

                            <Link to="/store" className="wishlist-explore-link">
                                + Discover more games
                            </Link>
                        </div>

                        <section className="wishlist-grid">
                            {items.map((item) => {
                                const game = item.game;
                                const image = getImage(game);
                                const busy = busyItem === item.id;

                                return (
                                    <article className="wishlist-card" key={item.id}>
                                        <div className="wishlist-card-image">
                                            {image ? (
                                                <img src={image} alt={game.title} />
                                            ) : (
                                                <div className="wishlist-image-placeholder">
                                                    STAM
                                                </div>
                                            )}

                                            {Number(game.discount_percentage) > 0 && (
                                                <span className="wishlist-discount">
                                                    -{game.discount_percentage}%
                                                </span>
                                            )}

                                            <button
                                                className="wishlist-heart"
                                                title="Remove from wishlist"
                                                aria-label="Remove from wishlist"
                                                onClick={() => handleRemove(item)}
                                                disabled={busy}
                                            >
                                                ♥
                                            </button>
                                        </div>

                                        <div className="wishlist-card-content">
                                            <div className="wishlist-card-info">
                                                <h3>{game.title}</h3>
                                                <p className="wishlist-game-genre">
                                                    {getGenres(game) || "Digital Game"}
                                                </p>
                                                {game.developer && (
                                                    <p className="wishlist-developer">
                                                        {game.developer}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="wishlist-card-price">
                                                {Number(game.discount_percentage) > 0 && (
                                                    <del>{formatPrice(game.regular_price)}</del>
                                                )}
                                                <strong>
                                                    {formatPrice(game.discounted_price)}
                                                </strong>
                                            </div>

                                            <div className="wishlist-card-actions">
                                                <button
                                                    className="wishlist-move-button"
                                                    onClick={() => handleMoveToCart(item)}
                                                    disabled={busy}
                                                >
                                                    {busy ? "Please wait..." : "🛒 Move to Cart"}
                                                </button>

                                                {game.slug ? (
                                                    <Link
                                                        to={`/store/${game.slug}`}
                                                        className="wishlist-view-button"
                                                    >
                                                        View Game
                                                    </Link>
                                                ) : (
                                                    <button
                                                        className="wishlist-view-button"
                                                        disabled
                                                    >
                                                        View Game
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </section>
                    </>
                )}
            </main>

            <footer className="stam-wishlist-footer">
                <p>© 2026 STAM Digital Marketplace.</p>
                <div>
                    <Link to="/store">Store</Link>
                    <Link to="/cart">Shopping Cart</Link>
                    <Link to="/about">About STAM</Link>
                    <Link to="/contact">Contact</Link>
                </div>
            </footer>
        </div>
    );
}

export default Wishlist;
