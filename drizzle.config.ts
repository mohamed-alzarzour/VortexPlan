import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "drizzle-kit";

// Load .env.local automatically when running `npm run db:push` locally
if (!process.env.DATABASE_URL) {
  const envPath = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    const match = content.match(/^\s*DATABASE_URL\s*=\s*"?([^"\r\n#]+)"?/m);
    if (match?.[1]) {
      process.env.DATABASE_URL = match[1].trim();
    }
  }
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL || "",
  },
});
