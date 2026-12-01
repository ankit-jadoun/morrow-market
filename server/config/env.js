import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const projectRoot = path.resolve(currentDir, "../../");
export const serverEnvPath = path.resolve(currentDir, "../.env");
dotenv.config({ path: serverEnvPath });

export const jwtSecret =
  process.env.JWT_SECRET || "local-development-secret-change-me";
export const port = Number(process.env.PORT || 5000);
export const clientDist = path.join(projectRoot, "client", "dist");
