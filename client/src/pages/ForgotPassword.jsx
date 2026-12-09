import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const res = await axios.post("http://localhost:5000/api/auth/forgot-password", { email });
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <div className="text-center mb-3">
              <i className="bi bi-envelope-check-fill text-warning fs-1"></i>
              <h3 className="fw-bold mt-2">Forgot Password</h3>
              <p className="text-muted small">
                Enter your registered email and we will send you a password reset link.
              </p>
            </div>

            {message && (
              <div className="alert alert-success py-2 small">
                <i className="bi bi-check-circle-fill me-1"></i>
                {message}
              </div>
            )}
            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-dark w-100 py-2 fw-semibold"
              >
                {loading ? "Sending Link..." : "Send Reset Link"}
              </button>
            </form>

            <p className="text-center small mt-3 mb-0">
              Remembered your password? <Link to="/login">Back to Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
