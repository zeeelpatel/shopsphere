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

// PUT /api/products/bulk-price (Admin bulk category price adjustment + price drop notifications)
router.put("/bulk-price", protect, adminOnly, async (req, res) => {
  try {
    const { category, percentChange } = req.body;
    const pct = Number(percentChange);
    if (!category || Number.isNaN(pct) || pct === 0 || pct <= -100) {
      return res.status(400).json({ message: "Provide a valid category and non-zero percentage change." });
    }

    const filter = category === "All" ? {} : { category };
    const products = await Product.find(filter);
    const clientUrl = (process.env.CLIENT_URL || "https://shopsphere-seven-delta.vercel.app").replace(/\/$/, "");
    let updatedCount = 0;

    for (const product of products) {
      const oldPrice = product.price;
      const newPrice = Math.max(99, Math.round(oldPrice * (1 + pct / 100)));
      if (newPrice === oldPrice) continue;

      product.price = newPrice;

      if (newPrice < oldPrice && product.priceAlerts?.length > 0) {
        const subscribers = [...product.priceAlerts];
        product.priceAlerts = [];
        const productLink = `${clientUrl}/product/${product._id}`;

        for (const subEmail of subscribers) {
          sendEmail({
            toEmail: subEmail,
            subject: `Price Drop Alert: ${product.name} is now ₹${newPrice.toLocaleString("en-IN")}!`,
            htmlContent: `
              <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
                <h2 style="color: #111827;">Price Drop on Your Watched Item!</h2>
                <p><strong>${product.name}</strong> dropped from <del>₹${oldPrice.toLocaleString("en-IN")}</del> to <strong>₹${newPrice.toLocaleString("en-IN")}</strong>.</p>
                <a href="${productLink}" style="display: inline-block; padding: 12px 24px; margin: 16px 0; background-color: #111827; color: #facc15; text-decoration: none; font-weight: bold; border-radius: 8px;">
                  Grab This Deal
                </a>
              </div>
            `,
          }).catch((err) => console.error("Bulk price-drop email error:", err.message));
        }
      }

      await product.save();
      updatedCount++;
    }

    res.json({ message: `Updated prices for ${updatedCount} products.`, updatedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const { name, description, price, category, stock, imageUrl } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const previousStock = product.stock;
    const previousPrice = product.price;
    const nextStock = stock !== undefined ? Number(stock) : product.stock;
    const nextPrice = price !== undefined ? Number(price) : product.price;

    product.name = name ?? product.name;
    product.description = description ?? product.description;
    product.price = nextPrice;
    product.category = category ?? product.category;
    product.stock = nextStock;
    product.imageUrl = imageUrl ?? product.imageUrl;

    const clientUrl = (process.env.CLIENT_URL || "https://shopsphere-seven-delta.vercel.app").replace(/\/$/, "");
    const productLink = `${clientUrl}/product/${product._id}`;

    // Trigger price-drop emails if price decreased
    const priceSubscribers = [...(product.priceAlerts || [])];
    if (nextPrice < previousPrice && priceSubscribers.length > 0) {
      product.priceAlerts = [];
      for (const subscriberEmail of priceSubscribers) {
        sendEmail({
          toEmail: subscriberEmail,
          subject: `Price Drop Alert: ${product.name} is now ₹${nextPrice.toLocaleString("en-IN")}!`,
          htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
              <h2 style="color: #111827;">Price Drop on Your Watched Item!</h2>
              <p><strong>${product.name}</strong> dropped from <del>₹${previousPrice.toLocaleString("en-IN")}</del> to <strong>₹${nextPrice.toLocaleString("en-IN")}</strong>.</p>
              <a href="${productLink}" style="display: inline-block; padding: 12px 24px; margin: 16px 0; background-color: #111827; color: #facc15; text-decoration: none; font-weight: bold; border-radius: 8px;">
                Grab This Deal
              </a>
            </div>
          `,
        }).catch((err) => console.error("Price drop email error:", err.message));
      }
    }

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

// POST /api/products/:id/price-alert (Subscribe for price-drop notification)
router.post("/:id/price-alert", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) return res.status(400).json({ message: "Valid email is required" });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    if (!product.priceAlerts) product.priceAlerts = [];
    if (!product.priceAlerts.includes(email)) {
      product.priceAlerts.push(email);
      await product.save();
    }

    res.json({ message: "Price alert set! We'll email you immediately if the price drops." });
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