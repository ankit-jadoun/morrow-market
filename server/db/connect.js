import mongoose from "mongoose";
import { ensureDemoCatalog } from "../services/catalogService.js";

export async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri) return false;
  await mongoose.connect(uri);
  await ensureDemoCatalog();
  return true;
}
