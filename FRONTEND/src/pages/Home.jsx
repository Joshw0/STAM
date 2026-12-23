
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    Gamepad2,
    Compass,
    ShieldCheck,
    Library,
    ArrowRight
} from "lucide-react";

import CustomerNavbar from "../components/customer/CustomerNavbar";
import customerApi from "../services/customerApi";

import "./Home.css";

function Home() {

    const [isAuthenticated, setIsAuthenticated] = useState(
        () =>
            Boolean(localStorage.getItem("user_token")) &&
            sessionStorage.getItem("account_suspended") !== "true"
    );

    const [isAccountSuspended, setIsAccountSuspended] = useState(
        () => sessionStorage.getItem("account_suspended") === "true"
    );

    const [suspensionInfo, setSuspensionInfo] = useState(() => {
        try {
            return JSON.parse(
                sessionStorage.getItem("account_suspended_info")
            );
        } catch {
            return null;
        }
    });


    // UPDATE NAVBAR WHEN AUTHENTICATION CHANGES
    useEffect(() => {

        const updateAuthStatus = () => {

            const suspended =
                sessionStorage.getItem("account_suspended") === "true";

            const authenticated =
                Boolean(localStorage.getItem("user_token")) &&
                !suspended;

            setIsAuthenticated(authenticated);
            setIsAccountSuspended(suspended);

            try {
                setSuspensionInfo(
                    JSON.parse(
                        sessionStorage.getItem("account_suspended_info")
                    )
                );
            } catch {
                setSuspensionInfo(null);
            }
        };

        window.addEventListener(
            "customerAuthChanged",
            updateAuthStatus
        );

        return () => {
            window.removeEventListener(
                "customerAuthChanged",
                updateAuthStatus
            );
        };

    }, []);


    // AUTOMATICALLY CHECK ACCOUNT REACTIVATION
    useEffect(() => {

        let isMounted = true;
        let isChecking = false;

        const checkAccountStatus = async () => {

            const suspended =
                sessionStorage.getItem("account_suspended") === "true";

            const token = localStorage.getItem("user_token");

            if (!suspended || !token || isChecking) {
                return;
            }

            isChecking = true;

            try {

                // Active account returns HTTP 200
                await customerApi.get("/accounts/profile/");

                if (!isMounted) return;

                // Account has been reactivated
                sessionStorage.removeItem("account_suspended");
                sessionStorage.removeItem("account_suspended_info");

                // Remove old token so user can login again
                localStorage.removeItem("user_token");
                localStorage.removeItem("customer");

                setIsAccountSuspended(false);
                setSuspensionInfo(null);
                setIsAuthenticated(false);

                window.dispatchEvent(
                    new Event("customerAuthChanged")
                );

            } catch (error) {

                const statusCode = error.response?.status;
                const responseData = error.response?.data;

                // Account is still suspended
                if (statusCode === 403) {

                    const suspensionData =
                        responseData?.code === "ACCOUNT_SUSPENDED"
                            ? responseData
                            : responseData?.detail?.code === "ACCOUNT_SUSPENDED"
                                ? responseData.detail
                                : null;

                    if (suspensionData && isMounted) {

                        sessionStorage.setItem(
                            "account_suspended_info",
                            JSON.stringify(suspensionData)
                        );

                        setSuspensionInfo(suspensionData);
                    }

                    return;
                }

                // Token expired or invalid
                if (statusCode === 401 && isMounted) {

                    localStorage.removeItem("user_token");
                    localStorage.removeItem("customer");

                    sessionStorage.removeItem("account_suspended");
                    sessionStorage.removeItem("account_suspended_info");

                    setIsAccountSuspended(false);
                    setSuspensionInfo(null);
                    setIsAuthenticated(false);

                    window.dispatchEvent(
                        new Event("customerAuthChanged")
                    );

                    return;
                }

                console.error(
                    "Account status check failed:",
                    responseData || error.message
                );

            } finally {

                isChecking = false;

            }
        };

        // Check immediately when Home loads
        checkAccountStatus();

        // Check every 15 seconds
        const interval = setInterval(
            checkAccountStatus,
            15000
        );

        return () => {
            isMounted = false;
            clearInterval(interval);
        };

    }, []);


    return (

        <div className="home-page">

            {/* NAVBAR */}

            {isAuthenticated ? (

                <CustomerNavbar />

            ) : (

                <nav className="home-navbar">

                    <Link to="/" className="home-logo">
                        <Gamepad2 size={25} strokeWidth={2} />
                        <span>STAM</span>
                    </Link>

                    <div className="nav-center">
                        <a href="#home" className="active">Home</a>
                        <a href="#store">Store</a>
                        <a href="#about">About</a>
                    </div>

                    {isAccountSuspended && suspensionInfo ? (

                        <div className="suspended-nav">

                            <div className="suspended-details">

                                <strong>
                                    {suspensionInfo.message ||
                                        "Your account is suspended."}
                                </strong>

                                <p>
                                    Reason: {suspensionInfo.reason ||
                                        "No reason provided."}
                                </p>

                            </div>

                            <div className="suspended-actions">

                                <Link
                                    to="/login"
                                    className="nav-login"
                                >
                                    Try Login
                                </Link>

                                <button
                                    type="button"
                                    className="nav-help"
                                >
                                    Help
                                </button>

                            </div>

                        </div>

                    ) : (

                        <div className="nav-actions">

                            <Link to="/login" className="nav-login">
                                Login
                            </Link>

                            <Link to="/register" className="nav-signup">
                                Sign Up <ArrowRight size={15} />
                            </Link>

                        </div>

                    )}

                </nav>

            )}

            {/* MAIN CONTENT */}

            <main className="home-main">

                {/* HERO SECTION */}

                <section id="home" className="hero-section">

                    <div className="hero-content">

                        <div className="hero-tag">
                            <span className="status-dot"></span>
                            YOUR NEXT GAMING DESTINATION
                        </div>

                        <h1>
                            Your Next Adventure
                            <br />
                            <span>Starts Here.</span>
                        </h1>

                        <p>
                            Discover curated indie releases and acclaimed
                            PC titles, purchase securely in seconds, and
                            keep your entire digital collection organized
                            in one place.
                        </p>

                        <div className="hero-actions">

                            <Link
                                to="/store"
                                id="store"
                                className="explore-button"
                            >
                                <Gamepad2 size={19} />
                                Explore Games
                                <ArrowRight size={17} />
                            </Link>

                        </div>

                        <div className="hero-note">
                            <ShieldCheck size={15} />
                            <span>
                                A better place for your gaming collection
                            </span>
                        </div>

                    </div>

                </section>

                {/* FEATURES */}

                <section id="about" className="feature-section">

                    <div className="section-heading">

                        <span>WHY CHOOSE STAM</span>

                        <h2>
                            Everything you need.
                            <span> All in one place.</span>
                        </h2>

                        <p>
                            A simple and reliable way to discover,
                            purchase and manage your favourite games.
                        </p>

                    </div>

                    <div className="feature-grid">

                        <div className="feature-card">

                            <div className="feature-icon">
                                <Compass size={25} />
                            </div>

                            <h3>Discover Games</h3>

                            <p>
                                Explore hand-picked releases, exciting
                                indie games and genre collections
                                without unnecessary clutter.
                            </p>

                        </div>

                        <div className="feature-card">

                            <div className="feature-icon">
                                <ShieldCheck size={25} />
                            </div>

                            <h3>Secure Checkout</h3>

                            <p>
                                Enjoy a smooth purchasing experience
                                with secure payments, transparent
                                pricing and reliable transactions.
                            </p>

                        </div>

                        <div className="feature-card">

                            <div className="feature-icon">
                                <Library size={25} />
                            </div>

                            <h3>Personal Game Library</h3>

                            <p>
                                Keep your purchased games organized
                                in one personal library and access
                                your collection whenever you need.
                            </p>

                        </div>

                    </div>

                </section>

            </main>

            {/* FOOTER */}

            <footer className="home-footer">

                <div className="footer-content">

                    <Link to="/" className="footer-logo">
                        <Gamepad2 size={19} />
                        <span>STAM</span>
                    </Link>

                    <p>
                        © 2026 STAM Digital Marketplace.
                        All rights reserved.
                    </p>

                    <div className="footer-links">
                        <a href="#privacy">Privacy</a>
                        <a href="#terms">Terms</a>
                        <a href="#support">Support</a>
                    </div>

                </div>

            </footer>

        </div>

    );
}

export default Home;
