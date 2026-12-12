import express from "express";
import SupportTicket from "../models/SupportTicket.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { sendEmail } from "../utils/sendEmail.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { name, email, orderNumber, subject, message, userId } = req.body;
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return res.status(400).json({ message: "Name, email, subject, and message are required." });
    }

    const ticketNumber = "TKT-" + Date.now().toString().slice(-6);
    const ticket = await SupportTicket.create({
      ticketNumber,
      user: userId || undefined,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      orderNumber: orderNumber?.trim() || "",
      subject: subject.trim(),
      message: message.trim(),
    });

    res.status(201).json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/my", protect, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({
      $or: [{ user: req.user._id }, { email: req.user.email }],
    }).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const tickets = await SupportTicket.find().sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/:id/reply", protect, adminOnly, async (req, res) => {
  try {
    const reply = req.body.adminReply?.trim();
    if (!reply) return res.status(400).json({ message: "Reply message cannot be empty." });

    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      { adminReply: reply, status: "Resolved" },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    sendEmail({
      toEmail: ticket.email,
      toName: ticket.name,
      subject: `Re: ${ticket.subject} [${ticket.ticketNumber}] — ShopSphere Support`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 540px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #111827;">ShopSphere Support Reply</h2>
          <p>Hi <strong>${ticket.name}</strong>,</p>
          <p>Our team has responded to your support ticket <strong>${ticket.ticketNumber}</strong>:</p>
          <div style="background: #f9fafb; padding: 14px; border-radius: 8px; margin: 14px 0;">
            <div style="font-size: 13px; color: #6b7280; margin-bottom: 6px;">Your Inquiry: "${ticket.message}"</div>
            <div style="color: #111827;"><strong>Response:</strong> ${reply}</div>
          </div>
        </div>
      `,
    }).catch((err) => console.error("Support reply email failed:", err.message));

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;