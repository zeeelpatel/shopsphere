import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useCompare } from "../context/CompareContext";

const CATEGORIES = [
  "All",
  "Electronics",
  "Audio & Wearables",
  "Workspace",
  "Lifestyle",
  "Smart Home",
  "Gaming & Consoles",
  "Kitchen & Appliances",
  "Fitness & Outdoor",
];

const ITEMS_PER_PAGE = 24;

export default function Home() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [addedId, setAddedId] = useState(null);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const [dealSettings, setDealSettings] = useState(null);
  const [timeLeft, setTimeLeft] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const { addToCart } = useCart();
  const { user, toggleWishlist } = useAuth();
  const { compareList, toggleCompare, clearCompare } = useCompare();
  const navigate = useNavigate();

  useEffect(() => {
    const saved = localStorage.getItem("shopsphere_recent");
    if (saved) setRecentlyViewed(JSON.parse(saved));

    axios
      .get("/api/settings/payment")
      .then((res) => setDealSettings(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!dealSettings?.dealActive) return;

    const getTargetTime = () => {
      if (dealSettings.dealEndTime) {
        const parsed = new Date(dealSettings.dealEndTime).getTime();
        if (!Number.isNaN(parsed)) return parsed;
      }
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      return endOfDay.getTime();
    };

    const tick = () => {
      const diff = getTargetTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("00h : 00m : 00s");
        return;
      }
      const hrs = String(Math.floor(diff / (1000 * 60 * 60))).padStart(2, "0");
      const mins = String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, "0");
      const secs = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");
      setTimeLeft(`${hrs}h : ${mins}m : ${secs}s`);
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [dealSettings]);

  const fetchProducts = async () => {
    setLoading(true);
    setFetchError("");
    try {
      const params = { category, sort };
      if (search.trim()) params.search = search.trim();
      if (minPrice !== "") params.minPrice = minPrice;
      if (maxPrice !== "") params.maxPrice = maxPrice;

      const res = await axios.get("/api/products", { params });
      setProducts(Array.isArray(res.data) ? res.data : []);
      setPage(1);
    } catch (err) {
      console.error(err);
      setFetchError("Could not connect to backend server. Make sure the server is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [category, search, minPrice, maxPrice, sort]);

  const handleAdd = (product) => {
    addToCart(product);
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1000);
  };

  const handleHeart = async (e, productId) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    await toggleWishlist(productId);
  };

  const handleCopyDealCode = () => {
    if (!dealSettings?.dealCode) return;
    navigator.clipboard.writeText(dealSettings.dealCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const clearFilters = () => {
    setCategory("All");
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(products.length / ITEMS_PER_PAGE));
  const paginatedProducts = products.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const liveSuggestions = search.trim() ? products.slice(0, 5) : [];

  return (
    <div className="container py-3 py-md-4">
      {/* Live Flash Deal Countdown Strip */}
      {dealSettings?.dealActive && (
        <div className="alert alert-warning border-0 shadow-sm rounded-4 d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 px-3 py-2">
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-dark text-warning">
              <i className="bi bi-lightning-charge-fill me-1"></i>DEAL OF THE DAY
            </span>
            <span className="fw-bold small text-dark">{dealSettings.dealTitle}</span>
            <span className="d-none d-md-inline small text-muted">— {dealSettings.dealSubtitle}</span>
          </div>
          <div className="d-flex align-items-center gap-2">
            {timeLeft && (
              <span className="badge bg-danger font-monospace px-2 py-1">{timeLeft}</span>
            )}
            {dealSettings.dealCode && (
              <button
                type="button"
                onClick={handleCopyDealCode}
                className="btn btn-sm btn-dark py-0 px-2 fw-semibold"
              >
                {copiedCode ? "Copied!" : `Code: ${dealSettings.dealCode}`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Fluid Hero Banner with Live Search Autocomplete */}
      <div className="p-3 p-sm-4 p-md-5 mb-3 mb-md-4 rounded-4 bg-dark text-light shadow-sm">
        <div className="row align-items-center g-3">
          <div className="col-lg-7">
            <span className="badge bg-warning text-dark mb-2">200+ Curated Products • 8 Categories</span>
            <h1 className="hero-title fw-bold mb-2">Welcome to ShopSphere</h1>
            <p className="hero-subtitle text-secondary mb-0">
              Earn <span className="text-warning fw-bold">1 Reward Point per ₹100</span> spent & use code{" "}
              <span className="text-warning fw-bold">WELCOME10</span> for 10% off!
            </p>
          </div>
          <div className="col-lg-5 position-relative">
            <div className="input-group">
              <span className="input-group-text bg-white border-0">
                <i className="bi bi-search text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control border-0 py-2"
                placeholder="Search 200+ products..."
                value={search}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShowSuggestions(true);
                }}
              />
              {search && (
                <button
                  type="button"
                  className="btn btn-light border-0"
                  onClick={() => setSearch("")}
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              )}
            </div>

            {/* Instant Search Autocomplete Dropdown */}
            {showSuggestions && liveSuggestions.length > 0 && (
              <div
                className="position-absolute start-0 end-0 mt-1 bg-white text-dark rounded-3 shadow-lg border overflow-hidden"
                style={{ zIndex: 1050 }}
              >
                {liveSuggestions.map((item) => (
                  <Link
                    key={item._id}
                    to={`/product/${item._id}`}
                    className="d-flex align-items-center gap-2 p-2 text-decoration-none text-dark border-bottom"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="rounded"
                      style={{ width: "40px", height: "40px", objectFit: "cover" }}
                    />
                    <div className="flex-grow-1 overflow-hidden">
                      <div className="small fw-bold text-truncate">{item.name}</div>
                      <div className="text-muted" style={{ fontSize: "0.72rem" }}>{item.category}</div>
                    </div>
                    <span className="small fw-bold text-dark">₹{item.price.toLocaleString("en-IN")}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Pills + Price & Sort Filter Bar */}
      <div className="card border-0 shadow-sm rounded-4 p-3 mb-4">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-xl-7">
            <div className="category-scroll">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={"btn btn-sm rounded-pill px-3 " + (category === cat ? "btn-dark" : "btn-outline-secondary")}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="col-12 col-xl-5">
            <div className="d-flex flex-wrap justify-content-xl-end align-items-center gap-2">
              <div className="d-flex align-items-center gap-1">
                <input
                  type="number"
                  className="form-control form-control-sm"
                  style={{ width: "84px" }}
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
                <span className="text-muted">-</span>
                <input
                  type="number"
                  className="form-control form-control-sm"
                  style={{ width: "84px" }}
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>

              <select
                className="form-select form-select-sm flex-grow-1 flex-sm-grow-0"
                style={{ minWidth: "145px", maxWidth: "175px" }}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="newest">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Customer Rated</option>
              </select>

              {(category !== "All" || search || minPrice || maxPrice || sort !== "newest") && (
                <button onClick={clearFilters} className="btn btn-sm btn-outline-danger">
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Result Count Bar */}
      {!loading && !fetchError && products.length > 0 && (
        <div className="d-flex justify-content-between align-items-center mb-3 small text-muted">
          <span>
            Showing <strong>{(page - 1) * ITEMS_PER_PAGE + 1}</strong>–
            <strong>{Math.min(page * ITEMS_PER_PAGE, products.length)}</strong> of{" "}
            <strong>{products.length}</strong> unique products
          </span>
          <span>Page {page} of {totalPages}</span>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-dark" role="status"></div>
        </div>
      ) : fetchError ? (
        <div className="alert alert-danger text-center py-4">
          <div className="fw-semibold mb-2">{fetchError}</div>
          <button onClick={fetchProducts} className="btn btn-sm btn-dark">
            Retry Connection
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="alert alert-light text-center py-5 border">
          No products matched your filter.
        </div>
      ) : (
        <>
          <div className="row g-3 g-md-4">
            {paginatedProducts.map((product) => {
              const isSaved = user?.wishlist?.some((id) => id.toString() === product._id);
              const isComparing = compareList.some((p) => p._id === product._id);
              return (
                <div key={product._id} className="col-6 col-md-4 col-lg-3">
                  <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden position-relative">
                    <div className="position-absolute top-0 end-0 m-2 d-flex flex-column gap-1" style={{ zIndex: 2 }}>
                      <button
                        onClick={(e) => handleHeart(e, product._id)}
                        className="btn btn-light btn-sm rounded-circle shadow-sm"
                        title={isSaved ? "Remove from Wishlist" : "Save to Wishlist"}
                      >
                        <i className={"bi " + (isSaved ? "bi-heart-fill text-danger" : "bi-heart")}></i>
                      </button>
                      <button
                        onClick={() => setQuickViewProduct(product)}
                        className="btn btn-light btn-sm rounded-circle shadow-sm"
                        title="Quick View"
                      >
                        <i className="bi bi-eye"></i>
                      </button>
                      <button
                        onClick={() => toggleCompare(product)}
                        className={"btn btn-sm rounded-circle shadow-sm " + (isComparing ? "btn-warning" : "btn-light")}
                        title={isComparing ? "Remove from Compare" : "Compare Product"}
                      >
                        <i className="bi bi-columns-gap"></i>
                      </button>
                    </div>

                    {product.stock > 0 && product.stock <= 5 && (
                      <span
                        className="position-absolute top-0 start-0 m-2 badge bg-danger"
                        style={{ zIndex: 2, fontSize: "0.68rem" }}
                      >
                        Only {product.stock} left!
                      </span>
                    )}

                    <Link to={`/product/${product._id}`} className="text-decoration-none text-dark">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="card-img-top product-card-img"
                      />
                    </Link>

                    <div className="card-body p-2 p-sm-3 d-flex flex-column">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 mb-2">
                        <span className="badge bg-light text-secondary border text-truncate" style={{ maxWidth: "115px" }}>
                          {product.category}
                        </span>
                        <span className="small text-warning fw-semibold">
                          <i className="bi bi-star-fill me-1"></i>
                          {product.rating > 0 ? product.rating.toFixed(1) : "New"}
                          {product.numReviews > 0 && (
                            <span className="text-muted ms-1">({product.numReviews})</span>
                          )}
                        </span>
                      </div>

                      <Link to={`/product/${product._id}`} className="text-decoration-none text-dark">
                        <h6 className="card-title fw-bold mb-1" style={{ fontSize: "0.95rem" }}>{product.name}</h6>
                      </Link>

                      <p className="card-text text-muted small flex-grow-1 d-none d-sm-block">
                        {product.description}
                      </p>

                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2 pt-2 border-top">
                        <span className="fs-6 fs-sm-5 fw-bold text-dark">
                          ₹{product.price.toLocaleString("en-IN")}
                        </span>
                        <button
                          onClick={() => handleAdd(product)}
                          disabled={product.stock <= 0}
                          className={"btn btn-sm " + (addedId === product._id ? "btn-success" : "btn-dark")}
                        >
                          {product.stock <= 0 ? (
                            "Sold Out"
                          ) : addedId === product._id ? (
                            <><i className="bi bi-check2 me-1"></i>Added</>
                          ) : (
                            <><i className="bi bi-cart-plus me-1"></i>Add</>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center align-items-center gap-2 mt-4 pt-2">
              <button
                className="btn btn-sm btn-outline-dark"
                disabled={page === 1}
                onClick={() => {
                  setPage((p) => p - 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <i className="bi bi-chevron-left me-1"></i>Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  className={"btn btn-sm " + (page === pNum ? "btn-dark" : "btn-outline-secondary")}
                  onClick={() => {
                    setPage(pNum);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  {pNum}
                </button>
              ))}
              <button
                className="btn btn-sm btn-outline-dark"
                disabled={page === totalPages}
                onClick={() => {
                  setPage((p) => p + 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Next<i className="bi bi-chevron-right ms-1"></i>
              </button>
            </div>
          )}
        </>
      )}

      {/* Quick-View Product Modal */}
      {quickViewProduct && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: "rgba(0,0,0,0.65)", zIndex: 1055 }}
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className="card border-0 shadow-lg rounded-4 p-4"
            style={{ maxWidth: "680px", width: "100%" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-start mb-3">
              <span className="badge bg-light text-secondary border">{quickViewProduct.category}</span>
              <button
                type="button"
                className="btn-close"
                onClick={() => setQuickViewProduct(null)}
              ></button>
            </div>
            <div className="row g-4 align-items-center">
              <div className="col-md-5">
                <img
                  src={quickViewProduct.imageUrl}
                  alt={quickViewProduct.name}
                  className="img-fluid rounded-3 w-100"
                  style={{ maxHeight: "240px", objectFit: "cover" }}
                />
              </div>
              <div className="col-md-7">
                <h4 className="fw-bold mb-2">{quickViewProduct.name}</h4>
                <div className="small text-warning fw-semibold mb-2">
                  <i className="bi bi-star-fill me-1"></i>
                  {quickViewProduct.rating > 0 ? `${quickViewProduct.rating.toFixed(1)} / 5` : "New"} (
                  {quickViewProduct.numReviews} reviews)
                </div>
                <h4 className="fw-bold text-dark mb-3">
                  ₹{quickViewProduct.price.toLocaleString("en-IN")}
                </h4>
                <p className="small text-muted mb-3">{quickViewProduct.description}</p>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    disabled={quickViewProduct.stock <= 0}
                    onClick={() => {
                      handleAdd(quickViewProduct);
                      setQuickViewProduct(null);
                    }}
                    className="btn btn-dark"
                  >
                    <i className="bi bi-cart-plus me-1"></i>
                    {quickViewProduct.stock <= 0 ? "Sold Out" : "Add to Cart"}
                  </button>
                  <Link
                    to={`/product/${quickViewProduct._id}`}
                    className="btn btn-outline-secondary"
                    onClick={() => setQuickViewProduct(null)}
                  >
                    Full Details & Reviews
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recently Viewed Strip */}
      {recentlyViewed.length > 0 && (
        <div className="mt-5 pt-4 border-top">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">
              <i className="bi bi-eye me-2 text-secondary"></i>Recently Viewed
            </h5>
            <button
              onClick={() => {
                localStorage.removeItem("shopsphere_recent");
                setRecentlyViewed([]);
              }}
              className="btn btn-sm btn-link text-muted text-decoration-none"
            >
              Clear History
            </button>
          </div>
          <div className="row g-2 g-md-3">
            {recentlyViewed.map((item) => (
              <div key={item._id} className="col-4 col-sm-3 col-lg-2">
                <Link
                  to={`/product/${item._id}`}
                  className="card h-100 border-0 shadow-sm rounded-3 text-decoration-none text-dark overflow-hidden"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    style={{ height: "100px", objectFit: "cover" }}
                  />
                  <div className="p-2">
                    <div className="small fw-semibold text-truncate">{item.name}</div>
                    <div className="small fw-bold text-muted">₹{item.price.toLocaleString("en-IN")}</div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Product Comparison Tray */}
      {compareList.length > 0 && (
        <div
          className="position-fixed bottom-0 start-50 translate-middle-x mb-3 bg-dark text-light px-3 px-sm-4 py-2 py-sm-3 rounded-pill shadow-lg d-flex align-items-center gap-2 gap-sm-3 compare-floating-bar"
          style={{ zIndex: 1040 }}
        >
          <span className="small fw-semibold text-truncate">
            <i className="bi bi-columns-gap text-warning me-1 me-sm-2"></i>
            {compareList.length}/3 selected
          </span>
          <div className="d-flex gap-2">
            <Link to="/compare" className="btn btn-sm btn-warning fw-bold rounded-pill">
              Compare
            </Link>
            <button onClick={clearCompare} className="btn btn-sm btn-outline-light rounded-pill">
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}