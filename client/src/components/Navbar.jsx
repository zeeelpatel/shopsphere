import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";
import Logo from "./Logo";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const { compareList } = useCompare();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const wishlistCount = user?.wishlist?.length || 0;

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark sticky-top shadow-sm d-print-none">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <Logo size={34} />
        </Link>

        {/* Desktop-only horizontal links & action buttons (hidden on mobile/half-web since bottom nav handles them) */}
        <div className="d-none d-lg-flex align-items-center flex-grow-1 ms-3">
          <ul className="navbar-nav me-auto">
            <li className="nav-item">
              <Link className="nav-link" to="/">Storefront</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/compare">
                Compare {compareList.length > 0 && <span className="badge bg-warning text-dark ms-1">{compareList.length}</span>}
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/track-order">Track Order</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/support">Support</Link>
            </li>
            {user?.role === "admin" && (
              <li className="nav-item">
                <Link className="nav-link text-warning fw-semibold" to="/admin">
                  <i className="bi bi-speedometer2 me-1"></i>Admin Dashboard
                </Link>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2 me-3">
            {user && (
              <Link to="/wishlist" className="btn btn-sm btn-outline-light position-relative">
                <i className="bi bi-heart me-1 text-danger"></i>Wishlist
                {wishlistCount > 0 && (
                  <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                    {wishlistCount}
                  </span>
                )}
              </Link>
            )}

            <Link to="/cart" className="btn btn-sm btn-outline-light position-relative">
              <i className="bi bi-cart3 me-1"></i>Cart
              {cartCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning text-dark">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Always-Visible Top-Right User Controls */}
        <div className="d-flex align-items-center gap-2 ms-auto">
          {user ? (
            <div className="dropdown">
              <button
                className="btn btn-sm btn-outline-warning dropdown-toggle d-flex align-items-center gap-1 py-1 px-2"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <i className="bi bi-person-circle fs-5"></i>
                <span className="d-none d-sm-inline">{user.fullName}</span>
              </button>
              <ul className="dropdown-menu dropdown-menu-end shadow border-0 rounded-3 mt-2" style={{ zIndex: 1050 }}>
                <li className="px-3 py-2 border-bottom">
                  <div className="fw-bold small">{user.fullName}</div>
                  <div className="text-muted" style={{ fontSize: "0.75rem" }}>{user.email}</div>
                </li>
                <li>
                  <Link className="dropdown-item py-2 d-flex align-items-center gap-2" to="/profile">
                    <i className="bi bi-pencil-square text-primary"></i>
                    <span>Profile Edit</span>
                  </Link>
                </li>
                <li>
                  <Link className="dropdown-item py-2 d-flex align-items-center gap-2" to="/orders">
                    <i className="bi bi-clock-history text-success"></i>
                    <span>Order History</span>
                  </Link>
                </li>
                <li>
                  <Link className="dropdown-item py-2 d-flex align-items-center gap-2" to="/wishlist">
                    <i className="bi bi-heart-fill text-danger"></i>
                    <span>Saved Wishlist</span>
                  </Link>
                </li>
                <li><hr className="dropdown-divider" /></li>
                <li>
                  <button
                    onClick={handleLogout}
                    className="dropdown-item py-2 d-flex align-items-center gap-2 text-danger fw-semibold"
                  >
                    <i className="bi bi-box-arrow-right"></i>
                    <span>Logout</span>
                  </button>
                </li>
              </ul>
            </div>
          ) : (
            <div className="d-flex gap-1 gap-sm-2">
              <Link to="/login" className="btn btn-sm btn-outline-warning">Login</Link>
              <Link to="/register" className="btn btn-sm btn-warning">Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
