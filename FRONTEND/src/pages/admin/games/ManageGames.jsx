
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getGames,
    getGameFormOptions,
    updateGameVisibility,
    deleteGame,
} from "../../../services/gameService";

import "./ManageGames.css";

function ManageGames() {

    const navigate = useNavigate();

    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [gameStatus, setGameStatus] = useState("");

    const [categories, setCategories] = useState([]);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalGames, setTotalGames] = useState(0);

    const [actionLoading, setActionLoading] = useState(null);

    const loadGames = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getGames({
                search: search.trim(),
                category,
                status: gameStatus,
                page,
            });

            const result = response.data;
            const payload = result.results;

            setGames(payload.games || []);
            setTotalGames(result.count || 0);
            setTotalPages(
                Math.max(1, Math.ceil((result.count || 0) / 10))
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load games."
            );
        } finally {
            setLoading(false);
        }
    }, [search, category, gameStatus, page]);

            const loadCategories = async () => {
                try {
                    const response = await getGameFormOptions();

                    setCategories(
                        response.data.data.categories || []
                    );
                } catch (err) {
                    console.error("Unable to load categories", err);
                }
            };

    useEffect(() => {
        loadCategories();
    }, []);

    useEffect(() => {
        loadGames();
    }, [loadGames]);

    const handleSearch = (e) => {
        setSearch(e.target.value);
        setPage(1);
    };

    const handleCategory = (e) => {
        setCategory(e.target.value);
        setPage(1);
    };

    const handleStatus = (e) => {
        setGameStatus(e.target.value);
        setPage(1);
    };

    const handleVisibility = async (game) => {

        const newStatus =
            game.status === "published" ? "draft" : "published";

        try {
            setActionLoading(game.id);

            await updateGameVisibility(game.id, newStatus);

            setGames(prev =>
                prev.map(item =>
                    item.id === game.id
                        ? { ...item, status: newStatus }
                        : item
                )
            );

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to update game visibility."
            );
        } finally {
            setActionLoading(null);
        }
    };

    const handleDelete = async (game) => {

        const confirmed = window.confirm(
            `Are you sure you want to delete "${game.title}"?`
        );

        if (!confirmed) return;

        try {
            setActionLoading(game.id);

            await deleteGame(game.id);

            if (games.length === 1 && page > 1) {
                setPage(prev => prev - 1);
            } else {
                await loadGames();
            }

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to delete game."
            );
        } finally {
            setActionLoading(null);
        }
    };

    const formatPrice = (price) => {
        return `$${Number(price || 0).toFixed(2)}`;
    };

    return (
        <div className="manage-games-page">

            <div className="manage-games-header">

                <div>
                    <h1>Manage Games</h1>
                    <p>Manage games available in the STAM marketplace.</p>
                </div>

                <button
                    className="add-game-btn"
                    onClick={() => navigate("/admin/games/add")}
                >
                    + Add New Game
                </button>

            </div>

            <div className="manage-games-stats">
                <div className="game-stat-card">
                    <span>Total Games</span>
                    <h2>{totalGames}</h2>
                </div>

                <div className="game-stat-card">
                    <span>Published Games</span>
                    <h2>
                        {games.filter(game => game.status === "published").length}
                    </h2>
                </div>

                <div className="game-stat-card">
                    <span>Draft Games</span>
                    <h2>
                        {games.filter(game => game.status === "draft").length}
                    </h2>
                </div>
            </div>

            <div className="manage-games-toolbar">

                <input
                    type="search"
                    placeholder="Search games..."
                    value={search}
                    onChange={handleSearch}
                />

                <select value={category} onChange={handleCategory}>
                    <option value="">All Categories</option>

                    {categories.map(item => (
                        <option key={item.id} value={item.id}>
                            {item.name}
                        </option>
                    ))}
                </select>

                <select value={gameStatus} onChange={handleStatus}>
                    <option value="">All Status</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                </select>

            </div>

            {error && (
                <div className="manage-games-error">
                    {error}
                </div>
            )}

            <div className="manage-games-table-wrapper">

                <table className="manage-games-table">

                    <thead>
                        <tr>
                            <th>Game</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Discount</th>
                            <th>Status</th>
                            <th>Date Added</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>

                        {loading ? (
                            <tr>
                                <td colSpan="7" className="table-message">
                                    Loading games...
                                </td>
                            </tr>
                        ) : games.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="table-message">
                                    No games found.
                                </td>
                            </tr>
                        ) : (
                            games.map(game => (
                                <tr key={game.id}>

                                    <td>
                                        <div className="manage-game-info">

                                            {game.cover_image ? (
                                                <img
                                                    src={game.cover_image}
                                                    alt={game.title}
                                                />
                                            ) : (
                                                <div className="game-image-placeholder">
                                                    No Image
                                                </div>
                                            )}

                                            <span>{game.title}</span>

                                        </div>
                                    </td>

                                    <td>{game.category_name}</td>

                                    <td>{formatPrice(game.regular_price)}</td>

                                    <td>{game.discount_percentage}%</td>

                                    <td>
                                        <span className={`game-status ${game.status}`}>
                                            {game.status}
                                        </span>
                                    </td>

                                    <td>
                                        {new Date(game.created_at).toLocaleDateString()}
                                    </td>

                                    <td>
                                        <div className="game-action-buttons">

                                            <button
                                                title="Toggle visibility"
                                                disabled={actionLoading === game.id}
                                                onClick={() => handleVisibility(game)}
                                            >
                                                {game.status === "published" ? "Hide" : "Publish"}
                                            </button>

                                            <button
                                                title="Edit game"
                                                onClick={() =>
                                                    navigate(`/admin/games/${game.id}/edit`)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                title="Delete game"
                                                className="delete-game-action"
                                                disabled={actionLoading === game.id}
                                                onClick={() => handleDelete(game)}
                                            >
                                                Delete
                                            </button>

                                        </div>
                                    </td>

                                </tr>
                            ))
                        )}

                    </tbody>

                </table>

            </div>

            <div className="manage-games-pagination">

                <span>
                    Showing {games.length} of {totalGames} games
                </span>

                <div>
                    <button
                        disabled={page <= 1 || loading}
                        onClick={() => setPage(prev => prev - 1)}
                    >
                        Previous
                    </button>

                    <span>{page} / {totalPages}</span>

                    <button
                        disabled={page >= totalPages || loading}
                        onClick={() => setPage(prev => prev + 1)}
                    >
                        Next
                    </button>
                </div>

            </div>

        </div>
    );
}

export default ManageGames;
