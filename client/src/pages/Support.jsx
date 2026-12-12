import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

export default function Support() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [orderNumber, setOrderNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [myTickets, setMyTickets] = useState([]);

  const loadMyTickets = async () => {
    if (!user) return;
    try {
      const res = await axios.get("/api/support/my", {
        headers: { Authorization: "Bearer " + user.token },
      });
      setMyTickets(res.data);
    } catch {}
  };

  useEffect(() => {
    if (user) {
      setName(user.fullName || "");
      setEmail(user.email || "");
      loadMyTickets();
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const res = await axios.post("/api/support", {
        name,
        email,
        orderNumber,
        subject,
        message,
        userId: user?._id,
      });
      setSuccessMsg(`Support ticket ${res.data.ticketNumber} submitted! We'll reply via email shortly.`);
      setOrderNumber("");
      setSubject("");
      setMessage("");
      loadMyTickets();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to submit ticket");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4">
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <h3 className="fw-bold mb-1">
              <i className="bi bi-headset text-warning me-2"></i>Help & Customer Support
            </h3>
            <p className="text-muted small mb-3">
              Need help with an order, payment UTR verification, or product warranty? Raise a ticket below.
            </p>

            {successMsg && <div className="alert alert-success py-2 small">{successMsg}</div>}
            {errorMsg && <div className="alert alert-danger py-2 small">{errorMsg}</div>}

            <form onSubmit={handleSubmit}>
              <div className="row g-2 mb-3">
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="row g-2 mb-3">
                <div className="col-sm-5">
                  <label className="form-label small fw-semibold">Order # (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="ORD-123456"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                  />
                </div>
                <div className="col-sm-7">
                  <label className="form-label small fw-semibold">Subject</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Delivery status / Payment query"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">Message</label>
                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="Describe your issue in detail..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                ></textarea>
              </div>

              <button type="submit" disabled={submitting} className="btn btn-dark w-100 py-2 fw-semibold">
                {submitting ? "Submitting Ticket..." : "Submit Support Ticket"}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 p-4 h-100">
            <h5 className="fw-bold mb-3">Your Support Tickets</h5>
            {!user ? (
              <div className="alert alert-light border small">
                Sign in to view your submitted support tickets and admin replies here (replies are also sent to your email).
              </div>
            ) : myTickets.length === 0 ? (
              <p className="text-muted small">You have not raised any support tickets yet.</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {myTickets.map((t) => (
                  <div key={t._id} className="p-3 bg-light rounded-3 border">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="fw-bold small">{t.ticketNumber} • {t.subject}</span>
                      <span className={"badge " + (t.status === "Resolved" ? "bg-success" : "bg-warning text-dark")}>
                        {t.status}
                      </span>
                    </div>
                    <p className="small text-muted mb-2">{t.message}</p>
                    {t.adminReply ? (
                      <div className="p-2 bg-white rounded border-start border-4 border-success small">
                        <strong>ShopSphere Support:</strong> {t.adminReply}
                      </div>
                    ) : (
                      <div className="small text-muted fst-italic">Awaiting support team response...</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}