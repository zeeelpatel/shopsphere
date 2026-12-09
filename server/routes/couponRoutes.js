import express from "express";
import Coupon from "../models/Coupon.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET /api/coupons (Admin: list all coupons)
router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/coupons (Admin: create coupon)
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const code = req.body.code?.trim().toUpperCase();
    const { type, value, label } = req.body;
    if (!code || !type || !value || !label) {
      return res.status(400).json({ message: "All coupon fields are required." });
    }
    const existing = await Coupon.findOne({ code });
    if (existing) {
      return res.status(400).json({ message: "Coupon code already exists." });
    }
    const coupon = await Coupon.create({
      code,
      type,
      value: Number(value),
      label: label.trim(),
      isActive: true,
    });
    res.status(201).json(coupon);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/coupons/:id/toggle (Admin: activate/deactivate coupon)
router.put("/:id/toggle", protect, adminOnly, async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    res.json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/coupons/:id (Admin: delete coupon)
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ message: "Coupon deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
