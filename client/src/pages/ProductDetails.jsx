import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user, toggleWishlist } = useAuth();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [reviewErr, setReviewErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [questionInput, setQuestionInput] = useState("");
  const [answerInputs, setAnswerInputs] = useState({});
  const [alertEmail, setAlertEmail] = useState(user?.email || "");
  const [alertMsg, setAlertMsg] = useState("");
  const [priceAlertEmail, setPriceAlertEmail] = useState(user?.email || "");
  const [priceAlertMsg, setPriceAlertMsg] = useState("");
  const [showPriceAlertForm, setShowPriceAlertForm] = useState(false);
  const [showEmiTable, setShowEmiTable] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`/api/products/${id}`);
        const prod = res.data;
        setProduct(prod);
        setSelectedImage((prod.images && prod.images[0]) || prod.imageUrl);

        const prev = JSON.parse(localStorage.getItem("shopsphere_recent") || "[]");
        const filtered = prev.filter((item) => item._id !== prod._id);
        const updatedRecent = [
          { _id: prod._id, name: prod.name, price: prod.price, imageUrl: prod.imageUrl },
          ...filtered,
        ].slice(0, 6);
        localStorage.setItem("shopsphere_recent", JSON.stringify(updatedRecent));

        const relRes = await axios.get("/api/products", {
          params: { category: prod.category },
        });
        setRelated(relRes.data.filter((item) => item._id !== prod._id).slice(0, 4));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = () => {
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const handleWishlist = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    await toggleWishlist(product._id);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewMsg("");
    setReviewErr("");
    setSubmitting(true);
    try {
      const res = await axios.post(
        `/api/products/${id}/reviews`,
        { rating, comment },
        { headers: { Authorization: "Bearer " + user.token } }
      );
      setProduct(res.data);
      setComment("");
      setReviewMsg("Your review has been published!");
    } catch (err) {
      setReviewErr(err.response?.data?.message || "Failed to post review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpfulVote = async (reviewId) => {
    if (!user) {
      navigate("/login");
      return;
    }
    const res = await axios.post(
      `/api/products/${id}/reviews/${reviewId}/helpful`,
      {},
      { headers: { Authorization: "Bearer " + user.token } }
    );
    setProduct(res.data);
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!questionInput.trim()) return;
    const res = await axios.post(
      `/api/products/${id}/questions`,
      { question: questionInput },
      { headers: { Authorization: "Bearer " + user.token } }
    );
    setProduct(res.data);
    setQuestionInput("");
  };

  const handleAnswerQuestion = async (qId) => {
    const answer = answerInputs[qId];
    if (!answer?.trim()) return;
    const res = await axios.put(
      `/api/products/${id}/questions/${qId}/answer`,
      { answer },
      { headers: { Authorization: "Bearer " + user.token } }
    );
    setProduct(res.data);
    setAnswerInputs((prev) => ({ ...prev, [qId]: "" }));
  };

  const handlePriceAlert = async (e) => {
    e.preventDefault();
    const res = await axios.post(`/api/products/${id}/price-alert`, {
      email: priceAlertEmail,
    });
    setPriceAlertMsg(res.data.message);
  };

  const handleStockAlert = async (e) => {
    e.preventDefault();
    const res = await axios.post(`/api/products/${id}/stock-alert`, {
      email: alertEmail,
    });
    setAlertMsg(res.data.message);
  };

  if (loading) {
    return <div className="container py-5 text-center"><div className="spinner-border"></div></div>;
  }

  if (!product) {
    return (
      <div className="container py-5 text-center">
        <h4>Product not found</h4>
        <Link to="/" className="btn btn-dark mt-2">Back to Storefront</Link>
      </div>
    );
  }

  const isSaved = user?.wishlist?.some((wid) => wid.toString() === product._id);

  return (
    <div className="container py-4">
      <Link to="/" className="btn btn-sm btn-outline-secondary mb-3">
        <i className="bi bi-arrow-left me-1"></i>Back to Storefront
      </Link>

      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <div className="row g-4 align-items-center">
          <div className="col-md-5">
            <img
              src={selectedImage || product.imageUrl}
              alt={product.name}
              className="img-fluid rounded-4 w-100 border"
              style={{ maxHeight: "380px", objectFit: "contain", backgroundColor: "#fff" }}
            />
            {product.images && product.images.length > 1 && (
              <div className="d-flex flex-wrap gap-2 mt-3">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={
                      "btn p-1 rounded-3 border " +
                      ((selectedImage || product.imageUrl) === img ? "border-dark border-2" : "border-light")
                    }
                    style={{ width: "62px", height: "62px", backgroundColor: "#fff" }}
                  >
                    <img
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-100 h-100 rounded-2"
                      style={{ objectFit: "cover" }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="col-md-7">
            <span className="badge bg-light text-secondary border mb-2">{product.category}</span>
            <h2 className="fw-bold mb-2">{product.name}</h2>

            <div className="d-flex align-items-center gap-2 mb-3">
              <div className="text-warning">
                {[1, 2, 3, 4, 5].map((star) => (
                  <i
                    key={star}
                    className={"bi " + (star <= Math.round(product.rating) ? "bi-star-fill" : "bi-star")}
                  ></i>
                ))}
              </div>
              <span className="small text-muted">
                {product.rating > 0 ? `${product.rating.toFixed(1)} / 5` : "No ratings yet"} ({product.numReviews} reviews)
              </span>
            </div>

                        <h3 className="fw-bold text-dark mb-2">₹{product.price.toLocaleString("en-IN")}</h3>

            {/* Interactive EMI Estimator & Price-Drop Alert Bar */}
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              {product.price >= 3000 && (
                <button
                  type="button"
                  onClick={() => setShowEmiTable((prev) => !prev)}
                  className="btn btn-sm btn-outline-dark"
                >
                  <i className="bi bi-credit-card-2-front me-1"></i>
                  EMI from ₹{Math.round(product.price / 12).toLocaleString("en-IN")}/mo
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPriceAlertForm((prev) => !prev)}
                className="btn btn-sm btn-outline-warning text-dark fw-semibold"
              >
                <i className="bi bi-graph-down-arrow me-1"></i>Notify on Price Drop
              </button>
            </div>

            {showEmiTable && product.price >= 3000 && (
              <div className="card bg-light border rounded-3 p-3 mb-3 small" style={{ maxWidth: "440px" }}>
                <div className="fw-bold mb-2">Estimated Monthly Installments (Credit Cards)</div>
                <table className="table table-sm table-borderless mb-0">
                  <thead>
                    <tr className="text-muted border-bottom">
                      <th>Tenure</th>
                      <th>Interest</th>
                      <th className="text-end">Monthly EMI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { months: 3, apr: 0, label: "No-Cost 0%" },
                      { months: 6, apr: 0, label: "No-Cost 0%" },
                      { months: 9, apr: 13, label: "13% p.a." },
                      { months: 12, apr: 14, label: "14% p.a." },
                    ].map((plan) => {
                      const totalWithInt = product.price * (1 + (plan.apr / 100) * (plan.months / 12));
                      const monthly = Math.round(totalWithInt / plan.months);
                      return (
                        <tr key={plan.months}>
                          <td className="fw-semibold">{plan.months} Months</td>
                          <td>{plan.label}</td>
                          <td className="text-end fw-bold">₹{monthly.toLocaleString("en-IN")}/mo</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {showPriceAlertForm && (
              <div className="p-3 bg-warning-subtle border border-warning rounded-3 mb-3" style={{ maxWidth: "440px" }}>
                <div className="small fw-bold mb-2">
                  <i className="bi bi-bell-fill text-warning me-1"></i>Get an email when this price drops
                </div>
                {priceAlertMsg ? (
                  <div className="text-success small fw-semibold">{priceAlertMsg}</div>
                ) : (
                  <form onSubmit={handlePriceAlert} className="input-group input-group-sm">
                    <input
                      type="email"
                      className="form-control"
                      placeholder="Enter your email"
                      value={priceAlertEmail}
                      onChange={(e) => setPriceAlertEmail(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-dark">Set Alert</button>
                  </form>
                )}
              </div>
            )}
            <p className="text-muted mb-4">{product.description}</p>

            <div className="mb-4">
              <span className="fw-semibold me-2">Availability:</span>
              {product.stock > 0 ? (
                <span className="badge bg-success-subtle text-success border border-success">
                  In Stock ({product.stock} left)
                </span>
              ) : (
                <span className="badge bg-danger-subtle text-danger border border-danger">
                  Out of Stock
                </span>
              )}
            </div>

            {product.stock > 0 ? (
              <div className="d-flex gap-3">
                <button
                  onClick={handleAddToCart}
                  className={"btn btn-lg px-4 " + (added ? "btn-success" : "btn-dark")}
                >
                  {added ? (
                    <><i className="bi bi-check2 me-2"></i>Added to Cart</>
                  ) : (
                    <><i className="bi bi-cart-plus me-2"></i>Add to Cart</>
                  )}
                </button>

                <button
                  onClick={handleWishlist}
                  className={"btn btn-lg " + (isSaved ? "btn-danger" : "btn-outline-danger")}
                >
                  <i className={"bi " + (isSaved ? "bi-heart-fill me-2" : "bi-heart me-2")}></i>
                  {isSaved ? "Saved" : "Wishlist"}
                </button>
              </div>
            ) : (
              <div className="p-3 bg-light rounded-3 border" style={{ maxWidth: "420px" }}>
                <div className="small fw-bold mb-2">
                  <i className="bi bi-bell-fill text-warning me-1"></i>Notify me when back in stock
                </div>
                {alertMsg ? (
                  <div className="text-success small fw-semibold">{alertMsg}</div>
                ) : (
                  <form onSubmit={handleStockAlert} className="input-group input-group-sm">
                    <input
                      type="email"
                      className="form-control"
                      placeholder="Enter your email"
                      value={alertEmail}
                      onChange={(e) => setAlertEmail(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-dark">Notify Me</button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Frequently Bought Together Bundle */}
      {related.length > 0 && product.stock > 0 && related[0].stock > 0 && (
        <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
          <h5 className="fw-bold mb-3">
            <i className="bi bi-boxes text-warning me-2"></i>Frequently Bought Together
          </h5>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="d-flex flex-wrap align-items-center gap-3">
              <div className="d-flex align-items-center gap-2">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="rounded-3 border"
                  style={{ width: "64px", height: "64px", objectFit: "cover" }}
                />
                <div className="small">
                  <div className="fw-bold">{product.name}</div>
                  <div className="text-muted">₹{product.price.toLocaleString("en-IN")}</div>
                </div>
              </div>
              <span className="fs-4 fw-bold text-muted">+</span>
              <Link
                to={`/product/${related[0]._id}`}
                className="d-flex align-items-center gap-2 text-decoration-none text-dark"
              >
                <img
                  src={related[0].imageUrl}
                  alt={related[0].name}
                  className="rounded-3 border"
                  style={{ width: "64px", height: "64px", objectFit: "cover" }}
                />
                <div className="small">
                  <div className="fw-bold">{related[0].name}</div>
                  <div className="text-muted">₹{related[0].price.toLocaleString("en-IN")}</div>
                </div>
              </Link>
            </div>

            <div className="text-end ms-auto">
              <div className="small text-muted">Combined Bundle Total</div>
              <div className="fs-5 fw-bold text-dark mb-2">
                ₹{(product.price + related[0].price).toLocaleString("en-IN")}
              </div>
              <button
                type="button"
                onClick={() => {
                  addToCart(product);
                  addToCart(related[0]);
                  setAdded(true);
                  setTimeout(() => setAdded(false), 1200);
                }}
                className="btn btn-sm btn-warning fw-semibold px-3"
              >
                <i className="bi bi-bag-plus-fill me-1"></i>Add Both to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Reviews Section with Helpful Upvotes */}
      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <h5 className="fw-bold mb-3">Write a Customer Review</h5>
            {reviewMsg && <div className="alert alert-success py-2 small">{reviewMsg}</div>}
            {reviewErr && <div className="alert alert-danger py-2 small">{reviewErr}</div>}

            {user ? (
              <form onSubmit={handleReviewSubmit}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Rating</label>
                  <select
                    className="form-select"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  >
                    <option value="5">★★★★★ (5 - Excellent)</option>
                    <option value="4">★★★★☆ (4 - Very Good)</option>
                    <option value="3">★★★☆☆ (3 - Average)</option>
                    <option value="2">★★☆☆☆ (2 - Fair)</option>
                    <option value="1">★☆☆☆☆ (1 - Poor)</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Your Review</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    placeholder="Share your experience with this product..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                  ></textarea>
                </div>
                <button type="submit" disabled={submitting} className="btn btn-dark w-100">
                  {submitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            ) : (
              <div className="alert alert-light border small mb-0">
                Please <Link to="/login">sign in</Link> to write a review.
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card border-0 shadow-sm rounded-4 p-4">
                        <h5 className="fw-bold mb-3">Customer Reviews ({product.reviews?.length || 0})</h5>

            {product.reviews?.length > 0 && (
              <div className="p-3 bg-light rounded-3 border mb-3">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = product.reviews.filter((r) => r.rating === star).length;
                  const pct = Math.round((count / product.reviews.length) * 100);
                  return (
                    <div key={star} className="d-flex align-items-center gap-2 small mb-1">
                      <span style={{ width: "44px" }} className="fw-semibold">{star} ★</span>
                      <div className="progress flex-grow-1" style={{ height: "7px" }}>
                        <div className="progress-bar bg-warning" style={{ width: `${pct}%` }}></div>
                      </div>
                      <span style={{ width: "36px" }} className="text-muted text-end">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {!product.reviews || product.reviews.length === 0 ? (
              <p className="text-muted small mb-0">No reviews yet. Be the first to review this product!</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {product.reviews.map((rev) => {
                  const voted = rev.helpfulVotes?.some((vid) => vid.toString() === user?._id);
                  return (
                    <div key={rev._id} className="border-bottom pb-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                                                <div>
                          <span className="fw-bold me-2">{rev.name}</span>
                          <span className="badge bg-success-subtle text-success border border-success" style={{ fontSize: "0.68rem" }}>
                            <i className="bi bi-patch-check-fill me-1"></i>Verified Purchase
                          </span>
                        </div>
                        <span className="text-warning small">
                          {"★".repeat(rev.rating)}
                          {"☆".repeat(5 - rev.rating)}
                        </span>
                      </div>
                      <p className="mb-2 small">{rev.comment}</p>
                      <div className="d-flex justify-content-between align-items-center">
                        <small className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                        </small>
                        <button
                          onClick={() => handleHelpfulVote(rev._id)}
                          className={"btn btn-sm py-0 px-2 " + (voted ? "btn-dark" : "btn-outline-secondary")}
                          style={{ fontSize: "0.75rem" }}
                        >
                          <i className="bi bi-hand-thumbs-up me-1"></i>
                          Helpful ({rev.helpfulVotes?.length || 0})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Product Questions & Answers Section */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-5">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-chat-dots-fill text-warning me-2"></i>
          Customer Questions & Answers ({product.questions?.length || 0})
        </h5>

        {user ? (
          <form onSubmit={handleAskQuestion} className="input-group mb-4">
            <input
              type="text"
              className="form-control"
              placeholder="Have a question about specs, warranty, or compatibility? Ask here..."
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-dark">Ask Question</button>
          </form>
        ) : (
          <div className="alert alert-light border small mb-3">
            <Link to="/login">Sign in</Link> to ask a question about this product.
          </div>
        )}

        {!product.questions || product.questions.length === 0 ? (
          <p className="text-muted small mb-0">No questions asked yet.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {product.questions.map((q) => (
              <div key={q._id} className="p-3 bg-light rounded-3 border">
                <div className="fw-bold small">
                  <span className="badge bg-dark me-2">Q</span>
                  {q.question}
                  <span className="text-muted fw-normal ms-2">— {q.userName}</span>
                </div>
                {q.answer ? (
                  <div className="small text-success mt-2">
                    <span className="badge bg-success me-2">A</span>
                    {q.answer}
                    <span className="text-muted ms-2">(Answered by {q.answeredBy})</span>
                  </div>
                ) : user?.role === "admin" ? (
                  <div className="input-group input-group-sm mt-2">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Write official admin answer..."
                      value={answerInputs[q._id] || ""}
                      onChange={(e) =>
                        setAnswerInputs((prev) => ({ ...prev, [q._id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => handleAnswerQuestion(q._id)}
                      className="btn btn-warning fw-semibold"
                    >
                      Post Answer
                    </button>
                  </div>
                ) : (
                  <div className="small text-muted mt-1">Awaiting seller response...</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Related Products Section */}
      {related.length > 0 && (
        <div>
          <h4 className="fw-bold mb-3">Related Products in {product.category}</h4>
          <div className="row g-4">
            {related.map((item) => (
              <div key={item._id} className="col-sm-6 col-md-3">
                <Link
                  to={`/product/${item._id}`}
                  className="card h-100 border-0 shadow-sm rounded-4 text-decoration-none text-dark overflow-hidden"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    style={{ height: "160px", objectFit: "cover" }}
                  />
                  <div className="card-body">
                    <h6 className="fw-bold mb-1">{item.name}</h6>
                    <div className="fw-bold text-dark">₹{item.price.toLocaleString("en-IN")}</div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
