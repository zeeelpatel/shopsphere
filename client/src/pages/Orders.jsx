import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const STEPS = ["Confirmed", "Shipped", "Delivered"];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [returnOrderId, setReturnOrderId] = useState(null);
  const [returnType, setReturnType] = useState("Replacement");
  const [returnReason, setReturnReason] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const fetchOrders = async () => {
    try {
      const res = await axios.get("/api/orders/my", {
        headers: { Authorization: "Bearer " + user.token },
      });
      setOrders(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchOrders();
  }, [user]);

  const handleReorder = (order) => {
    order.items.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        addToCart({
          _id: item.product,
          name: item.name,
          category: item.category,
          price: item.price,
          imageUrl: item.imageUrl,
        });
      }
    });
    navigate("/cart");
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await axios.put(
        `/api/orders/${orderId}/cancel`,
        {},
        { headers: { Authorization: "Bearer " + user.token } }
      );
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to cancel order");
    }
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    setSubmittingReturn(true);
    try {
      await axios.post(
        `/api/orders/${returnOrderId}/return`,
        { type: returnType, reason: returnReason },
        { headers: { Authorization: "Bearer " + user.token } }
      );
      setReturnOrderId(null);
      setReturnReason("");
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit return request");
    } finally {
      setSubmittingReturn(false);
    }
  };

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-4 d-print-none">My Orders</h2>

      {/* Printable Invoice View */}
      {selectedInvoice && (
        <div className="card border-2 border-dark rounded-4 p-4 mb-4 bg-white shadow">
          <div className="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
            <div>
              <h4 className="fw-bold mb-0">
                <i className="bi bi-bag-check-fill text-warning me-2"></i>ShopSphere Tax Invoice
              </h4>
              <small className="text-muted">GSTIN: 24AABCS1429B1Z5 • Surat, Gujarat, India</small>
            </div>
            <div className="d-flex gap-2 d-print-none">
              <button onClick={() => window.print()} className="btn btn-sm btn-dark">
                <i className="bi bi-printer me-1"></i>Print / Save PDF
              </button>
              <button onClick={() => setSelectedInvoice(null)} className="btn btn-sm btn-outline-secondary">
                Close
              </button>
            </div>
          </div>

          <div className="row mb-3 small">
            <div className="col-sm-6">
              <div><strong>Billed To:</strong> {user.fullName}</div>
              <div><strong>Email:</strong> {user.email}</div>
              <div><strong>Phone:</strong> {selectedInvoice.phone}</div>
              <div><strong>Shipping Address:</strong> {selectedInvoice.shippingAddress}</div>
            </div>
            <div className="col-sm-6 text-sm-end mt-2 mt-sm-0">
              <div><strong>Invoice / Order #:</strong> {selectedInvoice.orderNumber}</div>
              <div><strong>Date:</strong> {new Date(selectedInvoice.createdAt).toLocaleDateString("en-IN")}</div>
              <div><strong>Payment Mode:</strong> {selectedInvoice.paymentMethod}</div>
              <div><strong>Order Status:</strong> {selectedInvoice.status}</div>
            </div>
          </div>

          <table className="table table-bordered table-sm align-middle mb-3">
            <thead className="table-light">
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th className="text-center">Qty</th>
                <th className="text-end">Unit Price</th>
                <th className="text-end">Total</th>
              </tr>
            </thead>
            <tbody>
              {selectedInvoice.items.map((item, i) => (
                <tr key={i}>
                  <td>{item.name}</td>
                  <td className="small">
                    {item.category || "General"}
                    {item.category === "Electronics" && (
                      <span className="badge bg-warning-subtle text-dark ms-1">18% GST</span>
                    )}
                  </td>
                  <td className="text-center">{item.quantity}</td>
                  <td className="text-end">₹{item.price.toLocaleString("en-IN")}</td>
                  <td className="text-end">₹{(item.price * item.quantity).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="row justify-content-end">
            <div className="col-sm-6 col-md-5 small">
              <div className="d-flex justify-content-between mb-1">
                <span>Subtotal:</span>
                <span>₹{(selectedInvoice.subtotal || selectedInvoice.totalAmount).toLocaleString("en-IN")}</span>
              </div>
              {selectedInvoice.discountAmount > 0 && (
                <div className="d-flex justify-content-between mb-1 text-success">
                  <span>Discount ({selectedInvoice.couponCode}):</span>
                  <span>-₹{selectedInvoice.discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="d-flex justify-content-between mb-1">
                <span>GST (18% on Electronics only):</span>
                <span>₹{(selectedInvoice.gstAmount || 0).toLocaleString("en-IN")}</span>
              </div>
              <div className="d-flex justify-content-between fw-bold fs-6 border-top pt-2">
                <span>Grand Total Paid:</span>
                <span>₹{selectedInvoice.totalAmount.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order List */}
      <div className="d-print-none">
        {loading ? (
          <div className="text-center py-5"><div className="spinner-border"></div></div>
        ) : orders.length === 0 ? (
          <div className="alert alert-light border text-center py-4">No orders placed yet.</div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {orders.map((order) => {
              const currentStep = STEPS.indexOf(order.status);
              const isCancelled = order.status === "Cancelled";
              const req = order.returnRequest;
              const hasRequest = req && req.status && req.status !== "None";
              return (
                <div key={order._id} className="card border-0 shadow-sm rounded-4 p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center border-bottom pb-3 mb-3">
                    <div>
                      <span className="fw-bold fs-5 me-3">{order.orderNumber}</span>
                      <span className="text-muted small">
                        {new Date(order.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className={"badge " + (isCancelled ? "bg-danger" : "bg-primary")}>
                        {order.status}
                      </span>
                      <span className="fw-bold fs-5 mx-2">₹{order.totalAmount.toLocaleString("en-IN")}</span>
                      <button
                        onClick={() => handleReorder(order)}
                        className="btn btn-sm btn-dark"
                      >
                        <i className="bi bi-arrow-repeat me-1"></i>Reorder
                      </button>
                      <button
                        onClick={() => setSelectedInvoice(order)}
                        className="btn btn-sm btn-outline-dark"
                      >
                        <i className="bi bi-receipt me-1"></i>GST Invoice
                      </button>
                      {order.status === "Confirmed" && (
                        <button
                          onClick={() => handleCancelOrder(order._id)}
                          className="btn btn-sm btn-outline-danger"
                        >
                          Cancel Order
                        </button>
                      )}
                      {order.status === "Delivered" && !hasRequest && (
                        <button
                          onClick={() => {
                            setReturnOrderId(order._id);
                            setReturnType("Replacement");
                            setReturnReason("");
                          }}
                          className="btn btn-sm btn-outline-warning text-dark fw-semibold"
                        >
                          <i className="bi bi-arrow-return-left me-1"></i>Return / Replace
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Return/Replacement Status Banner */}
                  {hasRequest && (
                    <div className="alert alert-light border d-flex flex-wrap justify-content-between align-items-center py-2 mb-3 small">
                      <div>
                        <strong>{req.type} Request:</strong> {req.reason}
                        {req.adminNote && <div className="text-muted mt-1">Admin Note: {req.adminNote}</div>}
                      </div>
                      <span
                        className={
                          "badge " +
                          (req.status === "Approved"
                            ? "bg-success"
                            : req.status === "Rejected"
                            ? "bg-danger"
                            : "bg-warning text-dark")
                        }
                      >
                        {req.status}
                      </span>
                    </div>
                  )}

                  {/* Inline Return/Replacement Request Form */}
                  {returnOrderId === order._id && (
                    <form onSubmit={handleSubmitReturn} className="p-3 bg-light rounded-3 border mb-3">
                      <div className="fw-bold small mb-2">Request Return or Replacement</div>
                      <div className="row g-2">
                        <div className="col-sm-3">
                          <select
                            className="form-select form-select-sm"
                            value={returnType}
                            onChange={(e) => setReturnType(e.target.value)}
                          >
                            <option value="Replacement">Replacement</option>
                            <option value="Return">Return & Refund</option>
                          </select>
                        </div>
                        <div className="col-sm-6">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Reason (e.g. Damaged packaging, wrong size)"
                            value={returnReason}
                            onChange={(e) => setReturnReason(e.target.value)}
                            required
                          />
                        </div>
                        <div className="col-sm-3 d-flex gap-1">
                          <button type="submit" disabled={submittingReturn} className="btn btn-sm btn-dark flex-grow-1">
                            Submit
                          </button>
                          <button
                            type="button"
                            onClick={() => setReturnOrderId(null)}
                            className="btn btn-sm btn-outline-secondary"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* Order Tracking Progress Timeline */}
                  {!isCancelled && (
                    <div className="mb-3 px-2">
                      <div className="d-flex justify-content-between small fw-semibold mb-1">
                        {STEPS.map((step, idx) => (
                          <span
                            key={step}
                            className={idx <= currentStep ? "text-success" : "text-muted"}
                          >
                            <i
                              className={
                                "bi me-1 " +
                                (idx <= currentStep ? "bi-check-circle-fill" : "bi-circle")
                              }
                            ></i>
                            {step}
                          </span>
                        ))}
                      </div>
                      <div className="progress" style={{ height: "6px" }}>
                        <div
                          className="progress-bar bg-success"
                          style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  <div className="row g-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="col-md-6 d-flex align-items-center gap-2">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="rounded"
                          style={{ width: "45px", height: "45px", objectFit: "cover" }}
                        />
                        <div className="small">
                          <div className="fw-semibold">{item.name}</div>
                          <div className="text-muted">Qty: {item.quantity} × ₹{item.price.toLocaleString("en-IN")}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 pt-2 border-top small text-muted">
                    <strong>Deliver to:</strong> {order.shippingAddress} ({order.phone}) • <strong>Payment:</strong> {order.paymentMethod}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}