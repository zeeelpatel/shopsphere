import express from "express";
import StoreSettings from "../models/StoreSettings.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/payment", async (req, res) => {
  try {
    let settings = await StoreSettings.findOne({ key: "default" });
    if (!settings) {
      settings = await StoreSettings.create({ key: "default" });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/payment", protect, adminOnly, async (req, res) => {
  try {
    const {
      payeeName,
      upiId,
      qrProviderLabel,
      customQrImageUrl,
      dealActive,
      dealTitle,
      dealSubtitle,
      dealCode,
      dealEndTime,
    } = req.body;

    const updateFields = {};
    if (payeeName !== undefined) updateFields.payeeName = payeeName.trim() || "ShopSphere";
    if (upiId !== undefined) updateFields.upiId = upiId.trim();
    if (qrProviderLabel !== undefined) updateFields.qrProviderLabel = qrProviderLabel.trim() || "FamPay / Bank UPI";
    if (customQrImageUrl !== undefined) updateFields.customQrImageUrl = customQrImageUrl.trim();
    if (dealActive !== undefined) updateFields.dealActive = Boolean(dealActive);
    if (dealTitle !== undefined) updateFields.dealTitle = dealTitle.trim();
    if (dealSubtitle !== undefined) updateFields.dealSubtitle = dealSubtitle.trim();
    if (dealCode !== undefined) updateFields.dealCode = dealCode.trim().toUpperCase();
    if (dealEndTime !== undefined) updateFields.dealEndTime = dealEndTime.trim();

    const settings = await StoreSettings.findOneAndUpdate(
      { key: "default" },
      updateFields,
      { upsert: true, new: true }
    );
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;