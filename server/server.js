import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import Coupon from "./models/Coupon.js";
import * as seedModule from "./seed.js";
import { seedExtraCategories } from "./seedExtra.js";

dotenv.config();
const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/coupons", couponRoutes);

app.get("/", (req, res) => {
  res.send("ShopSphere API is running...");
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/shopsphere")
  .then(async () => {
    console.log("Connected to MongoDB");
    const runSeed = seedModule.default || seedModule.seedDatabase || seedModule.seedData;
    if (typeof runSeed === "function") {
      await runSeed();
    }
    await seedExtraCategories();

    const couponCount = await Coupon.countDocuments();
    if (couponCount === 0) {
      await Coupon.insertMany([
        { code: "WELCOME10", type: "percent", value: 10, label: "10% Off Welcome Discount" },
        { code: "FESTIVE15", type: "percent", value: 15, label: "15% Off Festive Offer" },
        { code: "SHOP200", type: "flat", value: 200, label: "₹200 Flat Discount" },
      ]);
    }

    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
  });
