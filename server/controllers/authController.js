import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { publicUser } from "../utils/publicUser.js";
import { signToken } from "../middleware/auth.js";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  role: z.enum(["buyer", "seller"]).optional().default("buyer"),
  shopName: z.string().trim().max(100).optional().default(""),
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function register(req, res) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({
          message:
            "Enter a name, valid email, password (8+ characters), and registration role.",
        });
    const { name, email, password, role, shopName } = parsed.data;
    if (role === "seller" && !shopName)
      return res
        .status(400)
        .json({ message: "Enter a shop name to register as a seller." });
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing)
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash: await bcrypt.hash(password, 12),
      role,
      shopName: role === "seller" ? shopName.trim() : "",
      sellerStatus: role === "seller" ? "pending" : "none",
    });
    return res
      .status(201)
      .json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000)
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    return res
      .status(500)
      .json({ message: error.message || "Could not create your account." });
  }
}

export async function login(req, res) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({ message: "Enter a valid email address and password." });
    const user = await User.findOne({
      email: parsed.data.email.toLowerCase().trim(),
    });
    if (
      !user ||
      !(await bcrypt.compare(parsed.data.password, user.passwordHash))
    )
      return res
        .status(401)
        .json({ message: "Email or password is incorrect." });
    return res.json({ token: signToken(user), user: publicUser(user) });
  } catch {
    return res
      .status(503)
      .json({ message: "Sign in is unavailable until MongoDB is connected." });
  }
}

export function currentUser(req, res) {
  return res.json({ user: publicUser(req.user) });
}
