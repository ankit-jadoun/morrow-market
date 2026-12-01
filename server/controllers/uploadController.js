import { createCloudinaryUploadSignature } from "../services/uploadService.js";

export function signProductUpload(_req, res) {
  try {
    return res.json(createCloudinaryUploadSignature());
  } catch (error) {
    return res.status(503).json({ message: error.message });
  }
}
