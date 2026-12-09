import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Wishlist() {
  const { user, toggleWishlist } = useAuth();
  const { addToCart } = useCart();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/auth/wishlist", {
        headers: { Authorization: "Bearer " + user.token },
      });
      setItems(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadWishlist();
  }, [user]);

  if (!user) return <Navigate to="/login" />;

  const handleRemove = async (productId) => {
    await toggleWishlist(productId);
    setItems((prev) => prev.filter((item) => item._id !== productId));
  };

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-4">
        <i className="bi bi-heart-fill text-danger me-2"></i>My Saved Wishlist
      </h2>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border"></div></div>
      ) : items.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-4 shadow-sm">
          <i className="bi bi-heart display-1 text-muted"></i>
          <h4 className="mt-3">Your wishlist is empty</h4>
          <p className="text-muted">Click the heart icon on any product to save it here.</p>
          <Link to="/" className="btn btn-dark mt-2">Explore Storefront</Link>
        </div>
      ) : (
        <div className="row g-4">
          {items.map((product) => (
            <div key={product._id} className="col-sm-6 col-md-4 col-lg-3">
              <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                <Link to={`/product/${product._id}`}>
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="card-img-top"
                    style={{ height: "190px", objectFit: "cover" }}
                  />
                </Link>
                <div className="card-body d-flex flex-column">
                  <h6 className="fw-bold mb-1">{product.name}</h6>
                  <div className="fs-5 fw-bold text-dark mb-3">
                    ₹{product.price.toLocaleString("en-IN")}
                  </div>
                  <div className="mt-auto d-flex gap-2">
                    <button
                      onClick={() => addToCart(product)}
                      className="btn btn-sm btn-dark flex-grow-1"
                    >
                      <i className="bi bi-cart-plus me-1"></i>Move to Cart
                    </button>
                    <button
                      onClick={() => handleRemove(product._id)}
                      className="btn btn-sm btn-outline-danger"
                      title="Remove"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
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
