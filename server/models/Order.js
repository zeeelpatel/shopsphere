import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        category: { type: String, default: "" },
        price: Number,
        quantity: Number,
        imageUrl: String,
      },
    ],
    subtotal: { type: Number, default: 0 },
    couponCode: { type: String, default: "" },
    discountAmount: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    pointsRedeemed: { type: Number, default: 0 },
    pointsEarned: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    shippingAddress: { type: String, required: true },
    phone: { type: String, required: true },
    paymentMethod: { type: String, default: "Cash on Delivery" },
    giftWrap: { type: Boolean, default: false },
    giftMessage: { type: String, default: "" },
    deliveryInstructions: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Confirmed", "Shipped", "Delivered", "Cancelled"],
      default: "Confirmed",
    },
    returnRequest: {
      type: { type: String, enum: ["Return", "Replacement", ""], default: "" },
      reason: { type: String, default: "" },
      status: {
        type: String,
        enum: ["None", "Pending", "Approved", "Rejected"],
        default: "None",
      },
      adminNote: { type: String, default: "" },
      requestedAt: { type: Date },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);