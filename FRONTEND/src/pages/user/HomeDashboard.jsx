
import React from "react";
import CustomerNavbar from "../../components/customer/CustomerNavbar";

function HomeDashboard() {

    const customer = JSON.parse(
        localStorage.getItem("customer") || "{}"
    );

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "#151218",
                color: "white",
                fontFamily: "Arial"
            }}
        >

            {/* Customer Navbar */}
            <CustomerNavbar />

            {/* Home Page Content */}
            <main style={{ padding: "80px 7%" }}>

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
