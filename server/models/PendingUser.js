import mongoose from "mongoose";

const pendingUserSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  otpHash: { type: String, required: true },
  otpExpire: { type: Date, required: true, expires: 0 },
});

export default mongoose.model("PendingUser", pendingUserSchema);