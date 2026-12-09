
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
                    <Gamepad2 size={19} />
                    <span>STAM</span>
                </Link>

                <div className="nav-center">
                    <a href="#home">Home</a>
                    <a href="#store">Store</a>
                    <a href="#about">About</a>
                </div>

                <div className="nav-actions">

                    <Link
                        to="/login"
                        className="nav-login"
                    >
                        Login
                    </Link>

                    <Link
                        to="/register"
                        className="nav-signup"
                    >
                        Sign Up
                    </Link>

                </div>

            </nav>

            {/* HERO */}

            <main id="home" className="home-main">

                <section className="hero-section">

                    <h1>
                        Your Next Adventure
                        <br />
                        Starts Here
                    </h1>

                    <p>
                        Discover curated indie releases and acclaimed PC titles,
                        purchase securely in seconds, and
                        <br className="desktop-break" />
                        keep your entire digital collection organized in one
                        quiet storefront.
                    </p>

                    <Link
                        to="/store"
                        className="explore-button"
                    >
                        <Gamepad2 size={14} />
                        Explore Games
                    </Link>

                </section>

                {/* FEATURES */}

                <section
                    id="about"
                    className="feature-section"
                >

                    <div className="feature-card">

                        <Compass size={19} />

                        <h3>Discover Games</h3>

                        <p>
                            Browse hand-picked releases and genre
                            collections without algorithmic clutter.
                        </p>

                    </div>

                    <div className="feature-card">

                        <ShieldCheck size={19} />

                        <h3>Secure Checkout</h3>

                        <p>
                            Fast, transparent payments with instant
                            key delivery and straightforward pricing.
                        </p>

                    </div>

                    <div className="feature-card">

                        <Library size={19} />

                        <h3>Personal Game Library</h3>

                        <p>
                            Keep every title you own organized,
                            backed up, and ready to download anytime.
                        </p>

                    </div>

                </section>

            </main>

            {/* FOOTER */}

            <footer className="home-footer">

                <p>
                    © 2026 STAM Digital Marketplace. All rights reserved.
                </p>

                <div>
                    <a href="#privacy">Privacy</a>
                    <a href="#terms">Terms</a>
                    <a href="#support">Support</a>
                </div>

            </footer>

        </div>
    );
}

export default Home;
