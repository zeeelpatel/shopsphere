import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

export default function Admin() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [amazonUrl, setAmazonUrl] = useState("");
  const [amazonCategory, setAmazonCategory] = useState("Electronics");
  const [amazonStock, setAmazonStock] = useState(15);
  const [importingAmazon, setImportingAmazon] = useState(false);

  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "Electronics",
    stock: 10,
    imageUrl: "",
    images: [],
  });

  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "percent",
    value: "",
    label: "",
  });

  const [paymentForm, setPaymentForm] = useState({
    payeeName: "ShopSphere",
    upiId: "",
    qrProviderLabel: "FamPay / Bank UPI",
    customQrImageUrl: "",
    dealActive: true,
    dealTitle: "Flash Deal of the Day — Extra 15% Off!",
    dealSubtitle: "Limited-time savings on Electronics, Audio & Workspace essentials.",
    dealCode: "FESTIVE15",
    dealEndTime: "",
  });
  const [savingPayment, setSavingPayment] = useState(false);

  const [qaAnswers, setQaAnswers] = useState({});
  const [invSearch, setInvSearch] = useState("");
  const [invCategory, setInvCategory] = useState("All");
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [bulkCat, setBulkCat] = useState("Electronics");
  const [bulkPct, setBulkPct] = useState("-10");
  const [bulkRunning, setBulkRunning] = useState(false);
  const [ticketReplies, setTicketReplies] = useState({});

  const headers = { Authorization: "Bearer " + user?.token };

  const loadData = async () => {
    const [prodRes, ordRes, userRes, coupRes, payRes, tktRes] = await Promise.all([
      axios.get("/api/products"),
      axios.get("/api/orders", { headers }),
      axios.get("/api/auth/users", { headers }),
      axios.get("/api/coupons", { headers }),
      axios.get("/api/settings/payment"),
      axios.get("/api/support", { headers }),
    ]);
    setProducts(prodRes.data);
    setOrders(ordRes.data);
    setUsers(userRes.data);
    setCoupons(coupRes.data);
    setTickets(tktRes.data);
    if (payRes.data) {
      setPaymentForm({
        payeeName: payRes.data.payeeName || "ShopSphere",
        upiId: payRes.data.upiId || "",
        qrProviderLabel: payRes.data.qrProviderLabel || "FamPay / Bank UPI",
        customQrImageUrl: payRes.data.customQrImageUrl || "",
        dealActive: payRes.data.dealActive ?? true,
        dealTitle: payRes.data.dealTitle || "",
        dealSubtitle: payRes.data.dealSubtitle || "",
        dealCode: payRes.data.dealCode || "",
        dealEndTime: payRes.data.dealEndTime || "",
      });
    }
  };

    useEffect(() => {
    if (user?.role === "admin") {
      loadData();
      const params = new URLSearchParams(window.location.search);
      const rawImport = params.get("amz_import");
      if (rawImport) {
        try {
          const parsed = JSON.parse(decodeURIComponent(rawImport));
          setEditingId(null);
          setForm({
            name: parsed.name || "",
            description: parsed.description || "",
            price: parsed.price || "",
            category: parsed.category || "Electronics",
            stock: 15,
            imageUrl: parsed.imageUrl || (parsed.images && parsed.images[0]) || "",
            images: Array.isArray(parsed.images) && parsed.images.length ? parsed.images : parsed.imageUrl ? [parsed.imageUrl] : [],
          });
          window.history.replaceState({}, "", "/admin");
        } catch {}
      }
    }
  }, [user]);

  const resetForm = () => {
    setEditingId(null);
    setForm({ name: "", description: "", price: "", category: "Electronics", stock: 10, imageUrl: "", images: [] });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);
    setUploading(true);
    try {
      const res = await axios.post("/api/upload", formData, {
        headers: {
          Authorization: "Bearer " + user?.token,
          "Content-Type": "multipart/form-data",
        },
      });
      setForm((prev) => ({ ...prev, imageUrl: prev.imageUrl || res.data.imageUrl, images: [...(prev.images || []), res.data.imageUrl] }));
    } catch (err) {
      alert(err.response?.data?.message || "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleImportFromAmazon = async (autoSave = true) => {
    if (!amazonUrl.trim()) return;
    setImportingAmazon(true);
    try {
      const res = await axios.post(
        "/api/products/import-amazon",
        {
          url: amazonUrl.trim(),
          category: amazonCategory,
          stock: Number(amazonStock) || 15,
          autoSave,
        },
        { headers }
      );
      if (autoSave) {
        alert(res.data.message);
        setAmazonUrl("");
        loadData();
      } else if (res.data.extracted) {
        setEditingId(null);
        setForm(res.data.extracted);
        alert("Details loaded into the Add Product form below—review and click Add Product!");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Could not import from Amazon URL");
    } finally {
      setImportingAmazon(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const gallery = Array.isArray(form.images) && form.images.length > 0 ? form.images : form.imageUrl ? [form.imageUrl] : [];
    const payload = { ...form, imageUrl: form.imageUrl || gallery[0] || "", images: gallery, price: Number(form.price), stock: Number(form.stock) };
    if (editingId) {
      await axios.put(`/api/products/${editingId}`, payload, { headers });
    } else {
      await axios.post("/api/products", payload, { headers });
    }
    resetForm();
    loadData();
  };

  const startEditProduct = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
      imageUrl: product.imageUrl,
      images: product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : [],
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBulkPriceAdjust = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Adjust prices in "${bulkCat}" by ${bulkPct}%?`)) return;
    setBulkRunning(true);
    try {
      const res = await axios.put(
        "/api/products/bulk-price",
        { category: bulkCat, percentChange: Number(bulkPct) },
        { headers }
      );
      alert(res.data.message);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Bulk price update failed");
    } finally {
      setBulkRunning(false);
    }
  };

  const handleQuickRestock = async (product) => {
    await axios.put(
      `/api/products/${product._id}`,
      { stock: product.stock + 10 },
      { headers }
    );
    loadData();
  };

  const handleDeleteProduct = async (id) => {
    await axios.delete("/api/products/" + id, { headers });
    loadData();
  };

  const handleSavePaymentSettings = async (e) => {
    e.preventDefault();
    setSavingPayment(true);
    try {
      await axios.put("/api/settings/payment", paymentForm, { headers });
      alert("Storefront Deal & FamPay / Bank UPI QR settings saved!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSavingPayment(false);
    }
  };

  const handleQrImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await axios.post("/api/upload", formData, {
        headers: {
          Authorization: "Bearer " + user?.token,
          "Content-Type": "multipart/form-data",
        },
      });
      setPaymentForm((prev) => ({ ...prev, customQrImageUrl: res.data.imageUrl }));
    } catch (err) {
      alert(err.response?.data?.message || "QR image upload failed");
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await axios.post("/api/coupons", couponForm, { headers });
      setCouponForm({ code: "", type: "percent", value: "", label: "" });
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create coupon");
    }
  };

  const handleToggleCoupon = async (id) => {
    await axios.put(`/api/coupons/${id}/toggle`, {}, { headers });
    loadData();
  };

  const handleDeleteCoupon = async (id) => {
    await axios.delete(`/api/coupons/${id}`, { headers });
    loadData();
  };

  const handleStatusChange = async (id, status) => {
    await axios.put("/api/orders/" + id + "/status", { status }, { headers });
    loadData();
  };

  const handleResolveReturn = async (orderId, status) => {
    const adminNote = window.prompt(`Optional note for ${status} decision:`, "") ?? "";
    await axios.put(`/api/orders/${orderId}/return-resolve`, { status, adminNote }, { headers });
    loadData();
  };

  const handleAnswerProductQuestion = async (productId, qId) => {
    const answer = qaAnswers[qId]?.trim();
    if (!answer) return;
    await axios.put(`/api/products/${productId}/questions/${qId}/answer`, { answer }, { headers });
    setQaAnswers((prev) => ({ ...prev, [qId]: "" }));
    loadData();
  };

  const handleReplyTicket = async (ticketId) => {
    const adminReply = ticketReplies[ticketId]?.trim();
    if (!adminReply) return;
    await axios.put(`/api/support/${ticketId}/reply`, { adminReply }, { headers });
    setTicketReplies((prev) => ({ ...prev, [ticketId]: "" }));
    loadData();
  };

  const handleTogglePermission = async (targetUser) => {
    const newRole = targetUser.role === "admin" ? "customer" : "admin";
    await axios.put(
      "/api/auth/users/" + targetUser._id + "/role",
      { role: newRole },
      { headers }
    );
    loadData();
  };

  const handleExportOrdersCsv = () => {
    const csvHeaders = [
      "Order Number",
      "Date",
      "Customer",
      "Email",
      "Subtotal (INR)",
      "Discount (INR)",
      "GST (INR)",
      "Total (INR)",
      "Payment Method",
      "Status",
      "Return Status",
      "Shipping Address",
    ];

    const rows = orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleDateString("en-IN"),
      `"${(o.user?.fullName || "").replace(/"/g, '""')}"`,
      o.user?.email || "",
      o.subtotal ?? o.totalAmount,
      o.discountAmount || 0,
      o.gstAmount || 0,
      o.totalAmount,
      `"${(o.paymentMethod || "").replace(/"/g, '""')}"`,
      o.status,
      o.returnRequest?.status || "None",
      `"${(o.shippingAddress || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [csvHeaders.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `shopsphere-sales-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (user?.role !== "admin") {
    return <div className="container py-5 text-center text-danger">Admins only.</div>;
  }

  const activeOrders = orders.filter((o) => o.status !== "Cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  const unansweredQuestions = products.flatMap((p) =>
    (p.questions || [])
      .filter((q) => !q.answer)
      .map((q) => ({ productId: p._id, productName: p.name, ...q }))
  );

  const categoryStats = ["Electronics", "Audio & Wearables", "Workspace", "Lifestyle", "Smart Home", "Gaming & Consoles", "Kitchen & Appliances", "Fitness & Outdoor"].map((cat) => {
    const catProducts = products.filter((p) => p.category === cat);
    const totalStock = catProducts.reduce((sum, p) => sum + p.stock, 0);
    return { name: cat, count: catProducts.length, totalStock };
  });

  const statusStats = ["Confirmed", "Shipped", "Delivered", "Cancelled"].map((st) => ({
    status: st,
    count: orders.filter((o) => o.status === st).length,
  }));

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-4">Admin Dashboard</h2>

      {/* Analytics KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-dark text-light">
            <div className="small text-secondary">Total Revenue</div>
            <div className="fs-4 fw-bold text-warning">₹{totalRevenue.toLocaleString("en-IN")}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 p-3">
            <div className="small text-muted">Total Orders</div>
            <div className="fs-4 fw-bold">{orders.length}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 p-3">
            <div className="small text-muted">Open Support Tickets</div>
            <div className="fs-4 fw-bold text-primary">
              {tickets.filter((t) => t.status === "Open").length}
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 p-3">
            <div className="small text-muted">Low Stock Alerts (≤5)</div>
            <div className={"fs-4 fw-bold " + (lowStockCount > 0 ? "text-danger" : "text-success")}>
              {lowStockCount}
            </div>
          </div>
        </div>
      </div>

      {/* Category & Order Status Charts */}
      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="card border-0 shadow-sm rounded-4 p-4 h-100">
            <h6 className="fw-bold mb-3">Inventory Distribution by Category</h6>
            {categoryStats.map((c) => {
              const pct = products.length ? Math.round((c.count / products.length) * 100) : 0;
              return (
                <div key={c.name} className="mb-3">
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="fw-semibold">{c.name}</span>
                    <span className="text-muted">{c.count} items ({c.totalStock} units)</span>
                  </div>
                  <div className="progress" style={{ height: "8px" }}>
                    <div className="progress-bar bg-dark" style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-md-6">
          <div className="card border-0 shadow-sm rounded-4 p-4 h-100">
            <h6 className="fw-bold mb-3">Order Fulfillment Breakdown</h6>
            {statusStats.map((s) => {
              const pct = orders.length ? Math.round((s.count / orders.length) * 100) : 0;
              const barColor =
                s.status === "Delivered"
                  ? "bg-success"
                  : s.status === "Cancelled"
                  ? "bg-danger"
                  : s.status === "Shipped"
                  ? "bg-info"
                  : "bg-warning";
              return (
                <div key={s.status} className="mb-3">
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="fw-semibold">{s.status}</span>
                    <span className="text-muted">{s.count} orders ({pct}%)</span>
                  </div>
                  <div className="progress" style={{ height: "8px" }}>
                    <div className={`progress-bar ${barColor}`} style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Auto-Import Product from Amazon URL */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <div>
            <h5 className="fw-bold mb-0">
              <i className="bi bi-cloud-download-fill text-warning me-2"></i>
              Auto-Import Product from Amazon
            </h5>
            <small className="text-muted">
              Paste any Amazon product link (amazon.in / amazon.com / amzn.in) to automatically extract its title, ₹ price, image, and specs onto ShopSphere.
            </small>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText("javascript:(function(){var t=(document.getElementById('productTitle')||document.querySelector('h1'))?.innerText?.trim()||document.title;var pEl=document.querySelector('.a-price-whole');var p=pEl?parseInt(pEl.innerText.replace(/[^0-9]/g,''),10):1999;var thumbs=[...document.querySelectorAll('#altImages img, #imageBlock img')].map(i=>i.getAttribute('data-old-hires')||i.src).filter(u=>u&&u.startsWith('http')&&!u.includes('play-button')&&!u.includes('360')).map(u=>u.replace(/\._[A-Z0-9_,]+_\./,'.'));var mainImg=document.getElementById('landingImage');if(mainImg){var mUrl=mainImg.getAttribute('data-old-hires')||mainImg.src;if(mUrl)thumbs.unshift(mUrl.replace(/\._[A-Z0-9_,]+_\./,'.'));}var imgs=[...new Set(thumbs)].slice(0,8);var bullets=[...document.querySelectorAll('#feature-bullets li span.a-list-item')].map(e=>e.innerText.trim()).filter(x=>x.length>10).slice(0,3).join(' • ');var payload=encodeURIComponent(JSON.stringify({name:t.slice(0,140),price:p||1999,imageUrl:imgs[0]||'',images:imgs,description:(bullets||t).slice(0,450)}));window.open('https://shopsphere-seven-delta.vercel.app/admin?amz_import='+payload,'_blank');})();");
              alert("1-Click Amazon Bookmarklet copied! Bookmark any page in Chrome, click Edit, and paste this into the URL field.");
            }}
            className="btn btn-sm btn-outline-warning text-dark fw-semibold"
            title="Bypasses Amazon CAPTCHAs by grabbing live title, image, and ₹ price straight from your open Amazon tab"
          >
            <i className="bi bi-bookmark-star-fill me-1"></i>Copy 1-Click Amazon Bookmarklet
          </button>
        </div>
        <div className="row g-2 align-items-center mt-1">
          <div className="col-md-5">
            <input
              type="url"
              className="form-control"
              placeholder="https://www.amazon.in/dp/..."
              value={amazonUrl}
              onChange={(e) => setAmazonUrl(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <select
              className="form-select"
              value={amazonCategory}
              onChange={(e) => setAmazonCategory(e.target.value)}
            >
              <option>Electronics</option>
              <option>Audio & Wearables</option>
              <option>Workspace</option>
              <option>Lifestyle</option>
              <option>Smart Home</option>
              <option>Gaming & Consoles</option>
              <option>Kitchen & Appliances</option>
              <option>Fitness & Outdoor</option>
            </select>
          </div>
          <div className="col-md-2">
            <input
              type="number"
              className="form-control"
              placeholder="Stock"
              value={amazonStock}
              onChange={(e) => setAmazonStock(e.target.value)}
            />
          </div>
          <div className="col-md-3 d-flex gap-2">
            <button
              type="button"
              disabled={importingAmazon || !amazonUrl.trim()}
              onClick={() => handleImportFromAmazon(true)}
              className="btn btn-dark flex-grow-1 fw-semibold"
            >
              {importingAmazon ? "Importing..." : "Import & Publish"}
            </button>
            <button
              type="button"
              disabled={importingAmazon || !amazonUrl.trim()}
              onClick={() => handleImportFromAmazon(false)}
              className="btn btn-outline-secondary"
              title="Fill form first so you can edit price or title before saving"
            >
              Preview
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Section */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">
            {editingId ? "Edit Product" : "Add New Product"}
          </h5>
          {editingId && (
            <button onClick={resetForm} className="btn btn-sm btn-outline-secondary">
              Cancel Edit
            </button>
          )}
        </div>
        <form onSubmit={handleSaveProduct} className="row g-3">
          <div className="col-md-4">
            <input
              type="text"
              className="form-control"
              placeholder="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option>Electronics</option>
              <option>Audio & Wearables</option>
              <option>Workspace</option>
              <option>Lifestyle</option>
              <option>Smart Home</option>
              <option>Gaming & Consoles</option>
              <option>Kitchen & Appliances</option>
              <option>Fitness & Outdoor</option>
            </select>
          </div>
          <div className="col-md-2">
            <input
              type="number"
              className="form-control"
              placeholder="Price (₹)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
          </div>
          <div className="col-md-3">
            <input
              type="number"
              className="form-control"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              required
            />
          </div>
          <div className="col-md-6">
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Image URL or upload from PC →"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                required
              />
              <label className="btn btn-outline-dark mb-0">
                <i className="bi bi-upload me-1"></i>
                {uploading ? "Uploading..." : "Upload File"}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleImageUpload}
                />
              </label>
            </div>
          </div>
          <div className="col-md-6">
            <input
              type="text"
              className="form-control"
              placeholder="Short Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>
          {form.images && form.images.length > 0 && (
            <div className="col-12">
              <div className="small fw-semibold mb-1">
                Product Gallery Images ({form.images.length} images attached):
              </div>
              <div className="d-flex flex-wrap gap-2">
                {form.images.map((img, idx) => (
                  <div key={idx} className="position-relative border rounded-3 p-1 bg-light" style={{ width: "68px", height: "68px" }}>
                    <img
                      src={img}
                      alt={`Gallery ${idx + 1}`}
                      className="w-100 h-100 rounded-2"
                      style={{ objectFit: "cover" }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = form.images.filter((_, i) => i !== idx);
                        setForm({
                          ...form,
                          images: filtered,
                          imageUrl: idx === 0 ? filtered[0] || "" : form.imageUrl,
                        });
                      }}
                      className="btn btn-danger btn-sm position-absolute top-0 end-0 p-0 d-flex align-items-center justify-content-center"
                      style={{ width: "18px", height: "18px", fontSize: "10px" }}
                      title="Remove image"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="col-12">
            <button type="submit" disabled={uploading} className="btn btn-dark">
              {editingId ? "Update Product" : "Add Product"}
            </button>
          </div>
        </form>
      </div>

      {/* FamPay / Bank UPI QR & Flash Deal Banner Settings */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <h5 className="fw-bold mb-1">
          <i className="bi bi-qr-code text-warning me-2"></i>FamPay / Bank UPI QR & Deal Banner Settings
        </h5>
        <small className="text-muted d-block mb-3">
          Configure your checkout UPI QR code (FamPay or Bank UPI) and your Storefront Deal of the Day banner.
        </small>
        <form onSubmit={handleSavePaymentSettings} className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label small fw-semibold">UPI ID (FamPay or Bank)</label>
            <input
              type="text"
              className="form-control"
              placeholder="yourname@fam or name@okaxis"
              value={paymentForm.upiId}
              onChange={(e) => setPaymentForm({ ...paymentForm, upiId: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Payee / Store Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="ShopSphere"
              value={paymentForm.payeeName}
              onChange={(e) => setPaymentForm({ ...paymentForm, payeeName: e.target.value })}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Checkout Label</label>
            <input
              type="text"
              className="form-control"
              placeholder="FamPay / Bank UPI"
              value={paymentForm.qrProviderLabel}
              onChange={(e) => setPaymentForm({ ...paymentForm, qrProviderLabel: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Or Upload Static QR Screenshot</label>
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="QR image URL (optional)"
                value={paymentForm.customQrImageUrl}
                onChange={(e) => setPaymentForm({ ...paymentForm, customQrImageUrl: e.target.value })}
              />
              <label className="btn btn-outline-dark mb-0">
                <i className="bi bi-upload"></i>
                <input type="file" accept="image/*" hidden onChange={handleQrImageUpload} />
              </label>
            </div>
          </div>

          <div className="col-12"><hr className="my-1" /></div>

          <div className="col-md-4">
            <label className="form-label small fw-semibold">Deal Banner Headline</label>
            <input
              type="text"
              className="form-control"
              value={paymentForm.dealTitle}
              onChange={(e) => setPaymentForm({ ...paymentForm, dealTitle: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Deal Subtitle</label>
            <input
              type="text"
              className="form-control"
              value={paymentForm.dealSubtitle}
              onChange={(e) => setPaymentForm({ ...paymentForm, dealSubtitle: e.target.value })}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Deal Promo Code</label>
            <input
              type="text"
              className="form-control text-uppercase"
              value={paymentForm.dealCode}
              onChange={(e) => setPaymentForm({ ...paymentForm, dealCode: e.target.value })}
            />
          </div>
          <div className="col-md-2">
            <div className="form-check form-switch mb-2">
              <input
                className="form-check-input"
                type="checkbox"
                checked={paymentForm.dealActive}
                onChange={(e) => setPaymentForm({ ...paymentForm, dealActive: e.target.checked })}
                id="dealActiveSwitch"
              />
              <label className="form-check-label small fw-semibold" htmlFor="dealActiveSwitch">
                Banner Active
              </label>
            </div>
          </div>

          <div className="col-12">
            <button type="submit" disabled={savingPayment} className="btn btn-dark">
              {savingPayment ? "Saving..." : "Save Storefront & UPI Settings"}
            </button>
          </div>
        </form>
      </div>

      {/* Promo Code Manager Section */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-tag-fill text-warning me-2"></i>Promo Code Manager
        </h5>
        <form onSubmit={handleCreateCoupon} className="row g-2 mb-3">
          <div className="col-md-3">
            <input
              type="text"
              className="form-control text-uppercase"
              placeholder="Code (e.g. SAVE25)"
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
              required
            />
          </div>
          <div className="col-md-2">
            <select
              className="form-select"
              value={couponForm.type}
              onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })}
            >
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat (₹)</option>
            </select>
          </div>
          <div className="col-md-2">
            <input
              type="number"
              className="form-control"
              placeholder="Value"
              value={couponForm.value}
              onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
              required
            />
          </div>
          <div className="col-md-3">
            <input
              type="text"
              className="form-control"
              placeholder="Label (e.g. 25% Monsoon Deal)"
              value={couponForm.label}
              onChange={(e) => setCouponForm({ ...couponForm, label: e.target.value })}
              required
            />
          </div>
          <div className="col-md-2">
            <button type="submit" className="btn btn-dark w-100">+ Add Coupon</button>
          </div>
        </form>

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Label</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td className="fw-bold">{c.code}</td>
                  <td>{c.type === "percent" ? `${c.value}%` : `₹${c.value}`}</td>
                  <td className="small">{c.label}</td>
                  <td>
                    <span className={"badge " + (c.isActive ? "bg-success" : "bg-secondary")}>
                      {c.isActive ? "Active" : "Paused"}
                    </span>
                  </td>
                  <td className="text-end">
                    <button
                      onClick={() => handleToggleCoupon(c._id)}
                      className="btn btn-sm btn-outline-secondary me-2"
                    >
                      {c.isActive ? "Pause" : "Activate"}
                    </button>
                    <button
                      onClick={() => handleDeleteCoupon(c._id)}
                      className="btn btn-sm btn-outline-danger"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unanswered Product Q&A Moderation Queue */}
      {unansweredQuestions.length > 0 && (
        <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
          <h5 className="fw-bold mb-3">
            <i className="bi bi-chat-left-dots-fill text-warning me-2"></i>
            Unanswered Product Questions ({unansweredQuestions.length})
          </h5>
          <div className="d-flex flex-column gap-3">
            {unansweredQuestions.map((q) => (
              <div key={q._id} className="p-3 bg-light rounded-3 border">
                <div className="small fw-bold text-primary mb-1">{q.productName}</div>
                <div className="small mb-2">
                  <strong>Q ({q.userName}):</strong> {q.question}
                </div>
                <div className="input-group input-group-sm">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Type official seller reply..."
                    value={qaAnswers[q._id] || ""}
                    onChange={(e) => setQaAnswers((prev) => ({ ...prev, [q._id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => handleAnswerProductQuestion(q.productId, q._id)}
                    className="btn btn-dark"
                  >
                    Publish Answer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customer Support Ticket Inbox */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-headset text-warning me-2"></i>Customer Support Inbox ({tickets.length})
        </h5>
        {tickets.length === 0 ? (
          <p className="text-muted small mb-0">No support tickets received yet.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {tickets.map((t) => (
              <div key={t._id} className="p-3 bg-light rounded-3 border">
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-1">
                  <div className="fw-bold small">
                    {t.ticketNumber} • {t.subject}{" "}
                    {t.orderNumber && <span className="badge bg-dark ms-1">{t.orderNumber}</span>}
                  </div>
                  <span className={"badge " + (t.status === "Resolved" ? "bg-success" : "bg-warning text-dark")}>
                    {t.status}
                  </span>
                </div>
                <div className="small text-muted mb-1">
                  From: {t.name} ({t.email})
                </div>
                <p className="small mb-2">{t.message}</p>
                {t.adminReply ? (
                  <div className="small text-success fw-semibold">
                    <i className="bi bi-check2-circle me-1"></i>Replied: {t.adminReply}
                  </div>
                ) : (
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Write reply (emails customer automatically via Brevo)..."
                      value={ticketReplies[t._id] || ""}
                      onChange={(e) =>
                        setTicketReplies((prev) => ({ ...prev, [t._id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => handleReplyTicket(t._id)}
                      className="btn btn-dark"
                    >
                      Send Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

                  {/* Catalog Inventory Section */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h5 className="fw-bold mb-0">Catalog Inventory ({products.length})</h5>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyLowStock((prev) => !prev)}
              className={"btn btn-sm " + (onlyLowStock ? "btn-danger" : "btn-outline-danger")}
            >
              <i className="bi bi-exclamation-triangle me-1"></i>
              Low Stock (≤5)
            </button>
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ width: "180px" }}
              placeholder="Search catalog..."
              value={invSearch}
              onChange={(e) => setInvSearch(e.target.value)}
            />
            <select
              className="form-select form-select-sm"
              style={{ width: "170px" }}
              value={invCategory}
              onChange={(e) => setInvCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option>Electronics</option>
              <option>Audio & Wearables</option>
              <option>Workspace</option>
              <option>Lifestyle</option>
              <option>Smart Home</option>
              <option>Gaming & Consoles</option>
              <option>Kitchen & Appliances</option>
              <option>Fitness & Outdoor</option>
            </select>
          </div>
        </div>

        {/* Bulk Category Price Adjustment Bar */}
        <form onSubmit={handleBulkPriceAdjust} className="row g-2 align-items-center bg-light p-2 px-3 rounded-3 border mb-3">
          <div className="col-auto small fw-bold">
            <i className="bi bi-percent text-warning me-1"></i>Bulk Price Sale / Adjust:
          </div>
          <div className="col-auto">
            <select
              className="form-select form-select-sm"
              value={bulkCat}
              onChange={(e) => setBulkCat(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option>Electronics</option>
              <option>Audio & Wearables</option>
              <option>Workspace</option>
              <option>Lifestyle</option>
              <option>Smart Home</option>
              <option>Gaming & Consoles</option>
              <option>Kitchen & Appliances</option>
              <option>Fitness & Outdoor</option>
            </select>
          </div>
          <div className="col-auto">
            <div className="input-group input-group-sm" style={{ width: "125px" }}>
              <input
                type="number"
                className="form-control"
                value={bulkPct}
                onChange={(e) => setBulkPct(e.target.value)}
                required
              />
              <span className="input-group-text">%</span>
            </div>
          </div>
          <div className="col-auto">
            <button type="submit" disabled={bulkRunning} className="btn btn-sm btn-dark">
              {bulkRunning ? "Applying..." : "Apply Price Change"}
            </button>
          </div>
          <div className="col-auto small text-muted">
            (e.g. <code>-10</code> for 10% off — triggers Price-Drop emails)
          </div>
        </form>
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
                            {products
                .filter(
                  (p) =>
                    (invCategory === "All" || p.category === invCategory) && (!onlyLowStock || p.stock <= 5) &&
                    (!invSearch.trim() || p.name.toLowerCase().includes(invSearch.toLowerCase()))
                )
                .map((p) => (
                <tr key={p._id}>
                  <td className="fw-semibold">
                    {p.name}
                    {p.stockAlerts?.length > 0 && (
                      <span className="badge bg-info text-dark ms-2" title="Customers waiting for restock email">
                        <i className="bi bi-bell-fill me-1"></i>{p.stockAlerts.length} waiting
                      </span>
                    )}
                  </td>
                  <td>{p.category}</td>
                  <td>₹{p.price.toLocaleString("en-IN")}</td>
                  <td>
                    <span className={"badge " + (p.stock <= 5 ? "bg-danger" : "bg-light text-dark border")}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="text-end">
                    <button
                      onClick={() => handleQuickRestock(p)}
                      className="btn btn-sm btn-outline-success me-2"
                      title="Add +10 stock and notify waiting emails"
                    >
                      +10 Stock
                    </button>
                    <button
                      onClick={() => startEditProduct(p)}
                      className="btn btn-sm btn-outline-primary me-2"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(p._id)}
                      className="btn btn-sm btn-outline-danger"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Permissions Section */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="fw-bold mb-0">
              <i className="bi bi-shield-lock-fill text-warning me-2"></i>
              User Permissions (Product Management Access)
            </h5>
            <small className="text-muted">
              Control which users are allowed to add, edit, or delete products.
            </small>
          </div>
          <span className="badge bg-dark">{users.length} Users</span>
        </div>

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Current Role</th>
                <th>Can Add Products?</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const canAdd = u.role === "admin";
                const isSelf = u._id === user._id;
                return (
                  <tr key={u._id}>
                    <td className="fw-semibold">
                      {u.fullName} {isSelf && <span className="badge bg-secondary ms-1">You</span>}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={"badge " + (canAdd ? "bg-warning text-dark" : "bg-light text-dark border")}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      {canAdd ? (
                        <span className="text-success fw-semibold">
                          <i className="bi bi-check-circle-fill me-1"></i>Allowed
                        </span>
                      ) : (
                        <span className="text-muted">
                          <i className="bi bi-x-circle me-1"></i>Customer Only
                        </span>
                      )}
                    </td>
                    <td className="text-end">
                      <button
                        disabled={isSelf}
                        onClick={() => handleTogglePermission(u)}
                        className={"btn btn-sm " + (canAdd ? "btn-outline-danger" : "btn-dark")}
                      >
                        {isSelf
                          ? "Primary Admin"
                          : canAdd
                          ? "Revoke Permission"
                          : "Allow Add Product"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Orders & Return Approvals Section */}
      <div className="card border-0 shadow-sm rounded-4 p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">Customer Orders & Returns ({orders.length})</h5>
          {orders.length > 0 && (
            <button onClick={handleExportOrdersCsv} className="btn btn-sm btn-outline-dark">
              <i className="bi bi-file-earmark-spreadsheet me-1"></i>Export Sales CSV
            </button>
          )}
        </div>
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Return / Replacement</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const req = o.returnRequest;
                const hasReq = req && req.status && req.status !== "None";
                return (
                  <tr key={o._id}>
                    <td className="fw-bold">{o.orderNumber}</td>
                    <td>
                      <div>{o.user?.fullName}</div>
                      <div className="small text-muted">{o.shippingAddress}</div>
                    </td>
                    <td>₹{o.totalAmount.toLocaleString("en-IN")}</td>
                    <td className="small">
                      {!hasReq ? (
                        <span className="text-muted">—</span>
                      ) : (
                        <div>
                          <span className="fw-semibold">{req.type}:</span> {req.reason}
                          <div className="mt-1 d-flex gap-1 align-items-center">
                            <span
                              className={
                                "badge " +
                                (req.status === "Approved"
                                  ? "bg-success"
                                  : req.status === "Rejected"
                                  ? "bg-danger"
                                  : "bg-warning text-dark")
                              }
                            >
                              {req.status}
                            </span>
                            {req.status === "Pending" && (
                              <>
                                <button
                                  onClick={() => handleResolveReturn(o._id, "Approved")}
                                  className="btn btn-sm btn-success py-0 px-2"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleResolveReturn(o._id, "Rejected")}
                                  className="btn btn-sm btn-danger py-0 px-2"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={o.status}
                        onChange={(e) => handleStatusChange(o._id, e.target.value)}
                      >
                        <option>Confirmed</option>
                        <option>Shipped</option>
                        <option>Delivered</option>
                        <option>Cancelled</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}