import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [step, setStep] = useState(1); // 1 = details, 2 = 6-digit OTP
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setIsDuplicate(false);
    setLoading(true);

    try {
      const res = await axios.post("/api/auth/send-otp", {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      setInfo(res.data.message || "Verification OTP sent to your email.");
      setStep(2);
      setResendCooldown(30);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to send verification code";
      setError(msg);
      if (msg.toLowerCase().includes("already registered")) {
        setIsDuplicate(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await axios.post("/api/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      login(res.data);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <h3 className="fw-bold text-center mb-2">
              {step === 1 ? "Create Account" : "Verify Your Email"}
            </h3>
            <p className="text-muted text-center small mb-3">
              {step === 1
                ? "We'll send a 6-digit OTP to verify your email address."
                : `Enter the 6-digit code sent to ${email.trim().toLowerCase()}`}
            </p>

            {info && (
              <div className="alert alert-success py-2 small">
                <i className="bi bi-envelope-check-fill me-1"></i>
                {info}
              </div>
            )}

            {error && (
              <div className="alert alert-danger py-2 small d-flex flex-column gap-2">
                <div>
                  <i className="bi bi-exclamation-triangle-fill me-1"></i>
                  {error}
                </div>
                {isDuplicate && (
                  <Link to="/login" className="btn btn-sm btn-outline-danger align-self-start">
                    Sign In with this Email
                  </Link>
                )}
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleSendOtp}>
                <div className="mb-3">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                      setIsDuplicate(false);
                    }}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-warning w-100 py-2 fw-semibold"
                >
                  {loading ? "Sending OTP..." : "Send Verification OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp}>
                <div className="mb-3">
                  <label className="form-label">6-Digit Verification Code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="••••••"
                    className="form-control form-control-lg text-center fw-bold"
                    style={{ letterSpacing: "0.4em" }}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    required
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="btn btn-dark w-100 py-2 fw-semibold"
                >
                  {loading ? "Verifying..." : "Verify & Create Account"}
                </button>

                <div className="d-flex justify-content-between align-items-center mt-3 small">
                  <button
                    type="button"
                    className="btn btn-link p-0 small text-decoration-none"
                    onClick={() => {
                      setStep(1);
                      setOtp("");
                      setError("");
                      setInfo("");
                    }}
                  >
                    Change Email
                  </button>
                  <button
                    type="button"
                    disabled={loading || resendCooldown > 0}
                    className="btn btn-link p-0 small text-decoration-none"
                    onClick={handleSendOtp}
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
                  </button>
                </div>
              </form>
            )}

            <p className="text-center small mt-3 mb-0">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}