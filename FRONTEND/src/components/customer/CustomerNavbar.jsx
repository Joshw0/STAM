import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
    Search,
    ShoppingCart,
    UserRound,
    Menu,
    X,
    LogOut,
    Settings,
    ChevronDown
} from "lucide-react";

import customerApi from "../../services/customerApi";
import stamLogo from "../../assets/stam_brand_logo.svg";
import "./CustomerNavbar.css";

/* Single source of truth for the main links (desktop + mobile) */
const NAV_LINKS = [
    { to: "/", label: "Home", end: true },
    { to: "/store", label: "Store" },
    { to: "/categories", label: "Categories" },
    { to: "/wishlist", label: "Wishlist" },
    { to: "/library", label: "My Library" }
];

function CustomerNavbar() {
    const navigate = useNavigate();
    const profileRef = useRef(null);

    const [menuOpen, setMenuOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);

    const [customer, setCustomer] = useState(() => {
        return JSON.parse(
            localStorage.getItem("customer") || "{}"
        );
    });

    useEffect(() => {
        const handleProfileUpdate = () => {
            const updatedCustomer = JSON.parse(
                localStorage.getItem("customer") || "{}"
            );

            setCustomer(updatedCustomer);
        };

        window.addEventListener(
            "customerProfileUpdated",
            handleProfileUpdate
        );

        return () => {
            window.removeEventListener(
                "customerProfileUpdated",
                handleProfileUpdate
            );
        };
    }, []);

    /* Close the profile dropdown on outside click / Escape */
    useEffect(() => {
        if (!dropdownOpen) return;

        const handleOutside = (e) => {
            if (profileRef.current && !profileRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        };

        const handleEscape = (e) => {
            if (e.key === "Escape") setDropdownOpen(false);
        };

        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("touchstart", handleOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("touchstart", handleOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [dropdownOpen]);

    const closeMenu = () => setMenuOpen(false);
    const closeDropdown = () => setDropdownOpen(false);

    const displayName = customer.full_name || "Gamer";

    const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);
        closeMenu();
        closeDropdown();

        try {
            await customerApi.post("/accounts/logout/");
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            localStorage.removeItem("user_token");
            localStorage.removeItem("customer");

            sessionStorage.removeItem("user_token");
            sessionStorage.removeItem("customer");

            window.dispatchEvent(new Event("customerAuthChanged"));

            navigate("/", { replace: true });
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();

        if (!search.trim()) return;

        navigate(`/store?search=${encodeURIComponent(search.trim())}`);
        setSearch("");
        closeMenu();
    };

    return (
        <header className="stam-navbar">
            <div className="stam-navbar-container">

                {/* Logo */}
                <Link
                    to="/"
                    className="stam-logo"
                    onClick={closeMenu}
                    aria-label="STAM home"
                >
                    <img
                        src={stamLogo}
                        alt="STAM"
                        width="180"
                        height="48"
                        draggable="false"
                    />
                </Link>

                {/* Desktop Navigation */}
                <nav className="stam-nav-links" aria-label="Main navigation">
                    {NAV_LINKS.map(({ to, label, end }) => (
                        <NavLink key={to} to={to} end={end}>
                            {label}
                        </NavLink>
                    ))}
                </nav>

                {/* Right Actions */}
                <div className="stam-navbar-actions">

                    {/* Search */}
                    <form
                        className="stam-search"
                        onSubmit={handleSearch}
                        role="search"
                    >
                        <Search size={17} />

                        <input
                            type="search"
                            placeholder="Search games..."
                            aria-label="Search games"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </form>

                    {/* Cart */}
                    <button
                        type="button"
                        className="stam-cart-btn"
                        onClick={() => navigate("/cart")}
                        aria-label="Shopping cart"
                    >
                        <ShoppingCart size={21} />
                    </button>

                    {/* Profile Dropdown */}
                    <div
                        className="dropdown stam-profile-wrapper"
                        ref={profileRef}
                    >

                        <button
                            type="button"
                            className="stam-profile-btn"
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            aria-expanded={dropdownOpen}
                            aria-haspopup="true"
                            aria-label={`Account menu for ${displayName}`}
                        >
                            <span className="stam-profile-avatar">
                                <UserRound size={18} />
                            </span>

                            <span className="stam-profile-name">
                                {displayName}
                            </span>

                            <ChevronDown
                                size={15}
                                className={`stam-profile-chevron ${dropdownOpen ? "open" : ""}`}
                            />
                        </button>

                        <ul
                            className={`dropdown-menu dropdown-menu-end stam-profile-dropdown ${dropdownOpen ? "show" : ""
                                }`}
                        >
                            <li>
                                <Link
                                    className="dropdown-item"
                                    to="/user/profile"
                                    onClick={closeDropdown}
                                >
                                    <UserRound size={16} />
                                    My Profile
                                </Link>
                            </li>

                            <li>
                                <Link
                                    className="dropdown-item"
                                    to="/settings"
                                    onClick={closeDropdown}
                                >
                                    <Settings size={16} />
                                    Settings
                                </Link>
                            </li>

                            <li>
                                <hr className="dropdown-divider" />
                            </li>

                            <li>
                                <button
                                    type="button"
                                    className="dropdown-item stam-logout-item"
                                    onClick={handleLogout}
                                    disabled={loggingOut}
                                >
                                    <LogOut size={16} />
                                    {loggingOut ? "Logging out..." : "Logout"}
                                </button>
                            </li>
                        </ul>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        type="button"
                        className="stam-mobile-menu-btn"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Toggle navigation"
                        aria-expanded={menuOpen}
                        aria-controls="stam-mobile-menu"
                    >
                        {menuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>

            {/* Mobile Navigation */}
            {menuOpen && (
                <div className="stam-mobile-menu" id="stam-mobile-menu">

                    <form
                        className="stam-mobile-search"
                        onSubmit={handleSearch}
                        role="search"
                    >
                        <Search size={17} />

                        <input
                            type="search"
                            placeholder="Search games..."
                            aria-label="Search games"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </form>

                    {NAV_LINKS.map(({ to, label, end }) => (
                        <NavLink key={to} to={to} end={end} onClick={closeMenu}>
                            {label}
                        </NavLink>
                    ))}

                    <NavLink to="/user/profile" onClick={closeMenu}>
                        My Profile
                    </NavLink>

                    <NavLink to="/settings" onClick={closeMenu}>
                        Settings
                    </NavLink>

                    <button
                        type="button"
                        className="stam-mobile-logout"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={17} />
                        {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                </div>
            )}
        </header>
    );
}

export default CustomerNavbar;