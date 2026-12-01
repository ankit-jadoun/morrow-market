import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { jwtSecret } from "../config/env.js";

export function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, jwtSecret, {
    expiresIn: "7d",
  });
}

export async function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token)
      return res.status(401).json({ message: "Please sign in to continue." });
    const payload = jwt.verify(token, jwtSecret);
    const user = await User.findById(payload.id);
    if (!user)
      return res
        .status(401)
        .json({ message: "Your session has expired. Please sign in again." });
    req.user = user;
    return next();
  } catch {
    return res
      .status(401)
      .json({ message: "Your session has expired. Please sign in again." });
  }
}

export function allow(...roles) {
  return (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res
          .status(403)
          .json({ message: "You do not have permission to do that." });
}
