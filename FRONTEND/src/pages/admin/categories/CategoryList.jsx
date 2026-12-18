import React, { useEffect, useState } from "react";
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
    const [status, setStatus] = useState("all");

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [count, setCount] = useState(0);

    const [deletingId, setDeletingId] = useState(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchCategories();
        }, 350);

        return () => clearTimeout(timer);
    }, [search, status, page]);

    const fetchCategories = async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                page,
                page_size: pageSize,
                search: search.trim(),
                status,
            };

            const response = await adminCategoryApi.getCategories(params);
            const data = response.data;

            // Supports the backend's paginated response:
            // data.results.categories
            const resultData = data.results || data;

            setCategories(resultData.categories || []);
            setCount(data.count ?? resultData.count ?? 0);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load categories."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (category) => {
        const confirmed = window.confirm(
            `Delete "${category.name}" category?`
        );

        if (!confirmed) return;

        try {
            setDeletingId(category.id);
            setError("");
            setNotice("");

            await adminCategoryApi.deleteCategory(category.id);

            setNotice("Category deleted successfully.");

            // Refresh the current page after deletion.
            if (categories.length === 1 && page > 1) {
                setPage((prev) => prev - 1);
            } else {
                fetchCategories();
            }
        } catch (err) {
            const data = err.response?.data;

            setError(
                data?.message ||
                data?.detail ||
                "Unable to delete this category."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const totalPages = Math.max(1, Math.ceil(count / pageSize));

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
                <div
                    className="category-alert category-alert-success"
                    role="status"
                >
                    {notice}
                </div>
            )}

            {error && (
                <div
                    className="category-alert category-alert-error"
                    role="alert"
                >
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
                                                    className={`category-status ${
                                                        category.status === "active"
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

                                                    <button
                                                        type="button"
                                                        className="category-action-delete"
                                                        onClick={() => handleDelete(category)}
                                                        disabled={deletingId === category.id}
                                                    >
                                                        {deletingId === category.id
                                                            ? "Deleting..."
                                                            : "Delete"}
                                                    </button>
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
                                    disabled={page <= 1}
                                    onClick={() => setPage((prev) => prev - 1)}
                                >
                                    Previous
                                </button>

                                {getPageNumbers().map((number) => (
                                    <button
                                        type="button"
                                        key={number}
                                        className={`category-page-btn ${
                                            page === number ? "active" : ""
                                        }`}
                                        aria-label={`Page ${number}`}
                                        aria-current={page === number ? "page" : undefined}
                                        onClick={() => setPage(number)}
                                    >
                                        {number}
                                    </button>
                                ))}

                                <button
                                    type="button"
                                    className="category-page-btn"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((prev) => prev + 1)}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default CategoryList;