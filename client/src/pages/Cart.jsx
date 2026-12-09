import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");

  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const discountedSubtotal = Math.max(0, cartTotal - discount);

  const electronicsSubtotal = cart
    .filter((item) => item.category === "Electronics")
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  const discountRatio = cartTotal > 0 ? discountedSubtotal / cartTotal : 1;
  const taxableElectronicsAmount = electronicsSubtotal * discountRatio;
  const gstAmount = Math.round(taxableElectronicsAmount * 0.18);
  const finalTotal = discountedSubtotal + gstAmount;

  const handleApplyCoupon = async () => {
    setCouponError("");
    if (!user) {
      setCouponError("Please log in to apply a coupon.");
      return;
    }
    try {
      const res = await axios.post(
        "http://localhost:5000/api/orders/validate-coupon",
        { code: couponInput, subtotal: cartTotal },
        { headers: { Authorization: "Bearer " + user.token } }
      );
      setAppliedCoupon(res.data);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.message || "Invalid coupon");
    }
  };

  const handleSelectSavedAddress = (addr) => {
    setPhone(addr.phone);
    setShippingAddress(addr.address);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const items = cart.map((item) => ({
        product: item._id,
        name: item.name,
        category: item.category || "",
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.imageUrl,
      }));

      const res = await axios.post(
        "http://localhost:5000/api/orders",
        {
          items,
          subtotal: cartTotal,
          couponCode: appliedCoupon?.code || "",
          discountAmount: discount,
          gstAmount,
          totalAmount: finalTotal,
          shippingAddress,
          phone,
          paymentMethod,
        },
        { headers: { Authorization: "Bearer " + user.token } }
      );

      clearCart();
      navigate(`/order-success/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="container py-5 text-center">
        <i className="bi bi-cart-x display-1 text-muted"></i>
        <h3 className="mt-3">Your cart is empty</h3>
        <p className="text-muted">Browse the storefront and add some products first.</p>
        <Link to="/" className="btn btn-dark mt-2">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-4">Shopping Cart</h2>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm rounded-4 p-3">
            {cart.map((item) => (
              <div
                key={item._id}
                className="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom py-3"
              >
                <div className="d-flex align-items-center gap-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="rounded-3 flex-shrink-0"
                    style={{ width: "64px", height: "64px", objectFit: "cover" }}
                  />
                  <div>
                    <h6 className="fw-bold mb-1">{item.name}</h6>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="text-muted">₹{item.price.toLocaleString("en-IN")}</span>
                      <span className="badge bg-light text-secondary border" style={{ fontSize: "0.7rem" }}>
                        {item.category}
                      </span>
                      {item.category === "Electronics" && (
                        <span className="badge bg-warning-subtle text-dark border border-warning" style={{ fontSize: "0.7rem" }}>
                          +18% GST
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2 ms-auto">
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => updateQuantity(item._id, item.quantity - 1)}
                  >-</button>
                  <span className="px-2 fw-bold">{item.quantity}</span>
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => updateQuantity(item._id, item.quantity + 1)}
                  >+</button>
                  <button
                    className="btn btn-sm btn-outline-danger ms-2"
                    onClick={() => removeFromCart(item._id)}
                  >
                    <i className="bi bi-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <h5 className="fw-bold mb-3">Order Summary</h5>

            <div className="mb-3">
              <label className="form-label small fw-semibold">Promo Code</label>
              <div className="input-group input-group-sm">
                <input
                  type="text"
                  className="form-control text-uppercase"
                  placeholder="WELCOME10 / SHOP200"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                />
                <button type="button" onClick={handleApplyCoupon} className="btn btn-dark">
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <div className="text-success small mt-1">
                  <i className="bi bi-tag-fill me-1"></i>
                  {appliedCoupon.label} (-₹{appliedCoupon.discount.toLocaleString("en-IN")})
                </div>
              )}
              {couponError && <div className="text-danger small mt-1">{couponError}</div>}
            </div>

            <div className="d-flex justify-content-between mb-2">
              <span className="text-muted">Subtotal</span>
              <span className="fw-bold">₹{cartTotal.toLocaleString("en-IN")}</span>
            </div>
            {discount > 0 && (
              <div className="d-flex justify-content-between mb-2 text-success">
                <span>Discount ({appliedCoupon.code})</span>
                <span>-₹{discount.toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="d-flex justify-content-between mb-2">
              <span className="text-muted">
                GST {gstAmount > 0 ? "(18% on Electronics)" : "(Electronics only)"}
              </span>
              <span>₹{gstAmount.toLocaleString("en-IN")}</span>
            </div>
            <div className="d-flex justify-content-between mb-3">
              <span className="text-muted">Shipping</span>
              <span className="text-success fw-semibold">Free</span>
            </div>
            <hr />
            <div className="d-flex justify-content-between fs-5 fw-bold mb-4">
              <span>Grand Total</span>
              <span>₹{finalTotal.toLocaleString("en-IN")}</span>
            </div>

            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            {user ? (
              <form onSubmit={handleCheckout}>
                {user.savedAddresses?.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-primary">
                      Quick Fill from Saved Addresses
                    </label>
                    <div className="d-flex flex-wrap gap-1">
                      {user.savedAddresses.map((addr) => (
                        <button
                          type="button"
                          key={addr._id}
                          onClick={() => handleSelectSavedAddress(addr)}
                          className="btn btn-sm btn-outline-secondary"
                        >
                          <i className="bi bi-geo-alt me-1"></i>{addr.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label small fw-semibold">Phone Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Shipping Address</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Flat, Street, City, PIN"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    required
                  ></textarea>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Payment Method</label>
                  <select
                    className="form-select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="Cash on Delivery">Cash on Delivery</option>
                    <option value="UPI">UPI</option>
                    <option value="Credit / Debit Card">Credit / Debit Card</option>
                  </select>
                </div>
                <button type="submit" disabled={submitting} className="btn btn-dark w-100 py-2 fw-semibold">
                  {submitting ? "Placing Order..." : "Place Order"}
                </button>
              </form>
            ) : (
              <Link to="/login" className="btn btn-warning w-100 fw-semibold">
                Login to Checkout
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
