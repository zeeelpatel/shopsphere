import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { cartCount } = useCart();
  const { compareList } = useCompare();

  const isActive = (path) => pathname === path;

  return (
    <nav className="navbar fixed-bottom navbar-dark bg-dark border-top border-secondary d-lg-none d-print-none py-1 shadow-lg">
      <div className="container-fluid d-flex justify-content-around text-center">
        <Link
          to="/"
          className={"text-decoration-none py-1 px-2 " + (isActive("/") ? "text-warning" : "text-secondary")}
        >
          <i className="bi bi-shop d-block fs-5"></i>
          <span style={{ fontSize: "0.7rem" }}>Store</span>
        </Link>

        <Link
          to="/compare"
          className={"text-decoration-none py-1 px-2 position-relative " + (isActive("/compare") ? "text-warning" : "text-secondary")}
        >
          <i className="bi bi-columns-gap d-block fs-5"></i>
          <span style={{ fontSize: "0.7rem" }}>Compare</span>
          {compareList.length > 0 && (
            <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning text-dark" style={{ fontSize: "0.6rem" }}>
              {compareList.length}
            </span>
          )}
        </Link>

        <Link
          to="/cart"
          className={"text-decoration-none py-1 px-2 position-relative " + (isActive("/cart") ? "text-warning" : "text-secondary")}
        >
          <i className="bi bi-cart3 d-block fs-5"></i>
          <span style={{ fontSize: "0.7rem" }}>Cart</span>
          {cartCount > 0 && (
            <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning text-dark" style={{ fontSize: "0.6rem" }}>
              {cartCount}
            </span>
          )}
        </Link>

        <Link
          to={user ? "/orders" : "/login"}
          className={"text-decoration-none py-1 px-2 " + (isActive("/orders") || isActive("/login") ? "text-warning" : "text-secondary")}
        >
          <i className="bi bi-bag-check d-block fs-5"></i>
          <span style={{ fontSize: "0.7rem" }}>{user ? "Orders" : "Login"}</span>
        </Link>

        <Link
          to={user?.role === "admin" ? "/admin" : user ? "/profile" : "/register"}
          className={"text-decoration-none py-1 px-2 " + (isActive("/admin") || isActive("/profile") ? "text-warning" : "text-secondary")}
        >
          <i className={"bi d-block fs-5 " + (user?.role === "admin" ? "bi-speedometer2" : "bi-person-circle")}></i>
          <span style={{ fontSize: "0.7rem" }}>
            {user?.role === "admin" ? "Admin" : user ? "Profile" : "Sign Up"}
          </span>
        </Link>
      </div>
    </nav>
  );
}
