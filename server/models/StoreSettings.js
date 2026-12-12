import mongoose from "mongoose";

const storeSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    payeeName: { type: String, default: "ShopSphere" },
    upiId: { type: String, default: "" },
    qrProviderLabel: { type: String, default: "FamPay / Bank UPI" },
    customQrImageUrl: { type: String, default: "" },
    dealActive: { type: Boolean, default: true },
    dealTitle: { type: String, default: "Flash Deal of the Day — Extra 15% Off!" },
    dealSubtitle: { type: String, default: "Limited-time savings on Electronics, Audio & Workspace essentials." },
    dealCode: { type: String, default: "FESTIVE15" },
    dealEndTime: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("StoreSettings", storeSettingsSchema);