import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="bg-dark text-light mt-5 pt-5 pb-4 d-print-none">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary">
          <div className="col-lg-5">
            <Logo size={34} />
            <p className="text-secondary small mt-3 mb-2" style={{ maxWidth: "360px" }}>
              Your curated destination for modern electronics, audio gear, workspace essentials, and lifestyle upgrades.
            </p>
            <div className="small text-warning">
              <i className="bi bi-envelope-fill me-2"></i>shopspheree.care@gmail.com
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <h6 className="fw-bold text-uppercase small text-warning mb-3">Quick Links</h6>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li><Link to="/" className="text-secondary text-decoration-none">Storefront</Link></li>
              <li><Link to="/compare" className="text-secondary text-decoration-none">Compare Products</Link></li>
              <li><Link to="/wishlist" className="text-secondary text-decoration-none">Saved Wishlist</Link></li>
              <li><Link to="/orders" className="text-secondary text-decoration-none">Track Orders & Invoices</Link></li>
            </ul>
          </div>

          <div className="col-6 col-lg-4">
            <h6 className="fw-bold text-uppercase small text-warning mb-3">Active Store Perks</h6>
            <div className="p-3 rounded-3 bg-black bg-opacity-25 border border-secondary small">
              <div className="fw-semibold text-white mb-1">
                <i className="bi bi-tag-fill text-warning me-1"></i>Use Code: WELCOME10
              </div>
              <div className="text-secondary">
                Get instant 10% off + Free Express Shipping across India with instant GST tax invoices.
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center pt-3 small text-secondary">
          <span>© 2026 ShopSphere. All rights reserved.</span>
          <span>Surat, Gujarat, India</span>
        </div>
      </div>
    </footer>
  );
}
