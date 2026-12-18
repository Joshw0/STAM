
import React, {
    useState,
    useEffect,
    useRef
} from "react";

import { Link, useNavigate } from "react-router-dom";

import {
    Gamepad2,
    CheckCircle2,
    ArrowLeft,
    Loader2
} from "lucide-react";

import customerApi from "../../services/customerApi";

import "./VerifyEmail.css";


function VerifyEmail() {

    const navigate = useNavigate();

    const inputsRef = useRef([]);

    const [otp, setOtp] = useState(
        ["", "", "", "", "", ""]
    );

    const [seconds, setSeconds] = useState(105);

    const [loading, setLoading] = useState(false);

    const [resending, setResending] = useState(false);

    const [verified, setVerified] = useState(false);

    const [error, setError] = useState("");

    const [successMessage, setSuccessMessage] = useState("");

    const [resendAvailable, setResendAvailable] = useState(false);

    const [resendCooldown, setResendCooldown] = useState(30);

    const [showEmailEditor, setShowEmailEditor] = useState(false);
    const [newEmail, setNewEmail] = useState("");
    const [updatingEmail, setUpdatingEmail] = useState(false);

    const [challenge, setChallenge] = useState(() => {

        try {
            return JSON.parse(
                sessionStorage.getItem("stam_verification")
            );
        } catch {
            return null;
        }

    });


    useEffect(() => {

        if (!challenge?.challenge_id) {
            navigate("/register", { replace: true });
        }

    }, [challenge, navigate]);


    useEffect(() => {

        if (seconds <= 0 || verified) return;

        const timer = setTimeout(() => {
            setSeconds(prev => prev - 1);
        }, 1000);

        return () => clearTimeout(timer);

    }, [seconds, verified]);


    useEffect(() => {

        if (resendCooldown <= 0) return;

        const timer = setTimeout(() => {
            setResendCooldown(prev => prev - 1);
        }, 1000);

        return () => clearTimeout(timer);

    }, [resendCooldown]);


    const formatTime = (value) => {

        const minutes = Math.floor(value / 60);

        const remainingSeconds = value % 60;

        return (
            `${String(minutes).padStart(2, "0")}:` +
            `${String(remainingSeconds).padStart(2, "0")}`
        );
    };


    const handleChange = (index, value) => {

        const digit = value.replace(/\D/g, "").slice(-1);

        setOtp(prev => {

            const updated = [...prev];

            updated[index] = digit;

            return updated;
        });

        setError("");

        if (digit && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }

    };


    const handleKeyDown = (index, e) => {

        if (
            e.key === "Backspace" &&
            !otp[index] &&
            index > 0
        ) {
            inputsRef.current[index - 1]?.focus();
        }

        if (
            e.key === "ArrowLeft" &&
            index > 0
        ) {
            inputsRef.current[index - 1]?.focus();
        }

        if (
            e.key === "ArrowRight" &&
            index < 5
        ) {
            inputsRef.current[index + 1]?.focus();
        }

    };


    const handlePaste = (e) => {

        const pasted = e.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, 6);

        if (!pasted) return;

        e.preventDefault();

        const updated = [
            ...pasted.split(""),
            ...Array(6 - pasted.length).fill("")
        ];

        setOtp(updated);

        inputsRef.current[
            Math.min(pasted.length, 5)
        ]?.focus();

        setError("");
    };


    const handleVerify = async (e) => {

        e.preventDefault();

        const code = otp.join("");

        if (code.length !== 6) {

            setError("Please enter all six digits.");

            return;
        }

        try {

            setLoading(true);

            setError("");

            const response = await customerApi.post(
                "/accounts/verify-email/",
                {
                    challenge_id: challenge.challenge_id,
                    otp: code
                }
            );

            if (response.data.success) {

                // Save token only after successful verification

                localStorage.setItem(
                    "user_token",
                    response.data.token
                );

                localStorage.setItem(
                    "customer",
                    JSON.stringify(response.data.user)
                );

                sessionStorage.removeItem(
                    "stam_verification"
                );

                setVerified(true);

                setSuccessMessage(
                    "Your STAM account is now verified."
                );

                setTimeout(() => {
                    navigate("/home", { replace: true });
                }, 1200);

            }

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Verification failed. Please try again."
            );

            if (
                err.response?.status === 429
            ) {
                setResendAvailable(true);
            }

        } finally {

            setLoading(false);

        }

    };


    const handleUpdateEmail = async (e) => {
        e.preventDefault();

        const trimmedEmail = newEmail.trim().toLowerCase();

        if (!trimmedEmail) {
            setError("Please enter your email address.");
            return;
        }

        if (trimmedEmail === challenge.email?.toLowerCase()) {
            setError("Please enter a different email address.");
            return;
        }

        try {
            setUpdatingEmail(true);
            setError("");
            setSuccessMessage("");

            const response = await customerApi.post(
                "/accounts/update-verification-email/",
                {
                    challenge_id: challenge.challenge_id,
                    email: trimmedEmail
                }
            );

            if (response.data.success) {

                const updatedChallenge = {
                    ...challenge,
                    email: response.data.email
                };

                // Update React state
                setChallenge(updatedChallenge);

                // Update session storage
                sessionStorage.setItem(
                    "stam_verification",
                    JSON.stringify(updatedChallenge)
                );

                // Clear previous OTP
                setOtp(["", "", "", "", "", ""]);

                // Reset OTP timer
                setSeconds(response.data.expires_in || 105);

                // Reset resend cooldown
                setResendCooldown(
                    response.data.resend_cooldown || 30
                );

                setResendAvailable(false);

                setShowEmailEditor(false);

                setSuccessMessage(
                    "Email updated successfully. A new OTP has been sent."
                );

                inputsRef.current[0]?.focus();
            }

        } catch (err) {

            console.error(
                "Email update error:",
                err.response?.data
            );

            const data = err.response?.data;

            const validationErrors = data?.errors
                ? Object.values(data.errors).flat().join(" ")
                : "";

            setError(
                data?.message ||
                validationErrors ||
                "Unable to update email. Please try again."
            );

        } finally {
            setUpdatingEmail(false);
        }
    };


    const handleResend = async () => {

        if (resending || resendCooldown > 0) return;

        try {

            setResending(true);

            setError("");

            setSuccessMessage("");

            const response = await customerApi.post(
                "/accounts/resend-email-otp/",
                {
                    challenge_id: challenge.challenge_id
                }
            );

            if (response.data.success) {

                setOtp(["", "", "", "", "", ""]);

                setSeconds(response.data.expires_in || 105);

                setResendCooldown(30);

                setResendAvailable(false);

                setSuccessMessage(
                    "A new verification code has been sent."
                );

                inputsRef.current[0]?.focus();
            }

        } catch (err) {

            const message = err.response?.data?.message ||
                "Unable to resend OTP.";

            setError(message);

            if (err.response?.status === 429) {

                setResendAvailable(true);
            }

        } finally {

            setResending(false);

        }

    };


    if (!challenge) return null;


    return (

        <main className="verify-page">

            <section className="verify-card">

                <header className="verify-header">

                    <Link to="/" className="verify-logo">

                        <Gamepad2 size={25} />

                        <span>STAM</span>

                    </Link>

                    <div className="verify-illustration">

                        <CheckCircle2 size={43} />

                    </div>

                </header>


                {!verified ? (

                    <div className="verify-content">

                        <h1>Verify Your Email</h1>

                        <div className="verify-email-section">

                            <p className="verify-description">
                                We sent a 6-digit verification code to
                                <strong>
                                    {" "}{challenge.email}
                                </strong>
                            </p>

                            {!showEmailEditor && (
                                <button
                                    type="button"
                                    className="verify-update-email-btn"
                                    onClick={() => {
                                        setNewEmail(challenge.email || "");
                                        setShowEmailEditor(true);
                                        setError("");
                                        setSuccessMessage("");
                                    }}
                                    disabled={loading || updatingEmail || verified}
                                >
                                    Update Email
                                </button>
                            )}

                            {showEmailEditor && (
                                <form
                                    className="verify-email-edit-form"
                                    onSubmit={handleUpdateEmail}
                                >
                                    <label htmlFor="newVerificationEmail">
                                        Enter your correct email
                                    </label>

                                    <input
                                        id="newVerificationEmail"
                                        type="email"
                                        className="form-control"
                                        placeholder="Enter new email address"
                                        value={newEmail}
                                        onChange={(e) => setNewEmail(e.target.value)}
                                        maxLength={254}
                                        required
                                    />

                                    <div className="verify-email-edit-actions">

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowEmailEditor(false);
                                                setError("");
                                            }}
                                            disabled={updatingEmail}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            disabled={updatingEmail}
                                        >
                                            {updatingEmail
                                                ? "Updating..."
                                                : "Update Email & Resend OTP"}
                                        </button>

                                    </div>
                                </form>
                            )}

                        </div>


                        <form onSubmit={handleVerify}>

                            <div
                                className="otp-inputs"
                                onPaste={handlePaste}
                            >

                                {otp.map((digit, index) => (

                                    <input
                                        key={index}
                                        ref={element => {
                                            inputsRef.current[index] = element;
                                        }}
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete={
                                            index === 0
                                                ? "one-time-code"
                                                : "off"
                                        }
                                        maxLength={1}
                                        value={digit}
                                        aria-label={`Digit ${index + 1} of 6`}
                                        onChange={(e) =>
                                            handleChange(
                                                index,
                                                e.target.value
                                            )
                                        }
                                        onKeyDown={(e) =>
                                            handleKeyDown(index, e)
                                        }
                                        required
                                    />

                                ))}

                            </div>


                            {error && (
                                <p className="verify-error">
                                    {error}
                                </p>
                            )}

                            {successMessage && (
                                <p className="verify-success">
                                    {successMessage}
                                </p>
                            )}


                            <div className="verify-timer-row">

                                <p>

                                    {seconds > 0
                                        ? "Code expires in"
                                        : "Code expired"}

                                    <strong>
                                        {" "}{formatTime(seconds)}
                                    </strong>

                                </p>

                                <button
                                    type="button"
                                    disabled={
                                        resendCooldown > 0 ||
                                        resending ||
                                        verified
                                    }
                                    onClick={handleResend}
                                >

                                    {resending ? "Sending..." :
                                        resendCooldown > 0
                                            ? `Resend (${resendCooldown}s)`
                                            : "Resend OTP"}

                                </button>

                            </div>


                            <button
                                className="verify-submit"
                                type="submit"
                                disabled={
                                    loading ||
                                    seconds === 0 ||
                                    otp.join("").length !== 6
                                }
                            >

                                {loading ? (
                                    <>
                                        <Loader2
                                            size={16}
                                            className="verify-spinner"
                                        />
                                        Verifying...
                                    </>
                                ) : (
                                    "Verify Email"
                                )}

                            </button>

                        </form>

                    </div>

                ) : (

                    <div className="verify-success-screen">

                        <CheckCircle2 size={45} />

                        <h2>Email Verified</h2>

                        <p>
                            Your STAM account is confirmed.
                            Redirecting to your home page...
                        </p>

                    </div>

                )}


                <footer className="verify-footer">

                    <Link to="/register">
                        <ArrowLeft size={15} />
                        Back to registration
                    </Link>

                </footer>

            </section>

        </main>

    );

}

export default VerifyEmail;
