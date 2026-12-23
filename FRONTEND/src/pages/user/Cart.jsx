
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import CustomerNavbar from "../../components/customer/CustomerNavbar";

import {
    getCart,
    removeFromCart,
    addToWishlist,
} from "../../services/cartApi";

import "./Cart.css";

const formatPrice = (value) => {
    return `$${Number(value || 0).toFixed(2)}`;
};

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

    if (
        imageUrl.startsWith("http://") ||
        imageUrl.startsWith("https://")
    ) {
        return imageUrl;
    }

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

const getErrorMessage = (error) => {
    return error.response?.data?.message || "Something went wrong. Please try again.";
};

function Cart() {
    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [statusMessage, setStatusMessage] = useState("");

    const loadCart = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getCart();
            setCart(response.data.cart);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCart();
    }, [loadCart]);

    const items = cart?.items || [];

    const handleRemove = async () => {
        if (!selectedItem) return;

        try {
            setActionLoading(true);
            const response = await removeFromCart(selectedItem.id);

            setCart(response.data.cart);
            setSelectedItem(null);
            setStatusMessage("Game removed from your cart.");
        } catch (err) {
            setStatusMessage(getErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    const handleSaveToWishlist = async (item) => {
        try {
            setActionLoading(true);

            await addToWishlist(item.game.id);

            const response = await removeFromCart(item.id);
            setCart(response.data.cart);

            setStatusMessage("Game saved to your wishlist.");
        } catch (err) {
            setStatusMessage(getErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    const subtotal = Number(cart?.subtotal || 0);
    const discount = Number(cart?.total_discount || 0);
    const finalTotal = Number(cart?.final_total || 0);

    return (
        <div className="stam-cart-page">
            <CustomerNavbar />

            <main className="stam-cart-main">
                <div className="stam-cart-heading">
                    <div>
                        <h1>Shopping Cart</h1>
                        <p>
                            {items.length} selected {items.length === 1 ? "game" : "games"} in your cart
                        </p>
                    </div>
                </div>

                {statusMessage && (
                    <div className="cart-status-message" role="status">
                        {statusMessage}
                        <button onClick={() => setStatusMessage("")} aria-label="Close message">
                            ×
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="cart-loading">
                        <div className="cart-spinner"></div>
                        <p>Loading your cart...</p>
                    </div>
                ) : error ? (
                    <div className="cart-error">
                        <h3>Unable to load cart</h3>
                        <p>{error}</p>
                        <button onClick={loadCart}>Try Again</button>
                    </div>
                ) : items.length === 0 ? (
                    <section className="cart-empty-state">
                        <div className="cart-empty-icon">🛒</div>
                        <h2>Your shopping cart is empty</h2>
                        <p>
                            You haven’t added any digital titles yet.
                            Explore the STAM catalog to discover new releases and seasonal offers.
                        </p>
                        <Link to="/store" className="cart-primary-button">
                            Browse Games
                        </Link>
                    </section>
                ) : (
                    <div className="cart-layout">
                        <section className="cart-items-section">
                            {items.map((item) => {
                                const game = item.game;
                                const image = getImage(game);

                                return (
                                    <article className="cart-game-card" key={item.id}>
                                        <div className="cart-game-image">
                                            {image ? (
                                                <img src={image} alt={game.title} />
                                            ) : (
                                                <div className="cart-image-placeholder">
                                                    GAME
                                                </div>
                                            )}
                                        </div>

                                        <div className="cart-game-info">
                                            <div className="cart-game-top">
                                                <div>
                                                    <h3>{game.title}</h3>
                                                    <p className="cart-game-genres">
                                                        {getGenres(game)}
                                                    </p>
                                                    {game.developer && (
                                                        <p className="cart-game-developer">
                                                            By {game.developer}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="cart-game-price">
                                                    {Number(game.discount_percentage) > 0 && (
                                                        <span className="cart-discount-badge">
                                                            -{game.discount_percentage}%
                                                        </span>
                                                    )}

                                                    {Number(game.discount_percentage) > 0 && (
                                                        <del>{formatPrice(game.regular_price)}</del>
                                                    )}

                                                    <strong>
                                                        {formatPrice(game.discounted_price)}
                                                    </strong>
                                                </div>
                                            </div>

                                            <div className="cart-game-actions">

                                                {game.slug && (
                                                    <Link
                                                        to={`/store/${game.slug}`}
                                                        className="cart-view-game-action"
                                                    >
                                                        View Game
                                                    </Link>
                                                )}

                                                <button
                                                    className="cart-text-action"
                                                    onClick={() => handleSaveToWishlist(item)}
                                                    disabled={actionLoading}
                                                >
                                                    ♡ Save to Wishlist
                                                </button>

                                                <button
                                                    className="cart-remove-action"
                                                    onClick={() => setSelectedItem(item)}
                                                    disabled={actionLoading}
                                                >
                                                    Remove
                                                </button>

                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </section>

                        <aside className="cart-summary">
                            <h2>Order Summary</h2>

                            <div className="cart-summary-row">
                                <span>Subtotal</span>
                                <strong>{formatPrice(subtotal)}</strong>
                            </div>

                            <div className="cart-summary-row cart-discount-row">
                                <span>Total discount</span>
                                <strong>-{formatPrice(discount)}</strong>
                            </div>

                            <div className="cart-summary-total">
                                <span>Final total</span>
                                <strong>{formatPrice(finalTotal)}</strong>
                            </div>

                            <button
                                className="cart-checkout-button"
                                type="button"
                                disabled
                                title="Checkout will be available after order and payment APIs are implemented."
                            >
                                Checkout
                            </button>

                            <p className="cart-checkout-note">
                                Checkout will be available soon.
                            </p>

                            <Link to="/store" className="cart-continue-button">
                                Continue Shopping
                            </Link>
                        </aside>
                    </div>
                )}
            </main>

            <footer className="stam-cart-footer">
                <p>© 2026 STAM Digital Marketplace.</p>
                <div>
                    <Link to="/about">About STAM</Link>
                    <Link to="/contact">Contact</Link>
                    <Link to="/privacy">Privacy Policy</Link>
                    <Link to="/terms">Terms and Conditions</Link>
                </div>
            </footer>

            {selectedItem && (
                <div
                    className="cart-modal-backdrop"
                    onClick={() => !actionLoading && setSelectedItem(null)}
                >
                    <div
                        className="cart-confirm-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="cart-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            className="cart-modal-close"
                            onClick={() => setSelectedItem(null)}
                            disabled={actionLoading}
                            aria-label="Close"
                        >
                            ×
                        </button>

                        <div className="cart-modal-icon">⌫</div>
                        <h2 id="cart-modal-title">Remove from cart?</h2>
                        <p>
                            Are you sure you want to remove this game from your shopping cart?
                        </p>

                        <div className="cart-modal-actions">
                            <button
                                className="cart-modal-cancel"
                                onClick={() => setSelectedItem(null)}
                                disabled={actionLoading}
                            >
                                Cancel
                            </button>

                            <button
                                className="cart-modal-remove"
                                onClick={handleRemove}
                                disabled={actionLoading}
                            >
                                {actionLoading ? "Removing..." : "Remove Item"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Cart;
