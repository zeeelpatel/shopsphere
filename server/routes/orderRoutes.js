import express from "express";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { sendEmail } from "../utils/sendEmail.js";

const router = express.Router();

const formatOrderEmail = (order, customerName, heading, introText) => {
  const itemsRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6;">${item.name} × ${item.quantity}</td>
        <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: right;">₹${(
          item.price * item.quantity
        ).toLocaleString("en-IN")}</td>
      </tr>`
    )
    .join("");

  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="color: #111827; margin-bottom: 6px;">${heading}</h2>
      <p style="color: #374151;">Hi <strong>${customerName}</strong>,</p>
      <p style="color: #374151;">${introText}</p>
      <div style="background: #f9fafb; padding: 12px 16px; border-radius: 8px; margin: 16px 0; font-size: 14px;">
        <div><strong>Order ID:</strong> ${order.orderNumber}</div>
        <div><strong>Status:</strong> ${order.status}</div>
        <div><strong>Payment:</strong> ${order.paymentMethod}</div>
        <div><strong>Delivery Address:</strong> ${order.shippingAddress} (${order.phone})</div>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 12px;">
        <thead>
          <tr>
            <th style="text-align: left; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb;">Item</th>
            <th style="text-align: right; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb;">Amount</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <div style="font-size: 14px; text-align: right; color: #374151;">
        <div>Subtotal: ₹${(order.subtotal ?? order.totalAmount).toLocaleString("en-IN")}</div>
        ${
          order.discountAmount > 0
            ? `<div style="color: #16a34a;">Discount (${order.couponCode}): -₹${order.discountAmount.toLocaleString("en-IN")}</div>`
            : ""
        }
        ${
          order.gstAmount > 0
            ? `<div>Electronics GST: ₹${order.gstAmount.toLocaleString("en-IN")}</div>`
            : ""
        }
        <div style="font-size: 17px; font-weight: bold; color: #111827; margin-top: 6px;">
          Total Paid/Payable: ₹${order.totalAmount.toLocaleString("en-IN")}
        </div>
      </div>
    </div>
  `;
};

