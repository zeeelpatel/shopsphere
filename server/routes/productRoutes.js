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

// Helper to decode basic HTML entities
const decodeHtml = (str = "") =>
  str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const extractAsin = (rawUrl = "") => {
  const match = rawUrl.match(/(?:\/dp\/|\/gp\/product\/|\/product\/|\/d\/)([A-Z0-9]{10})/i);
  return match ? match[1].toUpperCase() : "";
};

const humanizeSlug = (rawUrl = "") => {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const dpIndex = parts.findIndex((p) => p.toLowerCase() === "dp" || p.toLowerCase() === "gp");
    const slug = dpIndex > 0 ? parts[dpIndex - 1] : parts.find((p) => p.includes("-") && p.length > 8) || "";
    return slug
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();
  } catch {
    return "";
  }
};

// POST /api/products/import-amazon (Multi-layer Amazon URL importer with ASIN + multi-image gallery + slug fallback)
router.post("/import-amazon", protect, adminOnly, async (req, res) => {
  try {
    const { url, category = "Electronics", stock = 15, autoSave = true } = req.body;
    if (!url || !/^https?:\/\//i.test(url.trim())) {
      return res.status(400).json({ message: "Please provide a valid Amazon product URL (https://...)." });
    }

    const rawUrl = url.trim();
    let resolvedUrl = rawUrl;
    let asin = extractAsin(rawUrl);

    if (!asin || /amzn\.in|a\.co/i.test(rawUrl)) {
      try {
        const headRes = await fetch(rawUrl, {
          method: "GET",
          redirect: "follow",
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          },
        });
        if (headRes.url) {
          resolvedUrl = headRes.url;
          asin = extractAsin(resolvedUrl) || asin;
        }
      } catch {}
    }

    const domain = resolvedUrl.includes("amazon.com") ? "www.amazon.com" : "www.amazon.in";
    const canonicalUrl = asin ? `https://${domain}/dp/${asin}` : resolvedUrl;

    let html = "";
    try {
      const response = await fetch(canonicalUrl, {
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
          "Accept-Language": "en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Cache-Control": "no-cache",
        },
      });
      html = await response.text();
    } catch {
      html = "";
    }

    const isBlocked =
      !html ||
      html.includes("Enter the characters you see below") ||
      html.includes("api-services-support@amazon.com");

    let name = "";
    let price = 0;
    let galleryImages = [];
    let description = "";

    if (!isBlocked) {
      const titleSpan =
        html.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/i) ||
        html.match(/id="title"[^>]*>([\s\S]*?)<\/span>/i);
      const ogTitle = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i);
      const htmlTitle = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

      if (titleSpan?.[1]) name = decodeHtml(titleSpan[1].replace(/<[^>]+>/g, ""));
      else if (ogTitle?.[1]) name = decodeHtml(ogTitle[1]);
      else if (htmlTitle?.[1]) {
        name = decodeHtml(htmlTitle[1].replace(/^Amazon\.in\s*:\s*/i, "").replace(/\s*:\s*Amazon\..*$/i, ""));
      }

      const priceWhole = html.match(/class="a-price-whole"[^>]*>([\d,]+)/i);
      const jsonPrice = html.match(/"priceAmount"\s*:\s*([\d.]+)/i);
      const symbolPrice = html.match(/₹\s*([\d,]+(?:\.\d{1,2})?)/);

      if (priceWhole?.[1]) price = Math.round(Number(priceWhole[1].replace(/,/g, "")));
      else if (jsonPrice?.[1]) price = Math.round(Number(jsonPrice[1]));
      else if (symbolPrice?.[1]) price = Math.round(Number(symbolPrice[1].replace(/,/g, "")));

      const hiResMatches = [...html.matchAll(/data-old-hires="(https?:\/\/[^"]+)"/gi)].map((m) => decodeHtml(m[1]));
      const hiResJsonMatches = [...html.matchAll(/"hiRes"\s*:\s*"(https?:\/\/[^"]+)"/gi)].map((m) => decodeHtml(m[1]));
      const largeJsonMatches = [...html.matchAll(/"large"\s*:\s*"(https?:\/\/[^"]+)"/gi)].map((m) => decodeHtml(m[1]));
      const dynamicImg = html.match(/data-a-dynamic-image="(\{[^"]+\})"/i);
      const dynamicUrls = dynamicImg?.[1]
        ? [...decodeHtml(dynamicImg[1]).matchAll(/https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)/gi)].map((m) => m[0])
        : [];
      const ogImg = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);

      const combined = [
        ...hiResMatches,
        ...hiResJsonMatches,
        ...largeJsonMatches,
        ...dynamicUrls,
        ...(ogImg?.[1] ? [decodeHtml(ogImg[1])] : []),
      ].filter((u) => u && u.startsWith("http") && !u.includes("sprite") && !u.includes("icon"));

      galleryImages = [...new Set(combined)].slice(0, 8);

      const bulletsBlock = html.match(/id="feature-bullets"[\s\S]*?<ul[^>]*>([\s\S]*?)<\/ul>/i);
      if (bulletsBlock?.[1]) {
        const items = [...bulletsBlock[1].matchAll(/<span class="a-list-item"[^>]*>([\s\S]*?)<\/span>/gi)]
          .map((m) => decodeHtml(m[1].replace(/<[^>]+>/g, "")))
          .filter((t) => t.length > 10 && !/Make sure this fits/i.test(t))
          .slice(0, 3);
        if (items.length > 0) description = items.join(" • ");
      }
    }

    if (!name) {
      name = humanizeSlug(resolvedUrl) || humanizeSlug(rawUrl) || (asin ? `Amazon Featured Product (${asin})` : "");
    }
    if (!name) {
      return res.status(422).json({
        message: "Could not read product title from URL. Use the 1-Click Amazon Bookmarklet or paste details below.",
      });
    }

    if (!price || Number.isNaN(price)) price = 1999;

    const categoryFallbacks = {
      Electronics: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
      "Audio & Wearables": "https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=800&q=80",
      Workspace: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
      Lifestyle: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
      "Smart Home": "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80",
      "Gaming & Consoles": "https://images.unsplash.com/photo-1592840496694-26d035b52b48?auto=format&fit=crop&w=800&q=80",
      "Kitchen & Appliances": "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80",
      "Fitness & Outdoor": "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=800&q=80",
    };

    const imageUrl = galleryImages[0] || categoryFallbacks[category] || categoryFallbacks.Electronics;
    if (galleryImages.length === 0) galleryImages = [imageUrl];

    if (!description) {
      description = `${name} — Authentic ${category} item sourced from Amazon${asin ? ` (ASIN: ${asin})` : ""}.`;
    }

    const extracted = {
      name: name.slice(0, 140),
      description: description.slice(0, 450),
      price,
      category,
      stock: Number(stock) || 15,
      imageUrl,
      images: galleryImages,
    };

    if (autoSave) {
      const created = await Product.create(extracted);
      return res.status(201).json({
        message: isBlocked
          ? "Imported product title from Amazon link (Amazon hid price/photos from cloud IP — use the 1-Click Bookmarklet for full gallery photos)!"
          : `Product imported from Amazon with ${galleryImages.length} gallery image(s)!`,
        product: created,
        extracted,
      });
    }

    res.json({
      message: "Amazon product details loaded into the form below!",
      extracted,
    });
  } catch (error) {
    res.status(500).json({ message: "Amazon import failed: " + error.message });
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
    const { name, description, price, category, stock, imageUrl, images } = req.body;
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
    if (Array.isArray(images)) product.images = images;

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