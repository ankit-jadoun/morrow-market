import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./config/env.js";
import User from "./models/User.js";

export async function seedAdmin({ email, password, name } = {}) {
  const adminEmail =
    email?.trim().toLowerCase() ||
    process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
    "admin@morrow.store";
  const adminPassword =
    password || process.env.ADMIN_PASSWORD || "Morrow-Admin!2026";
  const adminName = name || process.env.ADMIN_NAME || "Store Admin";
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  return User.findOneAndUpdate(
    { email: adminEmail },
    {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "admin",
      shopName: "",
      sellerStatus: "none",
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

const runningDirectly =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (runningDirectly) {
  if (!process.env.MONGODB_URI)
    throw new Error("Set MONGODB_URI in server/.env first.");
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD)
  )
    throw new Error(
      "Set a private ADMIN_EMAIL and ADMIN_PASSWORD before production admin seeding.",
    );
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const admin = await seedAdmin();
    console.log(`Admin account ready: ${admin.email}`);
  } finally {
    await mongoose.disconnect();
  }
}
