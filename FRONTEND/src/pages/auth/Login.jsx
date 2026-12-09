
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gamepad2, Eye, EyeOff, Loader2 } from "lucide-react";

import customerApi from "../../services/customerApi";
import "./Login.css";

function Login() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

const handleLogin = async (e) => {

    e.preventDefault();
    setError("");

    try {

        setLoading(true);

        const response = await customerApi.post(
            "/accounts/login/",
            {
                email,
                password
            }
        );

        localStorage.setItem(
            "user_token",
            response.data.token
        );

        localStorage.setItem(
            "customer",
            JSON.stringify(response.data.user)
        );

        // Redirect to HomeDashboard
        navigate("/home", { replace: true });

    } catch (err) {

        setError(
            err.response?.data?.message ||
            "Invalid email or password."
        );

    } finally {

        setLoading(false);

    }
};

    return (

        <div className="customer-login-page">

            <div className="customer-login-card">

                <Link to="/" className="customer-login-logo">
                    <Gamepad2 size={19} />
                    STAM
                </Link>

                <h1>Welcome Back</h1>

                <p>Sign in to continue your gaming journey.</p>

                <form onSubmit={handleLogin}>

                    <label>Email address</label>

                    <input
                        type="email"
                        placeholder="player@stam.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>

                    <div className="customer-login-password">

                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ?
                                <EyeOff size={16} /> :
                                <Eye size={16} />
                            }
                        </button>

                    </div>

                    {error && (
                        <div className="customer-login-error">
                            {error}
                        </div>
                    )}

                    <button
                        className="customer-login-submit"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={15} />
                                Signing In...
                            </>
                        ) : "Login"}
                    </button>

                </form>

                <div className="customer-login-bottom">
                    Don't have an account?
                    <Link to="/register"> Create Account</Link>
                </div>

                <Link to="/" className="customer-back-home">
                    Back to Home
                </Link>

            </div>

        </div>
    );
}

export default Login;
