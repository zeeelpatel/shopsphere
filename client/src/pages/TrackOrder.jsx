import { useState } from "react";
import axios from "axios";

const STEPS = ["Confirmed", "Shipped", "Delivered"];

export default function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const res = await axios.post("/api/orders/track", { orderNumber, contact });
      setOrder(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not locate order.");
    } finally {
      setLoading(false);
    }
  };

  const currentStep = order ? STEPS.indexOf(order.status) : -1;
  const isCancelled = order?.status === "Cancelled";

  return (
    <div className="container py-4" style={{ maxWidth: "720px" }}>
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <h3 className="fw-bold mb-1">
          <i className="bi bi-truck text-warning me-2"></i>Track Your Order
        </h3>
        <p className="text-muted small mb-3">
          Enter your ShopSphere Order Number and the Phone Number or Email used during checkout.
        </p>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleTrack} className="row g-2">
          <div className="col-sm-5">
            <input
              type="text"
              className="form-control text-uppercase"
              placeholder="Order # (e.g. ORD-123456)"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              required
            />
          </div>
          <div className="col-sm-4">
            <input
              type="text"
              className="form-control"
              placeholder="Phone or Email"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
            />
          </div>
          <div className="col-sm-3">
            <button type="submit" disabled={loading} className="btn btn-dark w-100 fw-semibold">
              {loading ? "Checking..." : "Track Order"}
            </button>
          </div>
        </form>
      </div>

      {order && (
        <div className="card border-0 shadow-sm rounded-4 p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center border-bottom pb-3 mb-3">
            <div>
              <h5 className="fw-bold mb-0">{order.orderNumber}</h5>
              <small className="text-muted">
                Placed on {new Date(order.createdAt).toLocaleDateString("en-IN")}
              </small>
            </div>
            <span className={"badge fs-6 " + (isCancelled ? "bg-danger" : "bg-primary")}>
              {order.status}
            </span>
          </div>

          {!isCancelled && (
            <div className="mb-4">
              <div className="d-flex justify-content-between small fw-semibold mb-1">
                {STEPS.map((step, idx) => (
                  <span key={step} className={idx <= currentStep ? "text-success" : "text-muted"}>
                    <i
                      className={
                        "bi me-1 " + (idx <= currentStep ? "bi-check-circle-fill" : "bi-circle")
                      }
                    ></i>
                    {step}
                  </span>
                ))}
              </div>
              <div className="progress" style={{ height: "8px" }}>
                <div
                  className="progress-bar bg-success"
                  style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
                ></div>
              </div>
            </div>
          )}

          <div className="d-flex flex-column gap-2 mb-3">
            {order.items.map((item, idx) => (
              <div key={idx} className="d-flex align-items-center justify-content-between border-bottom pb-2">
                <div className="d-flex align-items-center gap-2">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="rounded"
                    style={{ width: "44px", height: "44px", objectFit: "cover" }}
                  />
                  <div className="small">
                    <div className="fw-bold">{item.name}</div>
                    <div className="text-muted">Qty: {item.quantity}</div>
                  </div>
                </div>
                <span className="fw-bold small">
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          <div className="small text-muted">
            <div><strong>Shipping Address:</strong> {order.shippingAddress}</div>
            <div><strong>Payment:</strong> {order.paymentMethod} • <strong>Total:</strong> ₹{order.totalAmount.toLocaleString("en-IN")}</div>
          </div>
        </div>
      )}
    </div>
  );
}