import express from "express";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { sendEmail } from "../utils/sendEmail.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, sort } = req.query;
    const query = {};

    if (category && category !== "All") query.category = category;
    if (search) query.name = { $regex: search, $options: "i" };
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    let sortOption = { createdAt: -1 };
    if (sort === "price_asc") sortOption = { price: 1 };
    else if (sort === "price_desc") sortOption = { price: -1 };
    else if (sort === "rating") sortOption = { rating: -1, numReviews: -1 };

    const products = await Product.find(query).sort(sortOption);
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const { name, description, price, category, stock, imageUrl } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const previousStock = product.stock;
    const nextStock = stock !== undefined ? Number(stock) : product.stock;

    product.name = name ?? product.name;
    product.description = description ?? product.description;
    product.price = price !== undefined ? Number(price) : product.price;
    product.category = category ?? product.category;
    product.stock = nextStock;
    product.imageUrl = imageUrl ?? product.imageUrl;

    // Trigger back-in-stock emails if item was out of stock and is now restocked
    const subscribers = [...(product.stockAlerts || [])];
    if (previousStock <= 0 && nextStock > 0 && subscribers.length > 0) {
      product.stockAlerts = [];
      const clientUrl = (process.env.CLIENT_URL || "https://shopsphere-seven-delta.vercel.app").replace(/\/$/, "");
      const productLink = `${clientUrl}/product/${product._id}`;

      for (const subscriberEmail of subscribers) {
        sendEmail({
          toEmail: subscriberEmail,
          subject: `Back in Stock: ${product.name} — ShopSphere`,
          htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
              <h2 style="color: #111827;">Good News! It's Back in Stock</h2>
              <p><strong>${product.name}</strong> (₹${product.price.toLocaleString("en-IN")}) is available again on ShopSphere.</p>
              <a href="${productLink}" style="display: inline-block; padding: 12px 24px; margin: 16px 0; background-color: #111827; color: #facc15; text-decoration: none; font-weight: bold; border-radius: 8px;">
                View Product Now
              </a>
            </div>
          `,
        }).catch((err) => console.error("Stock alert email error:", err.message));
      }
    }

    const updated = await product.save();
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST /api/products/:id/reviews (Verified buyers only)
router.post("/:id/reviews", protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const hasPurchased = await Order.exists({
      user: req.user._id,
      status: { $ne: "Cancelled" },
      "items.product": product._id,
    });

    if (!hasPurchased) {
      return res.status(403).json({
        message: "Only verified buyers who have ordered this product can submit a review.",
      });
    }

    const existingReview = product.reviews.find(
      (r) => r.user.toString() === req.user._id.toString()
    );

    if (existingReview) {
      existingReview.rating = Number(rating);
      existingReview.comment = comment;
    } else {
      product.reviews.push({
        user: req.user._id,
        name: req.user.fullName,
        rating: Number(rating),
        comment,
        helpfulVotes: [],
      });
    }

    product.numReviews = product.reviews.length;
    product.rating =
      product.reviews.reduce((acc, item) => item.rating + acc, 0) /
      product.reviews.length;

    await product.save();
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST /api/products/:id/reviews/:reviewId/helpful
router.post("/:id/reviews/:reviewId/helpful", protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const review = product.reviews.id(req.params.reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    const userId = req.user._id.toString();
    const alreadyVoted = review.helpfulVotes.some((id) => id.toString() === userId);
    if (alreadyVoted) {
      review.helpfulVotes = review.helpfulVotes.filter((id) => id.toString() !== userId);
    } else {
      review.helpfulVotes.push(req.user._id);
    }

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/products/:id/questions
router.post("/:id/questions", protect, async (req, res) => {
  try {
    const questionText = req.body.question?.trim();
    if (!questionText) return res.status(400).json({ message: "Question cannot be empty" });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    product.questions.push({
      user: req.user._id,
      userName: req.user.fullName,
      question: questionText,
    });

    await product.save();
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/products/:id/questions/:qId/answer
router.put("/:id/questions/:qId/answer", protect, adminOnly, async (req, res) => {
  try {
    const answerText = req.body.answer?.trim();
    if (!answerText) return res.status(400).json({ message: "Answer cannot be empty" });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const q = product.questions.id(req.params.qId);
    if (!q) return res.status(404).json({ message: "Question not found" });

    q.answer = answerText;
    q.answeredBy = req.user.fullName;

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST /api/products/:id/stock-alert
router.post("/:id/stock-alert", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) return res.status(400).json({ message: "Valid email is required" });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    if (!product.stockAlerts.includes(email)) {
      product.stockAlerts.push(email);
      await product.save();
    }

    res.json({ message: "You're on the list! We'll notify you as soon as it's back in stock." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "Product removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;