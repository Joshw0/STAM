
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import adminCategoryApi from "../../../services/adminCategoryApi";
import "./CategoryManagement.css";

function CategoryList() {

    const location = useLocation();

    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(location.state?.message || "");

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [status, setStatus] = useState("all");

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [count, setCount] = useState(0);

    const [actionId, setActionId] = useState(null);

    // Permanent delete modal
    const [deleteModal, setDeleteModal] = useState(null);
    const [deleteAction, setDeleteAction] = useState("reassign");
    const [targetCategoryId, setTargetCategoryId] = useState("");
    const [activeCategories, setActiveCategories] = useState([]);
    const [loadingTargets, setLoadingTargets] = useState(false);

    // Associated games
    const [categoryGames, setCategoryGames] = useState([]);
    const [gamesLoading, setGamesLoading] = useState(false);
    const [gamesError, setGamesError] = useState("");
    const [gamesPage, setGamesPage] = useState(1);
    const [gamesCount, setGamesCount] = useState(0);

    const gamesPageSize = 10;

    const requestIdRef = useRef(0);

    // Search debounce
    useEffect(() => {

        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 700);

        return () => clearTimeout(timer);

    }, [search]);

    // Fetch categories
    const fetchCategories = useCallback(async () => {

        const requestId = ++requestIdRef.current;

        try {

            setLoading(true);
            setError("");

            const response = await adminCategoryApi.getCategories({
                page,
                page_size: pageSize,
                search: debouncedSearch,
                status,
            });

            if (requestId !== requestIdRef.current) return;

            const data = response.data;
            const resultData = data.results || data;

            setCategories(resultData.categories || []);
            setCount(data.count ?? resultData.count ?? 0);

        } catch (err) {

            if (requestId !== requestIdRef.current) return;

            console.error("Category loading error:", err);

            setError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                "Unable to load categories."
            );

            setCategories([]);
            setCount(0);

        } finally {

            if (requestId === requestIdRef.current) {
                setLoading(false);
            }

        }

    }, [page, pageSize, debouncedSearch, status]);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    // Fetch all active categories for reassignment
    const loadActiveCategories = async () => {

        try {

            setLoadingTargets(true);

            let currentPage = 1;
            let allCategories = [];
            let totalCount = 0;

            do {

                const response = await adminCategoryApi.getCategories({
                    page: currentPage,
                    page_size: 50,
                    status: "active",
                });

                const data = response.data;
                const resultData = data.results || data;

                allCategories = [
                    ...allCategories,
                    ...(resultData.categories || [])
                ];

                totalCount = data.count ?? resultData.count ?? 0;
                currentPage++;

            } while (allCategories.length < totalCount);

            setActiveCategories(allCategories);

        } catch (err) {

            console.error("Active category loading error:", err);

            setError(
                "Unable to load active categories for reassignment."
            );

        } finally {
            setLoadingTargets(false);
        }
    };

    // Fetch games associated with selected category
    const fetchCategoryGames = useCallback(async () => {

        if (!deleteModal?.id) return;

        try {

            setGamesLoading(true);
            setGamesError("");

            const response = await adminCategoryApi.getCategoryGames(
                deleteModal.id,
                {
                    page: gamesPage,
                    page_size: gamesPageSize,
                }
            );

            const data = response.data;
            const resultData = data.results || data;

            setCategoryGames(resultData.games || []);
            setGamesCount(data.count ?? resultData.games?.length ?? 0);

        } catch (err) {

            console.error("Associated games loading error:", err);

            setGamesError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                "Unable to load associated games."
            );

            setCategoryGames([]);
            setGamesCount(0);

        } finally {

            setGamesLoading(false);

        }

    }, [deleteModal?.id, gamesPage]);

    useEffect(() => {

        if (deleteModal?.id) {
            fetchCategoryGames();
        }

    }, [deleteModal?.id, gamesPage, fetchCategoryGames]);

    // Soft delete
    const handleSoftDelete = async (category) => {

        const confirmed = window.confirm(
            `Move "${category.name}" to inactive categories?`
        );

        if (!confirmed) return;

        try {

            setActionId(category.id);
            setError("");
            setNotice("");

            await adminCategoryApi.softDeleteCategory(category.id);

            setNotice(
                `"${category.name}" moved to inactive categories successfully.`
            );

            await fetchCategories();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                "Unable to deactivate category."
            );

        } finally {
            setActionId(null);
        }
    };

    // Restore category
    const handleRestore = async (category) => {

        const confirmed = window.confirm(
            `Restore "${category.name}" category?`
        );

        if (!confirmed) return;

        try {

            setActionId(category.id);
            setError("");
            setNotice("");

            await adminCategoryApi.restoreCategory(category.id);

            setNotice(
                `"${category.name}" restored successfully.`
            );

            await fetchCategories();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                "Unable to restore category."
            );

        } finally {
            setActionId(null);
        }
    };

    // Open permanent delete workflow
    // Open permanent delete workflow
    const openPermanentDelete = async (category) => {

        setError("");
        setNotice("");

        setDeleteModal({
            id: category.id,
            name: category.name,
            gamesCount: category.games_count ?? 0,
        });

        setDeleteAction("reassign");
        setTargetCategoryId("");

        setCategoryGames([]);
        setGamesCount(0);
        setGamesPage(1);
        setGamesError("");

        await loadActiveCategories();
    };

    // Close permanent delete modal
    const closeDeleteModal = () => {

        if (actionId !== null) return;

        setDeleteModal(null);
        setDeleteAction("reassign");
        setTargetCategoryId("");

        setCategoryGames([]);
        setGamesCount(0);
        setGamesPage(1);
        setGamesError("");
    };

    // Confirm permanent delete
    const handlePermanentDelete = async () => {

        if (!deleteModal) return;

        if (deleteAction === "reassign" && !targetCategoryId) {

            setError("Please select a destination category.");
            return;
        }

        if (deleteAction === "delete_games") {

            const confirmed = window.confirm(
                `WARNING!\n\nPermanently delete ${deleteModal.gamesCount} games and all their related customer data?\n\nThis action cannot be undone.`
            );

            if (!confirmed) return;
        }

        try {

            setActionId(deleteModal.id);
            setError("");
            setNotice("");

            const response =
                await adminCategoryApi.permanentDeleteCategory(
                    deleteModal.id,
                    {
                        action: deleteAction,
                        ...(deleteAction === "reassign"
                            ? {
                                target_category_id: Number(targetCategoryId)
                            }
                            : {})
                    }
                );

            setNotice(
                response.data?.message ||
                "Category permanently deleted."
            );

            setDeleteModal(null);
            setTargetCategoryId("");

            // If last item on current page, go back one page
            if (categories.length === 1 && page > 1) {
                setPage(prev => prev - 1);
            } else {
                await fetchCategories();
            }

        } catch (err) {

            const data = err.response?.data;

            setError(
                data?.message ||
                data?.detail ||
                "Unable to permanently delete category."
            );

        } finally {
            setActionId(null);
        }
    };

    const totalPages = Math.max(
        1,
        Math.ceil(count / pageSize)
    );

    const getPageNumbers = () => {

        const pages = [];

        const start = Math.max(1, page - 2);
        const end = Math.min(totalPages, page + 2);

        for (let number = start; number <= end; number++) {
            pages.push(number);
        }

        return pages;
    };

    return (
        <div className="category-page">

            <div className="category-page-header">

                <div className="category-breadcrumb">
                    <Link to="/admin">Dashboard</Link>
                    <span>/</span>
                    <span>Categories</span>
                </div>

                <div className="category-heading-row">

                    <div>
                        <h1>Categories</h1>
                        <p>
                            Organize your game catalog with categories.
                        </p>
                    </div>

                    <Link
                        to="/admin/categories/add"
                        className="btn category-primary-btn"
                    >
                        + Add Category
                    </Link>

                </div>

            </div>

            {notice && (
                <div className="category-alert category-alert-success">
                    {notice}
                </div>
            )}

            {error && (
                <div className="category-alert category-alert-error">
                    {error}
                </div>
            )}

            <div className="category-toolbar">

                <div className="category-search">
                    <span aria-hidden="true">⌕</span>

                    <input
                        type="search"
                        placeholder="Search categories..."
                        aria-label="Search categories"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                    />
                </div>

                <select
                    className="form-select category-filter"
                    aria-label="Filter by status"
                    value={status}
                    onChange={(e) => {
                        setStatus(e.target.value);
                        setPage(1);
                    }}
                >
                    <option value="all">All Categories</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>

            </div>

            <div className="category-table-card">

                <div className="category-table-heading">
                    <div>
                        <h5>All Categories</h5>
                        <span>{count} categories found</span>
                    </div>
                </div>

                {loading ? (

                    <div className="category-loading">
                        <div className="spinner-border text-light" />
                        <p>Loading categories...</p>
                    </div>

                ) : categories.length === 0 ? (

                    <div className="category-empty">
                        <div className="category-empty-icon">▤</div>

                        <h5>No categories found</h5>

                        <p>
                            Try changing your search or create a new category.
                        </p>

                        <Link
                            to="/admin/categories/add"
                            className="btn category-primary-btn"
                        >
                            Create Category
                        </Link>
                    </div>

                ) : (

                    <>
                        <div className="table-responsive">

                            <table className="table category-table align-middle mb-0">

                                <thead>
                                    <tr>
                                        <th>Category</th>
                                        <th>Description</th>
                                        <th>Games</th>
                                        <th>Status</th>
                                        <th className="text-end">Actions</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {categories.map((category) => (

                                        <tr key={category.id}>

                                            <td>
                                                <div className="category-table-info">

                                                    {category.image_url ? (
                                                        <img
                                                            src={category.image_url}
                                                            alt={category.name}
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="category-table-placeholder">
                                                            {category.name?.charAt(0)}
                                                        </div>
                                                    )}

                                                    <div>
                                                        <strong>{category.name}</strong>
                                                        <small>/{category.slug}</small>
                                                    </div>

                                                </div>
                                            </td>

                                            <td>
                                                <span className="category-description">
                                                    {category.description || "—"}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="category-game-badge">
                                                    {category.games_count ?? 0}
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={`category-status ${category.status === "active"
                                                            ? "is-active"
                                                            : "is-inactive"
                                                        }`}
                                                >
                                                    {category.status}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="category-row-actions">

                                                    <Link
                                                        to={`/admin/categories/${category.id}/edit`}
                                                        className="category-action-link"
                                                    >
                                                        Edit
                                                    </Link>

                                                    {category.status === "active" ? (

                                                        <button
                                                            type="button"
                                                            className="category-action-delete"
                                                            onClick={() => handleSoftDelete(category)}
                                                            disabled={actionId === category.id}
                                                        >
                                                            {actionId === category.id
                                                                ? "Processing..."
                                                                : "Soft Delete"}
                                                        </button>

                                                    ) : (

                                                        <>
                                                            <button
                                                                type="button"
                                                                className="category-action-restore"
                                                                onClick={() => handleRestore(category)}
                                                                disabled={actionId === category.id}
                                                            >
                                                                Restore
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="category-action-delete"
                                                                onClick={() => openPermanentDelete(category)}
                                                                disabled={actionId === category.id}
                                                            >
                                                                Permanent Delete
                                                            </button>
                                                        </>

                                                    )}

                                                </div>
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                        <div className="category-pagination">

                            <span>
                                Showing {((page - 1) * pageSize) + 1}
                                {" – "}
                                {Math.min(page * pageSize, count)}
                                {" of "}
                                {count}
                            </span>

                            <div className="d-flex gap-1 category-pagination-controls">

                                <button
                                    type="button"
                                    className="category-page-btn"
                                    disabled={page <= 1 || loading}
                                    onClick={() => setPage(prev => prev - 1)}
                                >
                                    Previous
                                </button>

                                {getPageNumbers().map((number) => (

                                    <button
                                        type="button"
                                        key={number}
                                        className={`category-page-btn ${page === number ? "active" : ""
                                            }`}
                                        disabled={loading}
                                        onClick={() => setPage(number)}
                                    >
                                        {number}
                                    </button>

                                ))}

                                <button
                                    type="button"
                                    className="category-page-btn"
                                    disabled={page >= totalPages || loading}
                                    onClick={() => setPage(prev => prev + 1)}
                                >
                                    Next
                                </button>

                            </div>

                        </div>
                    </>

                )}

            </div>

            {/* PERMANENT DELETE MODAL */}

            {deleteModal && (

                <div
                    className="category-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            closeDeleteModal();
                        }
                    }}
                >

                    <div
                        className="category-delete-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="category-delete-title"
                    >

                        <div className="category-modal-header">

                            <div>
                                <h4 id="category-delete-title">
                                    Permanently Delete Category
                                </h4>

                                <p>
                                    {deleteModal.name}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeDeleteModal}
                                disabled={actionId !== null}
                            >
                                ×
                            </button>

                        </div>

                        <div className="category-modal-body">

                            {/* ASSOCIATED GAMES LIST */}

                            <div className="category-associated-games">

                                <div className="category-associated-games-heading">

                                    <div>
                                        <h5>Associated Games</h5>

                                        <p>
                                            {gamesCount} games associated with this category
                                        </p>
                                    </div>

                                    <span>
                                        {gamesCount} Games
                                    </span>

                                </div>

                                {gamesLoading ? (

                                    <div className="category-games-loading">
                                        <div className="spinner-border spinner-border-sm text-light" />
                                        <span>Loading associated games...</span>
                                    </div>

                                ) : gamesError ? (

                                    <div className="category-games-error">
                                        {gamesError}

                                        <button
                                            type="button"
                                            onClick={fetchCategoryGames}
                                        >
                                            Retry
                                        </button>
                                    </div>

                                ) : categoryGames.length === 0 ? (

                                    <div className="category-games-empty">
                                        No games associated with this category.
                                    </div>

                                ) : (

                                    <>
                                        <div className="category-associated-games-list">

                                            {categoryGames.map((game) => (

                                                <div
                                                    className="category-associated-game"
                                                    key={game.id}
                                                >

                                                    <div className="category-associated-game-image">

                                                        {game.cover_image ? (

                                                            <img
                                                                src={game.cover_image}
                                                                alt={game.title}
                                                                loading="lazy"
                                                            />

                                                        ) : (

                                                            <div className="category-game-image-placeholder">
                                                                {game.title?.charAt(0)}
                                                            </div>

                                                        )}

                                                    </div>

                                                    <div className="category-associated-game-info">

                                                        <strong>{game.title}</strong>

                                                        <div className="category-associated-game-meta">

                                                            <span
                                                                className={`category-status ${game.status === "published"
                                                                        ? "is-active"
                                                                        : "is-inactive"
                                                                    }`}
                                                            >
                                                                {game.status}
                                                            </span>

                                                            <span>
                                                                {game.is_active ? "Active" : "Inactive"}
                                                            </span>

                                                        </div>

                                                        <small>
                                                            ₹{Number(game.discounted_price).toLocaleString("en-IN")}
                                                        </small>

                                                    </div>

                                                    <Link
                                                        to={`/admin/games/${game.id}/edit`}
                                                        className="category-game-details-btn"
                                                    >
                                                        Game Details
                                                    </Link>

                                                </div>

                                            ))}

                                        </div>

                                        {/* ASSOCIATED GAMES PAGINATION */}

                                        {gamesCount > gamesPageSize && (

                                            <div className="category-games-pagination">

                                                <span>
                                                    Page {gamesPage} of{" "}
                                                    {Math.ceil(gamesCount / gamesPageSize)}
                                                </span>

                                                <div>

                                                    <button
                                                        type="button"
                                                        disabled={gamesPage <= 1 || gamesLoading}
                                                        onClick={() => setGamesPage(prev => prev - 1)}
                                                    >
                                                        Previous
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={
                                                            gamesPage >= Math.ceil(
                                                                gamesCount / gamesPageSize
                                                            ) || gamesLoading
                                                        }
                                                        onClick={() => setGamesPage(prev => prev + 1)}
                                                    >
                                                        Next
                                                    </button>

                                                </div>

                                            </div>

                                        )}

                                    </>

                                )}

                            </div>

                            <div className="category-delete-warning">
                                <strong>
                                    {deleteModal.gamesCount} associated games found.
                                </strong>

                                <p>
                                    Choose what should happen to these games
                                    before deleting this category.
                                </p>
                            </div>



                            <label className="category-delete-option">

                                <input
                                    type="radio"
                                    name="deleteAction"
                                    value="reassign"
                                    checked={deleteAction === "reassign"}
                                    onChange={() => setDeleteAction("reassign")}
                                />

                                <div>
                                    <strong>Reassign games to another category</strong>
                                    <p>
                                        Move all associated games to a different
                                        active category.
                                    </p>
                                </div>

                            </label>

                            {deleteAction === "reassign" && (

                                <div className="category-reassign-select">

                                    <label htmlFor="targetCategory">
                                        Select destination category
                                    </label>

                                    <select
                                        id="targetCategory"
                                        className="form-select"
                                        value={targetCategoryId}
                                        onChange={(e) => setTargetCategoryId(e.target.value)}
                                        disabled={loadingTargets}
                                    >

                                        <option value="">
                                            {loadingTargets
                                                ? "Loading categories..."
                                                : "Choose a category"}
                                        </option>

                                        {activeCategories
                                            .filter(
                                                item => item.id !== deleteModal.id
                                            )
                                            .map(item => (
                                                <option
                                                    key={item.id}
                                                    value={item.id}
                                                >
                                                    {item.name}
                                                </option>
                                            ))}

                                    </select>

                                    {!loadingTargets &&
                                        activeCategories.filter(
                                            item => item.id !== deleteModal.id
                                        ).length === 0 && (
                                            <small>
                                                No other active categories available.
                                            </small>
                                        )}

                                </div>

                            )}

                            <label className="category-delete-option danger-option">

                                <input
                                    type="radio"
                                    name="deleteAction"
                                    value="delete_games"
                                    checked={deleteAction === "delete_games"}
                                    onChange={() => setDeleteAction("delete_games")}
                                />

                                <div>
                                    <strong>
                                        Permanently delete associated games
                                    </strong>

                                    <p>
                                        Remove games, reviews, cart items,
                                        wishlist items and related files.
                                        This cannot be undone.
                                    </p>
                                </div>

                            </label>

                        </div>

                        <div className="category-modal-footer">

                            <button
                                type="button"
                                className="category-modal-cancel"
                                onClick={closeDeleteModal}
                                disabled={actionId !== null}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="category-modal-confirm"
                                onClick={handlePermanentDelete}
                                disabled={
                                    actionId !== null ||
                                    loadingTargets ||
                                    (deleteAction === "reassign" && !targetCategoryId)
                                }
                            >
                                {actionId !== null
                                    ? "Deleting..."
                                    : "Confirm Permanent Delete"}
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}

export default CategoryList;
