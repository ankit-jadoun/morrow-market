import { API_BASE, apiRequest } from "./api.js";

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export async function uploadProductImages(files, token, onProgress = () => {}) {
  const list = [...files];
  if (list.length > 4)
    throw new Error("You can upload up to 4 photos at a time.");
  const urls = [];
  for (const [index, file] of list.entries()) {
    if (!ALLOWED_TYPES.has(file.type))
      throw new Error(
        `${file.name}: Upload a JPG, PNG, WEBP, or AVIF image.`,
      );
    if (file.size > MAX_IMAGE_BYTES)
      throw new Error(`${file.name}: The image must be smaller than 6 MB.`);
    const signature = await apiRequest(
      "/uploads/signature",
      { method: "POST" },
      token,
    );
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", signature.apiKey);
    form.append("timestamp", signature.timestamp);
    form.append("folder", signature.folder);
    form.append("allowed_formats", signature.allowedFormats);
    form.append("signature", signature.signature);
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`,
      { method: "POST", body: form },
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.secure_url)
      throw new Error(
        result.error?.message || "The image could not be uploaded.",
      );
    urls.push(result.secure_url);
    onProgress(Math.round(((index + 1) / list.length) * 100));
  }
  return urls;
}
