
import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import customerApi from "../services/customerApi";

function ProtectedRoute() {

    const location = useLocation();

    const [checking, setChecking] = useState(true);
    const [allowed, setAllowed] = useState(false);
    const [redirectHome, setRedirectHome] = useState(false);

    useEffect(() => {

        let isMounted = true;

        const verifyAccount = async () => {

            const token = localStorage.getItem("user_token");

            if (!token) {
                if (isMounted) {
                    setRedirectHome(true);
                    setChecking(false);
                }
                return;
            }

            setChecking(true);
            setAllowed(false);
            setRedirectHome(false);

            try {

                await customerApi.get("/accounts/profile/");

                if (isMounted) {
                    setAllowed(true);
                    setChecking(false);
                }

            } catch (error) {

                const statusCode = error.response?.status;
                const responseData = error.response?.data;

                // Support both direct and nested DRF responses
                const suspensionData =
                    responseData?.code === "ACCOUNT_SUSPENDED"
                        ? responseData
                        : responseData?.detail?.code === "ACCOUNT_SUSPENDED"
                            ? responseData.detail
                            : null;

                // ACCOUNT SUSPENDED
                if (suspensionData) {

                    sessionStorage.setItem(
                        "account_suspended",
                        "true"
                    );

                    sessionStorage.setItem(
                        "account_suspended_info",
                        JSON.stringify(suspensionData)
                    );

                    // Keep the token.
                    // Home.jsx needs it to check reactivation.

                    window.dispatchEvent(
                        new Event("customerAuthChanged")
                    );

                    if (isMounted) {
                        setRedirectHome(true);
                        setChecking(false);
                    }

                    return;
                }

                // INVALID OR EXPIRED TOKEN
                if (statusCode === 401) {

                    localStorage.removeItem("user_token");
                    localStorage.removeItem("customer");

                    window.dispatchEvent(
                        new Event("customerAuthChanged")
                    );

                    if (isMounted) {
                        setRedirectHome(true);
                        setChecking(false);
                    }

                    return;
                }

                // OTHER FORBIDDEN RESPONSE
                if (statusCode === 403) {

                    localStorage.removeItem("user_token");
                    localStorage.removeItem("customer");

                    window.dispatchEvent(
                        new Event("customerAuthChanged")
                    );

                    if (isMounted) {
                        setRedirectHome(true);
                        setChecking(false);
                    }

                    return;
                }

                console.error(
                    "Account verification failed:",
                    responseData || error.message
                );

                if (isMounted) {
                    setChecking(false);
                }
            }
        };

        verifyAccount();

        return () => {
            isMounted = false;
        };

    }, [location.pathname]);

    if (checking) {
        return (
            <div className="text-center py-5">
                Checking account...
            </div>
        );
    }

    if (redirectHome) {
        return <Navigate to="/" replace />;
    }

    if (!allowed) {
        return (
            <div className="text-center py-5">

                Unable to verify your account.

                <button
                    className="btn btn-primary ms-2"
                    onClick={() => window.location.reload()}
                >
                    Try Again
                </button>

            </div>
        );
    }

    return <Outlet />;
}

export default ProtectedRoute;
