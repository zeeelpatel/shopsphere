import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export default function Cart() {
  const { cart, addToCart, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();
  const [savedForLater, setSavedForLater] = useState(() => JSON.parse(localStorage.getItem('shopsphere_saved_cart') || '[]'));
  const { user } = useAuth();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [upiId, setUpiId] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [availablePoints, setAvailablePoints] = useState(user?.rewardPoints ?? 0);
  const [redeemPoints, setRedeemPoints] = useState(false);

  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const discountedSubtotal = Math.max(0, cartTotal - discount);

  const electronicsSubtotal = cart
    .filter((item) => item.category === "Electronics")
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  const discountRatio = cartTotal > 0 ? discountedSubtotal / cartTotal : 1;
  const taxableElectronicsAmount = electronicsSubtotal * discountRatio;
  const gstAmount = Math.round(taxableElectronicsAmount * 0.18);
  const prePointsTotal = discountedSubtotal + gstAmount;
  const pointsDiscount = redeemPoints ? Math.min(availablePoints, prePointsTotal) : 0;
  const finalTotal = Math.max(0, prePointsTotal - pointsDiscount);

  const handleSaveForLater = (item) => {
    const updated = [item, ...savedForLater.filter((s) => s._id !== item._id)];
    setSavedForLater(updated);
    localStorage.setItem("shopsphere_saved_cart", JSON.stringify(updated));
    removeFromCart(item._id);
  };

  const handleMoveBackToCart = (item) => {
    addToCart(item);
    const updated = savedForLater.filter((s) => s._id !== item._id);
    setSavedForLater(updated);
    localStorage.setItem("shopsphere_saved_cart", JSON.stringify(updated));
  };

  const handleRemoveSavedItem = (id) => {
    const updated = savedForLater.filter((s) => s._id !== id);
    setSavedForLater(updated);
    localStorage.setItem("shopsphere_saved_cart", JSON.stringify(updated));
  };

  const handleApplyCoupon = async () => {
    setCouponError("");
    if (!user) {
      setCouponError("Please log in to apply a coupon.");
      return;
    }
    try {
      const res = await axios.post(
        "/api/orders/validate-coupon",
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

  const submitOrder = async (paymentId = "") => {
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
        "/api/orders",
        {
          items,
          subtotal: cartTotal,
          couponCode: appliedCoupon?.code || "",
          discountAmount: discount,
          gstAmount,
          pointsRedeemed: pointsDiscount,
          giftWrap,
          giftMessage,
          deliveryInstructions,
          totalAmount: finalTotal,
          shippingAddress,
          phone,
          paymentMethod,
          paymentId,
        },
        { headers: { Authorization: "Bearer " + user.token } }
      );

      setShowPaymentModal(false);
      clearCart();
      navigate(`/order-success/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Checkout failed");
      setShowPaymentModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }

    if (paymentMethod === "Cash on Delivery") {
      await submitOrder();
    } else {
      setPaymentError("");
      setShowPaymentModal(true);
    }
  };

  const handleConfirmOnlinePayment = async (e) => {
    e.preventDefault();
    setPaymentError("");

    if (paymentMethod === "UPI" && !upiId.includes("@")) {
      setPaymentError("Enter a valid UPI ID (e.g., name@okaxis or name@upi).");
      return;
    }
    if (paymentMethod === "Credit / Debit Card") {
      const digits = cardNumber.replace(/\s+/g, "");
      if (digits.length < 12 || cardCvv.length < 3 || !cardExpiry.includes("/")) {
        setPaymentError("Enter valid card details (12–16 digit number, MM/YY, and CVV).");
        return;
      }
    }

    const generatedRef = "PAY-" + Date.now().toString().slice(-7);
    await submitOrder(generatedRef);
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
            <h2 className="fw-bold mb-3">Shopping Cart</h2>

      {/* Express Shipping & +25 Bonus Points Milestone Bar */}
      <div className="card border-0 shadow-sm rounded-4 p-3 mb-4 bg-white">
        <div className="d-flex justify-content-between align-items-center small fw-semibold mb-1">
          {cartTotal >= 2000 ? (
            <span className="text-success">
              <i className="bi bi-patch-check-fill me-1"></i>
              Unlocked: Free Express Delivery + 25 Bonus Reward Points!
            </span>
          ) : (
            <span>
              Add <strong>₹{(2000 - cartTotal).toLocaleString("en-IN")}</strong> more to unlock{" "}
              <span className="text-success">Free Express Delivery + 25 Bonus Points</span>
            </span>
          )}
          <span>{Math.min(100, Math.round((cartTotal / 2000) * 100))}%</span>
        </div>
        <div className="progress" style={{ height: "7px" }}>
          <div
            className="progress-bar bg-success"
            style={{ width: `${Math.min(100, Math.round((cartTotal / 2000) * 100))}%` }}
          ></div>
        </div>
      </div>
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
                    className="btn btn-sm btn-outline-secondary ms-2"
                    onClick={() => handleSaveForLater(item)}
                    title="Save for Later"
                  >
                    Save for Later
                  </button>
                  <button
                    className="btn btn-sm btn-outline-danger ms-1"
                    onClick={() => removeFromCart(item._id)}
                  >
                    <i className="bi bi-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Saved For Later Shelf */}
          {savedForLater.length > 0 && (
            <div className="card border-0 shadow-sm rounded-4 p-3 mt-4">
              <h6 className="fw-bold mb-3">
                <i className="bi bi-bookmark-heart text-warning me-2"></i>
                Saved for Later ({savedForLater.length})
              </h6>
              {savedForLater.map((item) => (
                <div
                  key={item._id}
                  className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom py-2"
                >
                  <div className="d-flex align-items-center gap-2">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="rounded"
                      style={{ width: "48px", height: "48px", objectFit: "cover" }}
                    />
                    <div className="small">
                      <div className="fw-bold">{item.name}</div>
                      <div className="text-muted">₹{item.price.toLocaleString("en-IN")}</div>
                    </div>
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      onClick={() => handleMoveBackToCart(item)}
                      className="btn btn-sm btn-dark"
                    >
                      Move to Cart
                    </button>
                    <button
                      onClick={() => handleRemoveSavedItem(item._id)}
                      className="btn btn-sm btn-outline-danger"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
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

            {user && availablePoints > 0 && (
              <div className="p-2 px-3 bg-warning-subtle border border-warning rounded-3 mb-3 d-flex justify-content-between align-items-center">
                <div className="small">
                  <div className="fw-bold text-dark">
                    <i className="bi bi-award-fill text-warning me-1"></i>
                    Use {availablePoints} Reward Points
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.75rem" }}>1 Point = ₹1 instant savings</div>
                </div>
                <div className="form-check form-switch mb-0">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={redeemPoints}
                    onChange={(e) => setRedeemPoints(e.target.checked)}
                    id="redeemPointsSwitch"
                  />
                </div>
              </div>
            )}

            <div className="d-flex justify-content-between mb-2">              <span className="text-muted">Subtotal</span>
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
            {pointsDiscount > 0 && (
              <div className="d-flex justify-content-between mb-2 text-success">
                <span>Reward Points Redeemed</span>
                <span>-₹{pointsDiscount.toLocaleString("en-IN")}</span>
              </div>
            )}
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
                  <label className="form-label small fw-semibold">Delivery Instructions (Optional)</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="e.g. Ring doorbell, leave at security gate"
                    value={deliveryInstructions}
                    onChange={(e) => setDeliveryInstructions(e.target.value)}
                  />
                </div>
                <div className="mb-3 p-2 px-3 bg-light rounded-3 border">
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="giftWrapCheck"
                      checked={giftWrap}
                      onChange={(e) => setGiftWrap(e.target.checked)}
                    />
                    <label className="form-check-label small fw-semibold" htmlFor="giftWrapCheck">
                      <i className="bi bi-gift text-danger me-1"></i>Add Complimentary Gift Wrap
                    </label>
                  </div>
                  {giftWrap && (
                    <input
                      type="text"
                      className="form-control form-control-sm mt-2"
                      placeholder="Write a personal gift note..."
                      value={giftMessage}
                      onChange={(e) => setGiftMessage(e.target.value)}
                    />
                  )}
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Payment Method</label>
                  <select
                    className="form-select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="Cash on Delivery">Cash on Delivery</option>
                    <option value="UPI">UPI (QR / UPI ID)</option>
                    <option value="Credit / Debit Card">Credit / Debit Card</option>
                  </select>
                </div>
                <button type="submit" disabled={submitting} className="btn btn-dark w-100 py-2 fw-semibold">
                  {submitting
                    ? "Placing Order..."
                    : paymentMethod === "Cash on Delivery"
                    ? "Place Order"
                    : `Proceed to Pay ₹${finalTotal.toLocaleString("en-IN")}`}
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

      {/* Interactive Online Payment Gateway Modal */}
      {showPaymentModal && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: "rgba(0,0,0,0.6)", zIndex: 1055 }}
        >
          <div className="card border-0 shadow-lg rounded-4 p-4" style={{ maxWidth: "420px", width: "100%" }}>
            <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0">
                  <i className="bi bi-shield-check text-success me-2"></i>ShopSphere Secure Pay
                </h5>
                <small className="text-muted">{paymentMethod}</small>
              </div>
              <button
                type="button"
                className="btn-close"
                disabled={submitting}
                onClick={() => setShowPaymentModal(false)}
              ></button>
            </div>

            <div className="bg-light rounded-3 p-3 d-flex justify-content-between align-items-center mb-3">
              <span className="small text-muted">Amount Payable</span>
              <span className="fs-4 fw-bold text-dark">₹{finalTotal.toLocaleString("en-IN")}</span>
            </div>

            {paymentError && <div className="alert alert-danger py-2 small">{paymentError}</div>}

            <form onSubmit={handleConfirmOnlinePayment}>
              {paymentMethod === "UPI" ? (
                <>
                  <div className="text-center mb-3">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
                        `upi://pay?pa=shopsphere@upi&pn=ShopSphere&am=${finalTotal}&cu=INR`
                      )}`}
                      alt="UPI QR Code"
                      className="border rounded-3 p-2 bg-white"
                      style={{ width: "150px", height: "150px" }}
                    />
                    <div className="small text-muted mt-1">Scan with any UPI app or enter UPI ID below</div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Your UPI ID</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="yourname@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      required
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Card Number</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="4532 0151 1283 0366"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      required
                    />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Expiry (MM/YY)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="08/29"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">CVV</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="•••"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <button type="submit" disabled={submitting} className="btn btn-dark w-100 py-2 fw-semibold">
                {submitting ? "Verifying Payment..." : `Authorize & Pay ₹${finalTotal.toLocaleString("en-IN")}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}