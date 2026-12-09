import { Link } from "react-router-dom";
import { useCompare } from "../context/CompareContext";
import { useCart } from "../context/CartContext";

export default function Compare() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();

  if (compareList.length === 0) {
    return (
      <div className="container py-5 text-center">
        <i className="bi bi-columns-gap display-1 text-muted"></i>
        <h3 className="mt-3">No products selected to compare</h3>
        <p className="text-muted">Click the Compare icon on up to 3 product cards on the storefront.</p>
        <Link to="/" className="btn btn-dark mt-2">Browse Products</Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">Compare Products ({compareList.length}/3)</h2>
        <div className="d-flex gap-2">
          <Link to="/" className="btn btn-sm btn-outline-dark">+ Add More</Link>
          <button onClick={clearCompare} className="btn btn-sm btn-outline-danger">Clear All</button>
        </div>
      </div>

      <div className="table-responsive bg-white rounded-4 shadow-sm p-3">
        <table className="table table-bordered align-middle text-center mb-0">
          <thead className="table-light">
            <tr>
              <th className="text-start" style={{ width: "180px" }}>Feature</th>
              {compareList.map((p) => (
                <th key={p._id}>
                  <button
                    onClick={() => removeFromCompare(p._id)}
                    className="btn btn-sm btn-link text-danger text-decoration-none float-end p-0"
                    title="Remove"
                  >
                    <i className="bi bi-x-lg"></i>
                  </button>
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="rounded-3 my-2"
                    style={{ width: "120px", height: "120px", objectFit: "cover" }}
                  />
                  <div className="fw-bold">{p.name}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th className="text-start bg-light">Price</th>
              {compareList.map((p) => (
                <td key={p._id} className="fs-5 fw-bold text-dark">
                  ₹{p.price.toLocaleString("en-IN")}
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-start bg-light">Category</th>
              {compareList.map((p) => (
                <td key={p._id}>
                  <span className="badge bg-light text-dark border">{p.category}</span>
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-start bg-light">Customer Rating</th>
              {compareList.map((p) => (
                <td key={p._id} className="text-warning fw-semibold">
                  <i className="bi bi-star-fill me-1"></i>
                  {p.rating > 0 ? `${p.rating.toFixed(1)} / 5 (${p.numReviews})` : "No ratings yet"}
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-start bg-light">Availability</th>
              {compareList.map((p) => (
                <td key={p._id}>
                  {p.stock > 0 ? (
                    <span className="badge bg-success-subtle text-success border border-success">
                      In Stock ({p.stock})
                    </span>
                  ) : (
                    <span className="badge bg-danger-subtle text-danger border border-danger">
                      Out of Stock
                    </span>
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-start bg-light">Description</th>
              {compareList.map((p) => (
                <td key={p._id} className="small text-muted text-start">
                  {p.description}
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-start bg-light">Action</th>
              {compareList.map((p) => (
                <td key={p._id}>
                  <button
                    onClick={() => addToCart(p)}
                    disabled={p.stock <= 0}
                    className="btn btn-sm btn-dark w-100"
                  >
                    <i className="bi bi-cart-plus me-1"></i>Add to Cart
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
