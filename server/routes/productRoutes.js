import express from "express";
import Product from "../models/Product.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, sort } = req.query;
    const query = {};

    if (category && category !== "All") query.category = category;
    if (search) query.name = { $regex: search,$options: "i" };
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

    product.name = name ?? product.name;
    product.description = description ?? product.description;
    product.price = price !== undefined ? Number(price) : product.price;
    product.category = category ?? product.category;
    product.stock = stock !== undefined ? Number(stock) : product.stock;
    product.imageUrl = imageUrl ?? product.imageUrl;

    const updated = await product.save();
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST /api/products/:id/reviews
router.post("/:id/reviews", protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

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

// POST /api/products/:id/reviews/:reviewId/helpful (Toggle helpful vote)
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

// POST /api/products/:id/questions (Ask a product question)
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

// PUT /api/products/:id/questions/:qId/answer (Admin answers a question)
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

// POST /api/products/:id/stock-alert (Subscribe for back-in-stock notification)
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