router.post("/track", async (req, res) => {
  try {
    const orderNumber = req.body.orderNumber?.trim().toUpperCase();
    const contact = req.body.contact?.trim().toLowerCase();
    if (!orderNumber || !contact) {
      return res.status(400).json({ message: "Enter both Order Number and Phone or Email." });
    }

    const order = await Order.findOne({ orderNumber }).populate("user", "fullName email");
    if (!order) {
      return res.status(404).json({ message: "No order found with that Order Number." });
    }

    const matchesPhone = order.phone?.replace(/\s+/g, "").endsWith(contact.replace(/\s+/g, ""));
    const matchesEmail = order.user?.email?.toLowerCase() === contact;

    if (!matchesPhone && !matchesEmail) {
      return res.status(403).json({ message: "Phone number or email does not match this order." });
    }

    res.json({
      orderNumber: order.orderNumber,
      status: order.status,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      shippingAddress: order.shippingAddress,
      giftWrap: order.giftWrap,
      returnRequest: order.returnRequest,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/validate-coupon", protect, async (req, res) => {
  try {
    const code = req.body.code?.trim().toUpperCase();
    const subtotal = Number(req.body.subtotal || 0);
    const coupon = await Coupon.findOne({ code, isActive: true });

    if (!coupon) {
      return res.status(400).json({ message: "Invalid or expired promo code." });
    }

    let discount =
      coupon.type === "percent"
        ? Math.round((subtotal * coupon.value) / 100)
        : coupon.value;
    if (discount > subtotal) discount = subtotal;

    res.json({ code: coupon.code, discount, label: coupon.label });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", protect, async (req, res) => {
  try {
    const {
      items,
      subtotal,
      couponCode,
      discountAmount,
      gstAmount,
      pointsRedeemed = 0,
      totalAmount,
      shippingAddress,
      phone,
      paymentMethod,
      paymentId,
      giftWrap = false,
      giftMessage = "",
      deliveryInstructions = "",
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const orderNumber = "ORD-" + Date.now().toString().slice(-6);
    const formattedPayment = paymentId
      ? `${paymentMethod} (Ref: ${paymentId})`
      : paymentMethod;

        const dbUser = await User.findById(req.user._id);
    const availablePts = dbUser?.rewardPoints || 0;
    const safePointsUsed = Math.max(0, Math.min(Number(pointsRedeemed) || 0, availablePts));
    const milestoneBonus = Number(subtotal || 0) >= 2000 ? 25 : 0;
    const earnedPts = Math.floor(Number(totalAmount || 0) / 100) + milestoneBonus;

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      items,
      subtotal: subtotal ?? totalAmount,
      couponCode: couponCode || "",
      discountAmount: discountAmount || 0,
      gstAmount: gstAmount || 0,
      pointsRedeemed: safePointsUsed,
      pointsEarned: earnedPts,
      totalAmount,
      shippingAddress,
      phone,
      paymentMethod: formattedPayment,
      giftWrap: Boolean(giftWrap),
      giftMessage: giftWrap ? String(giftMessage || "").trim() : "",
      deliveryInstructions: String(deliveryInstructions || "").trim(),
    });

    if (dbUser) {
      dbUser.rewardPoints = Math.max(0, availablePts - safePointsUsed + earnedPts);
      await dbUser.save();
    }

    for (const item of items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }

    sendEmail({
      toEmail: req.user.email,
      toName: req.user.fullName,
      subject: `ShopSphere Order Confirmed — ${order.orderNumber}`,
      htmlContent: formatOrderEmail(
        order,
        req.user.fullName,
        "Thank You for Your Order!",
        "Your order has been confirmed and is being prepared for dispatch."
      ),
    }).catch((err) => console.error("Order confirmation email failed:", err.message));

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/my", protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id/cancel", protect, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.status !== "Confirmed") {
      return res
        .status(400)
        .json({ message: "Only confirmed orders that have not shipped can be cancelled." });
    }

        order.status = "Cancelled";
    await order.save();

    if (order.pointsRedeemed > 0 || order.pointsEarned > 0) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { rewardPoints: (order.pointsRedeemed || 0) - (order.pointsEarned || 0) },
      });
    }

    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    sendEmail({
      toEmail: req.user.email,
      toName: req.user.fullName,
      subject: `ShopSphere Order Cancelled — ${order.orderNumber}`,
      htmlContent: formatOrderEmail(
        order,
        req.user.fullName,
        "Your Order Has Been Cancelled",
        "As requested, your order has been cancelled and item stock has been restored."
      ),
    }).catch((err) => console.error("Order cancellation email failed:", err.message));

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "fullName email")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    ).populate("user", "fullName email");

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.user?.email) {
      const statusMessages = {
        Shipped: "Great news! Your ShopSphere package has been shipped and is on its way.",
        Delivered: "Your ShopSphere order has been delivered. We hope you enjoy your purchase!",
        Cancelled: "Your ShopSphere order status has been updated to Cancelled.",
        Confirmed: "Your ShopSphere order is confirmed.",
      };

      sendEmail({
        toEmail: order.user.email,
        toName: order.user.fullName,
        subject: `Order ${order.orderNumber} is now ${order.status} — ShopSphere`,
        htmlContent: formatOrderEmail(
          order,
          order.user.fullName,
          `Order Update: ${order.status}`,
          statusMessages[order.status] || `Your order status is now ${order.status}.`
        ),
      }).catch((err) => console.error("Status update email failed:", err.message));
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/:id/return", protect, async (req, res) => {
  try {
    const { type, reason } = req.body;
    if (!["Return", "Replacement"].includes(type) || !reason?.trim()) {
      return res.status(400).json({ message: "Select Return or Replacement and provide a reason." });
    }

    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.status !== "Delivered") {
      return res.status(400).json({ message: "Returns or replacements can only be requested after delivery." });
    }
    if (order.returnRequest?.status === "Pending" || order.returnRequest?.status === "Approved") {
      return res.status(400).json({ message: "A return/replacement request is already active for this order." });
    }

    order.returnRequest = {
      type,
      reason: reason.trim(),
      status: "Pending",
      adminNote: "",
      requestedAt: new Date(),
    };
    await order.save();
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id/return-resolve", protect, adminOnly, async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid resolution status" });
    }

    const order = await Order.findById(req.params.id).populate("user", "fullName email");
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.returnRequest.status = status;
    order.returnRequest.adminNote = adminNote?.trim() || "";
    await order.save();

    if (status === "Approved" && order.returnRequest.type === "Return") {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
    }

    if (order.user?.email) {
      sendEmail({
        toEmail: order.user.email,
        toName: order.user.fullName,
        subject: `${order.returnRequest.type} Request ${status} — ${order.orderNumber}`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #111827;">${order.returnRequest.type} Request ${status}</h2>
            <p>Hi <strong>${order.user.fullName}</strong>,</p>
            <p>Your <strong>${order.returnRequest.type}</strong> request for order <strong>${order.orderNumber}</strong> has been <strong>${status}</strong>.</p>
            ${order.returnRequest.adminNote ? `<p><strong>Admin Note:</strong> ${order.returnRequest.adminNote}</p>` : ""}
          </div>
        `,
      }).catch((err) => console.error("Return email failed:", err.message));
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/:id/return", protect, async (req, res) => {
  try {
    const { type, reason } = req.body;
    if (!["Return", "Replacement"].includes(type) || !reason?.trim()) {
      return res.status(400).json({ message: "Select Return or Replacement and provide a reason." });
    }

    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.status !== "Delivered") {
      return res.status(400).json({ message: "Returns or replacements can only be requested after delivery." });
    }
    if (order.returnRequest?.status === "Pending" || order.returnRequest?.status === "Approved") {
      return res.status(400).json({ message: "A return/replacement request is already active for this order." });
    }

    order.returnRequest = {
      type,
      reason: reason.trim(),
      status: "Pending",
      adminNote: "",
      requestedAt: new Date(),
    };
    await order.save();
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id/return-resolve", protect, adminOnly, async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid resolution status" });
    }

    const order = await Order.findById(req.params.id).populate("user", "fullName email");
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.returnRequest.status = status;
    order.returnRequest.adminNote = adminNote?.trim() || "";
    await order.save();

    if (status === "Approved" && order.returnRequest.type === "Return") {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
    }

    if (order.user?.email) {
      sendEmail({
        toEmail: order.user.email,
        toName: order.user.fullName,
        subject: `${order.returnRequest.type} Request ${status} — ${order.orderNumber}`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #111827;">${order.returnRequest.type} Request ${status}</h2>
            <p>Hi <strong>${order.user.fullName}</strong>,</p>
            <p>Your <strong>${order.returnRequest.type}</strong> request for order <strong>${order.orderNumber}</strong> has been <strong>${status}</strong>.</p>
            ${order.returnRequest.adminNote ? `<p><strong>Admin Note:</strong> ${order.returnRequest.adminNote}</p>` : ""}
          </div>
        `,
      }).catch((err) => console.error("Return email failed:", err.message));
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;