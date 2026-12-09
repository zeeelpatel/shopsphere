import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

export default function OrderSuccess() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/orders/my", {
          headers: { Authorization: "Bearer " + user.token },
        });
        const matched = res.data.find((o) => o._id === id);
        setOrder(matched || res.data[0] || null);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (user) fetchOrder();
  }, [id, user]);

  if (loading) {
    return <div className="container py-5 text-center"><div className="spinner-border"></div></div>;
  }

  const estimatedDelivery = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toLocaleDateString(
    "en-IN",
    { weekday: "short", month: "short", day: "numeric" }
  );

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm rounded-4 p-4 p-md-5 text-center">
            <div className="mb-3">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success-subtle text-success"
                style={{ width: "76px", height: "76px" }}
              >
                <i className="bi bi-check-circle-fill display-4"></i>
              </span>
            </div>

            <span className="badge bg-warning text-dark mx-auto mb-2">Order Confirmed</span>
            <h2 className="fw-bold">Thank you for shopping with ShopSphere!</h2>
            <p className="text-muted">
              Your order has been placed and is being prepared for dispatch.
            </p>

            {order && (
              <div className="bg-light rounded-4 p-4 text-start my-4 border">
                <div className="d-flex justify-content-between border-bottom pb-2 mb-3">
                  <div>
                    <div className="small text-muted">Order Number</div>
                    <div className="fw-bold fs-5">{order.orderNumber}</div>
                  </div>
                  <div className="text-end">
                    <div className="small text-muted">Estimated Delivery</div>
                    <div className="fw-bold text-success">{estimatedDelivery}</div>
                  </div>
                </div>

                {order.items.map((item, idx) => (
                  <div key={idx} className="d-flex justify-content-between small mb-2">
                    <span>{item.name} × {item.quantity}</span>
                    <span className="fw-semibold">₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                  </div>
                ))}

                <hr />
                <div className="d-flex justify-content-between fw-bold fs-5">
                  <span>Total Paid ({order.paymentMethod})</span>
                  <span>₹{order.totalAmount.toLocaleString("en-IN")}</span>
                </div>
              </div>
            )}

            <div className="d-flex flex-wrap justify-content-center gap-3">
              <Link to="/orders" className="btn btn-dark px-4 py-2 fw-semibold">
                <i className="bi bi-truck me-2"></i>Track Order & GST Invoice
              </Link>
              <Link to="/" className="btn btn-outline-secondary px-4 py-2">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
