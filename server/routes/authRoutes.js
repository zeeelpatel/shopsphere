import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "../models/User.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

router.post("/register", async (req, res) => {
  try {
    const fullName = req.body.fullName?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "This email is already registered. Please log in instead." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      fullName,
      email,
      password: hashedPassword,
    });

    res.status(201).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      wishlist: [],
      savedAddresses: [],
      token: generateToken(user._id),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "This email is already registered. Please log in instead." });
    }
    res.status(500).json({ message: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      wishlist: user.wishlist || [],
      savedAddresses: user.savedAddresses || [],
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "No account found with that email address." });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save();

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
    const resetUrl = `${clientUrl}/reset-password/${rawToken}`;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #111827;">Reset Your ShopSphere Password</h2>
        <p>Hi <strong>${user.fullName}</strong>,</p>
        <p>Click the button below to choose a new password (valid for 15 minutes):</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; margin: 16px 0; background-color: #111827; color: #facc15; text-decoration: none; font-weight: bold; border-radius: 8px;">
          Reset Password
        </a>
      </div>
    `;

    if (process.env.BREVO_API_KEY) {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": process.env.BREVO_API_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          sender: {
            name: "ShopSphere Support",
            email: process.env.EMAIL_USER || "shopspheree.care@gmail.com",
          },
          to: [{ email: user.email, name: user.fullName }],
          subject: "ShopSphere - Reset Your Password",
          htmlContent: emailHtml,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `Brevo API error (${response.status})`);
      }

      return res.json({ message: "Password reset link sent to your email inbox!" });
    } else if (
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS &&
      process.env.EMAIL_PASS !== "your_16_char_app_password"
    ) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      await transporter.sendMail({
        from: `"ShopSphere Support" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: "ShopSphere - Reset Your Password",
        html: emailHtml,
      });

      return res.json({ message: "Password reset link sent to your email inbox!" });
    } else {
      console.log("=== PASSWORD RESET LINK ===");
      console.log(resetUrl);
      return res.json({
        message: "Reset link generated! Check your server console.",
      });
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to send reset email: " + error.message });
  }
});

router.post("/reset-password/:token", async (req, res) => {
  try {
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Reset link is invalid or has expired." });
    }

    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({
      message: "Password updated successfully! You are now signed in.",
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        wishlist: user.wishlist || [],
        savedAddresses: user.savedAddresses || [],
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const normalizedEmail = req.body.email?.trim().toLowerCase();

    if (normalizedEmail && normalizedEmail !== user.email) {
      const emailTaken = await User.findOne({ email: normalizedEmail });
      if (emailTaken) {
        return res.status(400).json({ message: "This email is already registered to another account." });
      }
      user.email = normalizedEmail;
    }

    if (req.body.fullName) user.fullName = req.body.fullName.trim();
    if (req.body.password) user.password = await bcrypt.hash(req.body.password, 10);

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      role: updatedUser.role,
      wishlist: updatedUser.wishlist || [],
      savedAddresses: updatedUser.savedAddresses || [],
      token: generateToken(updatedUser._id),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "This email is already registered to another account." });
    }
    res.status(500).json({ message: error.message });
  }
});

// POST /api/auth/addresses (Add a saved address)
router.post("/addresses", protect, async (req, res) => {
  try {
    const { label, phone, address } = req.body;
    const user = await User.findById(req.user._id);
    user.savedAddresses.push({ label: label || "Home", phone, address });
    await user.save();
    res.status(201).json({ savedAddresses: user.savedAddresses });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/auth/addresses/:addrId (Remove a saved address)
router.delete("/addresses/:addrId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.savedAddresses = user.savedAddresses.filter(
      (a) => a._id.toString() !== req.params.addrId
    );
    await user.save();
    res.json({ savedAddresses: user.savedAddresses });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/wishlist", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("wishlist");
    res.json(user.wishlist || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/wishlist/:productId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const productId = req.params.productId;
    const exists = user.wishlist.some((id) => id.toString() === productId);

    if (exists) {
      user.wishlist = user.wishlist.filter((id) => id.toString() !== productId);
    } else {
      user.wishlist.push(productId);
    }

    await user.save();
    res.json({ wishlist: user.wishlist });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/users", protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/users/:id/role", protect, adminOnly, async (req, res) => {
  try {
    const { role } = req.body;
    if (!["customer", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select("-password");
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;