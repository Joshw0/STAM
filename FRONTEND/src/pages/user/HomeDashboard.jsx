
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gamepad2, LogOut } from "lucide-react";
import customerApi from "../../services/customerApi";

function HomeDashboard() {

    const navigate = useNavigate();

    const customer = JSON.parse(
        localStorage.getItem("customer") || "{}"
    );

    const handleLogout = async () => {

        try {
            await customerApi.post("/accounts/logout/");
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            localStorage.removeItem("user_token");
            localStorage.removeItem("customer");

            navigate("/", { replace: true });
        }
    };

    return (
        <div style={{
            minHeight: "100vh",
            background: "#151218",
            color: "white",
            fontFamily: "Arial"
        }}>

            <nav style={{
                padding: "18px 7%",
                borderBottom: "1px solid #38313f",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
            }}>

                <Link to="/home" style={{
                    color: "white",
                    textDecoration: "none"
                }}>
                    <Gamepad2 size={19} /> STAM
                </Link>

                <button onClick={handleLogout}>
                    <LogOut size={15} /> Logout
                </button>

            </nav>

            <main style={{
                padding: "80px 7%"
            }}>

                <h1>
                    Welcome to STAM, {customer.full_name || "Gamer"}!
                </h1>

                <p style={{
                    color: "#aaa",
                    marginTop: "15px"
                }}>
                    Your gaming journey starts here.
                </p>

                <h2 style={{ marginTop: "50px" }}>
                    Your Gaming Dashboard
                </h2>

                <p style={{ color: "#aaa" }}>
                    Your personal game library and store
                    will appear here.
                </p>

            </main>

        </div>
    );
}

export default HomeDashboard;
