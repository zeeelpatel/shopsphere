import { useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, login, updateSavedAddresses } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrText, setAddrText] = useState("");
  const [addingAddr, setAddingAddr] = useState(false);

  if (!user) return <Navigate to="/login" />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (password && password !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const payload = { fullName, email };
      if (password) payload.password = password;

      const res = await axios.put("http://localhost:5000/api/auth/profile", payload, {
        headers: { Authorization: "Bearer " + user.token },
      });

      login(res.data);
      setPassword("");
      setConfirmPassword("");
      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setAddingAddr(true);
    try {
      const res = await axios.post(
        "http://localhost:5000/api/auth/addresses",
        { label: addrLabel, phone: addrPhone, address: addrText },
        { headers: { Authorization: "Bearer " + user.token } }
      );
      updateSavedAddresses(res.data.savedAddresses);
      setAddrPhone("");
      setAddrText("");
    } catch (err) {
      console.error(err);
    } finally {
      setAddingAddr(false);
    }
  };

  const handleDeleteAddress = async (addrId) => {
    try {
      const res = await axios.delete(
        `http://localhost:5000/api/auth/addresses/${addrId}`,
        { headers: { Authorization: "Bearer " + user.token } }
      );
      updateSavedAddresses(res.data.savedAddresses);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container py-5">
      <div className="row g-4 justify-content-center">
        {/* Left: Edit Account Details */}
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <div className="d-flex align-items-center gap-3 mb-4 pb-3 border-bottom">
              <div
                className="rounded-circle bg-dark text-warning d-flex align-items-center justify-content-center fw-bold fs-4"
                style={{ width: "56px", height: "56px" }}
              >
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4 className="fw-bold mb-0">Edit Profile</h4>
                <span className="badge bg-secondary text-uppercase">{user.role}</span>
              </div>
            </div>

            {message && <div className="alert alert-success py-2 small">{message}</div>}
            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <hr className="my-4" />
              <p className="text-muted small mb-3">
                Leave password blank if you do not want to change it.
              </p>

              <div className="mb-3">
                <label className="form-label fw-semibold small">New Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold small">Confirm New Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button type="submit" disabled={saving} className="btn btn-dark w-100 py-2 fw-semibold">
                {saving ? "Saving Changes..." : "Save Profile Changes"}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Saved Addresses Book */}
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <h4 className="fw-bold mb-1">
              <i className="bi bi-geo-alt-fill text-warning me-2"></i>Saved Addresses
            </h4>
            <p className="text-muted small mb-4">
              Save delivery addresses here for 1-click selection during checkout.
            </p>

            {user.savedAddresses?.length > 0 ? (
              <div className="d-flex flex-column gap-2 mb-4">
                {user.savedAddresses.map((addr) => (
                  <div
                    key={addr._id}
                    className="p-3 border rounded-3 d-flex justify-content-between align-items-start bg-light"
                  >
                    <div>
                      <span className="badge bg-dark me-2">{addr.label}</span>
                      <span className="small fw-semibold">{addr.phone}</span>
                      <div className="small text-muted mt-1">{addr.address}</div>
                    </div>
                    <button
                      onClick={() => handleDeleteAddress(addr._id)}
                      className="btn btn-sm btn-outline-danger"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="alert alert-light border small mb-4">
                No saved addresses yet. Add one below!
              </div>
            )}

            <form onSubmit={handleAddAddress} className="border-top pt-3">
              <h6 className="fw-bold mb-3">Add New Address</h6>
              <div className="row g-2 mb-2">
                <div className="col-4">
                  <select
                    className="form-select form-select-sm"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="col-8">
                  <input
                    type="tel"
                    className="form-control form-control-sm"
                    placeholder="Phone Number"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mb-3">
                <textarea
                  className="form-control form-control-sm"
                  rows="2"
                  placeholder="Full Street Address, City, State, PIN"
                  value={addrText}
                  onChange={(e) => setAddrText(e.target.value)}
                  required
                ></textarea>
              </div>
              <button type="submit" disabled={addingAddr} className="btn btn-sm btn-warning fw-semibold w-100">
                {addingAddr ? "Saving..." : "+ Save Address"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
