import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDatabase } from "./db/connect.js";
import { port } from "./config/env.js";
import { expireStalePaymentOrders } from "./services/paymentService.js";

export async function start() {
  if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET)
    throw new Error(
      "Set JWT_SECRET in server/.env before starting production mode.",
    );
  if (process.env.NODE_ENV === "production" && !process.env.MONGODB_URI)
    throw new Error(
      "Set MONGODB_URI in server/.env before starting production mode.",
    );
  if (process.env.MONGODB_URI) {
    try {
      await connectDatabase();
      console.log("MongoDB connected");
    } catch (error) {
      console.error(`MongoDB connection failed: ${error.message}`);
      if (process.env.NODE_ENV === "production") throw error;
    }
  } else {
    console.warn(
      "MONGODB_URI is not set. Configure server/.env to enable persistent storage.",
    );
  }
  if (mongoose.connection.readyState === 1) {
    const cleanupTimer = setInterval(
      () =>
        expireStalePaymentOrders().catch((error) =>
          console.error(`Payment cleanup failed: ${error.message}`),
        ),
      5 * 60 * 1000,
    );
    cleanupTimer.unref();
    expireStalePaymentOrders().catch((error) =>
      console.error(`Payment cleanup failed: ${error.message}`),
    );
  }
  return app.listen(port, () =>
    console.log(`Morrow API listening on http://localhost:${port}`),
  );
}

const runningDirectly =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (runningDirectly) await start();

export { app, mongoose };
