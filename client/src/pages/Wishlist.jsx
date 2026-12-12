import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Wishlist() {
  const { user, toggleWishlist } = useAuth();
  const { addToCart } = useCart();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const sharedUserId = searchParams.get("u");
  const [items, setItems] = useState([]);
  const [ownerName, setOwnerName] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const isViewingShared = Boolean(sharedUserId && sharedUserId !== user?._id);

  useEffect(() => {
    const loadWishlist = async () => {
      setLoading(true);
      try {
        if (isViewingShared) {
          const res = await axios.get(`/api/auth/wishlist/${sharedUserId}`);
          setOwnerName(res.data.ownerName);
          setItems(res.data.items || []);
        } else if (user) {
          const res = await axios.get(`/api/auth/wishlist/${user._id}`);
          setOwnerName(user.fullName);
          setItems(res.data.items || []);
        } else {
          setItems([]);
        }
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    };
    loadWishlist();
  }, [user, sharedUserId, isViewingShared]);

  const handleCopyShareLink = () => {
    if (!user) return;
    const shareUrl = `${window.location.origin}/wishlist?u=${user._id}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleMoveAllToCart = () => {
    const inStockItems = items.filter((p) => p.stock > 0);
    inStockItems.forEach((p) => addToCart(p));
    navigate("/cart");
  };

  if (!user && !isViewingShared) {
    return (
      <div className="container py-5 text-center">
        <h4>Please log in to view your saved wishlist</h4>
        <Link to="/login" className="btn btn-dark mt-2">Login</Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-0">
            <i className="bi bi-heart-fill text-danger me-2"></i>
            {isViewingShared ? `${ownerName}'s Shared Wishlist` : "My Saved Wishlist"}
          </h2>
          <small className="text-muted">{items.length} saved items</small>
        </div>

        {items.length > 0 && (
          <div className="d-flex flex-wrap gap-2">
            {!isViewingShared && (
              <button onClick={handleCopyShareLink} className="btn btn-sm btn-outline-dark">
                <i className="bi bi-share me-1"></i>
                {copiedLink ? "Wishlist Link Copied!" : "Share Wishlist Link"}
              </button>
            )}
            <button onClick={handleMoveAllToCart} className="btn btn-sm btn-dark">
              <i className="bi bi-cart-plus me-1"></i>Move All In-Stock to Cart
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border"></div></div>
      ) : items.length === 0 ? (
        <div className="alert alert-light border text-center py-5">
          <p className="text-muted mb-3">No items saved in this wishlist yet.</p>
          <Link to="/" className="btn btn-dark">Explore Products</Link>
        </div>
      ) : (
        <div className="row g-3 g-md-4">
          {items.map((product) => (
            <div key={product._id} className="col-6 col-md-4 col-lg-3">
              <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                <Link to={`/product/${product._id}`}>
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="card-img-top product-card-img"
                  />
                </Link>
                <div className="card-body d-flex flex-column">
                  <span className="badge bg-light text-secondary border align-self-start mb-2">
                    {product.category}
                  </span>
                  <Link to={`/product/${product._id}`} className="text-decoration-none text-dark">
                    <h6 className="fw-bold mb-1">{product.name}</h6>
                  </Link>
                  <div className="fw-bold text-dark mt-auto pt-2">
                    ₹{product.price.toLocaleString("en-IN")}
                  </div>
                  <div className="d-flex gap-2 mt-2">
                    <button
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product)}
                      className="btn btn-sm btn-dark flex-grow-1"
                    >
                      {product.stock <= 0 ? "Sold Out" : "Add to Cart"}
                    </button>
                    {!isViewingShared && (
                      <button
                        onClick={async () => {
                          await toggleWishlist(product._id);
                          setItems((prev) => prev.filter((item) => item._id !== product._id));
                        }}
                        className="btn btn-sm btn-outline-danger"
                        title="Remove"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}