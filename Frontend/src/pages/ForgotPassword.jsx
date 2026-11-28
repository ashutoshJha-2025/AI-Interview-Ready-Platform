import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import api from "../api.js";
import { showError, showSuccess, showWarning } from "../components/ToastMessageBox.jsx";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [codeSent, setCodeSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const requestResetCode = async (event) => {
        event.preventDefault();
        if (!email.trim()) {
            showWarning("Enter your account email");
            return;
        }

        setLoading(true);
        try {
            const response = await api.post("/api/auth-user/forgot-password", { email });
            showSuccess(response.data?.message || "If an account exists, a reset code will be sent");
            setCodeSent(true);
        } catch (error) {
            showError(error.response?.data?.message || error.message || "Could not request a reset code");
        } finally {
            setLoading(false);
        }
    };

    const resetPassword = async (event) => {
        event.preventDefault();
        if (otp.length !== 6) {
            showWarning("Enter the 6-digit reset code");
            return;
        }
        if (newPassword.length < 8) {
            showWarning("Password must be at least 8 characters long");
            return;
        }
        if (newPassword !== confirmPassword) {
            showWarning("Passwords do not match");
            return;
        }

        setLoading(true);
        try {
            const response = await api.post("/api/auth-user/reset-password", {
                email,
                otp,
                newPassword,
            });
            showSuccess(response.data?.message || "Password reset successfully");
            localStorage.removeItem("isAuth");
            window.dispatchEvent(new Event("auth-change"));
            navigate("/login");
        } catch (error) {
            showError(error.response?.data?.message || error.message || "Could not reset password");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#FAF6EF] px-4 py-10">
            <section className="w-full max-w-md rounded-3xl border border-[#EDE6D4] bg-white p-7 shadow-lg sm:p-9">
                <h1 className="text-2xl font-bold text-[#292524]">Reset your password</h1>
                <p className="mt-2 text-sm leading-6 text-[#78716C]">
                    {codeSent
                        ? "Enter the code sent to your email and choose a new password."
                        : "Enter your account email and we'll send you a password reset code."}
                </p>

                <form
                    onSubmit={codeSent ? resetPassword : requestResetCode}
                    className="mt-6 space-y-4"
                >
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-[#57534E]">Email</span>
                        <span className="flex items-center gap-2 rounded-xl border border-[#E7E1D3] bg-[#FAF6EF]/50 px-3.5 py-2.5">
                            <Mail size={16} className="shrink-0 text-[#A8A29E]" />
                            <input
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                readOnly={codeSent}
                                required
                                placeholder="you@example.com"
                                className="w-full bg-transparent text-sm text-[#292524] outline-none read-only:opacity-70"
                            />
                        </span>
                    </label>

                    {codeSent && (
                        <>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-medium text-[#57534E]">Reset code</span>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    value={otp}
                                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
                                    required
                                    placeholder="6-digit code"
                                    className="w-full rounded-xl border border-[#E7E1D3] bg-[#FAF6EF]/50 px-4 py-3 text-center text-sm tracking-[0.3em] text-[#292524] outline-none focus:border-[#0B4D3B] focus:ring-2 focus:ring-[#0B4D3B]/15"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-medium text-[#57534E]">New password</span>
                                <span className="flex items-center gap-2 rounded-xl border border-[#E7E1D3] bg-[#FAF6EF]/50 px-3.5 py-2.5">
                                    <Lock size={16} className="shrink-0 text-[#A8A29E]" />
                                    <input
                                        type="password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        value={newPassword}
                                        onChange={(event) => setNewPassword(event.target.value)}
                                        required
                                        placeholder="At least 8 characters"
                                        className="w-full bg-transparent text-sm text-[#292524] outline-none"
                                    />
                                </span>
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-sm font-medium text-[#57534E]">Confirm new password</span>
                                <span className="flex items-center gap-2 rounded-xl border border-[#E7E1D3] bg-[#FAF6EF]/50 px-3.5 py-2.5">
                                    <Lock size={16} className="shrink-0 text-[#A8A29E]" />
                                    <input
                                        type="password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        value={confirmPassword}
                                        onChange={(event) => setConfirmPassword(event.target.value)}
                                        required
                                        placeholder="Re-enter new password"
                                        className="w-full bg-transparent text-sm text-[#292524] outline-none"
                                    />
                                </span>
                            </label>
                        </>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-xl bg-[#0B4D3B] px-4 py-3 text-sm font-semibold text-[#F8E7C9] transition-colors hover:bg-[#073C2E] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading
                            ? (codeSent ? "Resetting password..." : "Sending code...")
                            : (codeSent ? "Reset password" : "Send reset code")}
                    </button>
                </form>

                <p className="mt-5 text-center text-sm text-[#78716C]">
                    Remembered your password?{" "}
                    <Link to="/login" className="font-semibold text-[#0B4D3B] hover:text-[#C9A24B]">
                        Sign in
                    </Link>
                </p>
            </section>
        </main>
    );
};

export default ForgotPassword;
