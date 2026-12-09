export default function Logo({ showText = true }) {
  return (
    <span className="d-inline-flex align-items-center gap-2 user-select-none">
      <span className="position-relative d-inline-flex align-items-center justify-content-center" style={{ width: "38px", height: "38px" }}>
        <i className="bi bi-cart3 text-warning fs-3"></i>
        <span
          className="position-absolute"
          style={{ top: "-4px", right: "-2px", fontSize: "1.05rem", lineHeight: 1 }}
        >
          🍂
        </span>
      </span>

      {showText && (
        <span className="fw-bold fs-4" style={{ letterSpacing: "-0.5px" }}>
          <span className="text-white">Shop</span>
          <span style={{ color: "#FACC15" }}>Sphere</span>
        </span>
      )}
    </span>
  );
}
