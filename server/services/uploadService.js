import { v2 as cloudinary } from "cloudinary";

export function createCloudinaryUploadSignature() {
  const {
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: apiSecret,
  } = process.env;
  if (!cloudName || !apiKey || !apiSecret)
    throw new Error(
      "Cloudinary uploads are not configured. Add its keys to server/.env.",
    );
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = process.env.CLOUDINARY_PRODUCT_FOLDER || "morrow/products";
  const allowedFormats = "jpg,jpeg,png,webp,avif";
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder, allowed_formats: allowedFormats },
    apiSecret,
  );
  return { cloudName, apiKey, timestamp, folder, allowedFormats, signature };
}
