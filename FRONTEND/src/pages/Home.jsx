
import React from "react";
import { Link } from "react-router-dom";

import {
    Gamepad2,
    Compass,
    ShieldCheck,
    Library,
    ArrowRight
} from "lucide-react";

import "./Home.css";

function Home() {
    return (
        <div className="home-page">

            {/* NAVBAR */}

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

                <div className="nav-actions">

                    <Link to="/login" className="nav-login">
                        Login
                    </Link>

                    <Link to="/register" className="nav-signup">
                        Sign Up
                        <ArrowRight size={15} />
                    </Link>

                </div>

            </nav>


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
                            <span>A better place for your gaming collection</span>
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

                        {/* FEATURE 1 */}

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


                        {/* FEATURE 2 */}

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


                        {/* FEATURE 3 */}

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
