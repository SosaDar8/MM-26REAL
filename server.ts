import express from "express";
import http from "http";
import path from "path";
import admin from "firebase-admin";
import { GoogleGenAI } from "@google/genai";
import { setupMassBandServer } from "./server/massBandServer";

// Initialize Firebase Admin
let isFirebaseInitialized = false;
try {
  const serviceAccountStr = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountStr) {
    const serviceAccount = JSON.parse(serviceAccountStr);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    isFirebaseInitialized = true;
    console.log("Firebase Admin initialized successfully.");
  } else {
    console.warn("FIREBASE_SERVICE_ACCOUNT environment variable is not set. Firebase Admin is not initialized.");
  }
} catch (error) {
  console.error("Error parsing FIREBASE_SERVICE_ACCOUNT. It looks like you might have entered your email or an invalid string instead of the actual JSON service account key.");
  console.error("Please ensure FIREBASE_SERVICE_ACCOUNT contains the full JSON string from your Firebase service account key file.");
  console.error("Firebase Admin will not be initialized.");
}

// Server-side Gemini client (shared across requests)
let geminiClient: GoogleGenAI | null = null;
let cachedGeminiKey = "";

const getGeminiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  if (!apiKey || apiKey.includes("dummy")) {
    return null;
  }
  if (!geminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiKey = apiKey;
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return geminiClient;
};

const GEMINI_TEXT_MODEL = "gemini-helium";
const ALLOWED_RATINGS = new Set(["S", "A", "B", "C", "D"]);

const sanitizeText = (value: unknown, maxLength: number, fallback: string): string => {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLength);
  return cleaned || fallback;
};

const sanitizeNumber = (value: unknown, fallback: number, min: number, max: number): number => {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
};

const isRateLimitError = (err: unknown): boolean => {
  const anyErr = err as { status?: number | string; statusCode?: number; message?: string } | null;
  if (!anyErr) return false;
  const status = anyErr.status ?? anyErr.statusCode ?? 0;
  const msg = String(anyErr.message ?? anyErr).toLowerCase();
  return (
    status === 429 ||
    status === "RESOURCE_EXHAUSTED" ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("rate limit")
  );
};

const isAuthError = (err: unknown): boolean => {
  const anyErr = err as { status?: number | string; statusCode?: number; message?: string } | null;
  if (!anyErr) return false;
  const status = anyErr.status ?? anyErr.statusCode ?? 0;
  const msg = String(anyErr.message ?? anyErr).toLowerCase();
  return (
    status === 403 ||
    status === "PERMISSION_DENIED" ||
    msg.includes("api_key_invalid") ||
    msg.includes("permission_denied") ||
    msg.includes("invalid api key")
  );
};

const runGeminiText = async (
  res: express.Response,
  input: string,
  systemInstruction: string
): Promise<void> => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: "Gemini API key is not configured on the server." });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_TEXT_MODEL,
      input,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: "No response text returned from Gemini API." });
      return;
    }
    res.json({ text });
  } catch (err) {
    if (isRateLimitError(err)) {
      res.status(429).json({ error: "Gemini API rate limit reached. Please try again shortly." });
      return;
    }
    if (isAuthError(err)) {
      res.status(502).json({ error: "Gemini API rejected the configured server key. Please check Settings > Secrets." });
      return;
    }
    console.error("Gemini API error:", err);
    res.status(502).json({ error: "Unable to reach Gemini API right now." });
  }
};

const app = express();
app.use(express.json({ limit: "64kb" }));

app.post("/api/gemini/announcer-commentary", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const context = sanitizeText(body.context, 200, "Stand battle");
  const score = sanitizeNumber(body.score, 0, 0, 10_000_000);
  const crowdEnergy = sanitizeNumber(body.crowdEnergy, 50, 0, 100);
  const rating = typeof body.rating === "string" && ALLOWED_RATINGS.has(body.rating) ? body.rating : undefined;

  let prompt = `Context: ${context}. Score: ${score}. Crowd Energy: ${crowdEnergy}.`;
  if (rating) {
    if (rating === "S" || rating === "A") {
      prompt += " The band is playing perfectly! Generate a HYPED commentary line about how amazing they sound.";
    } else if (rating === "C" || rating === "D") {
      prompt += " The band is struggling. Generate a critical or concerned commentary line about the sloppy performance.";
    } else {
      prompt += " The band is okay. Generate a neutral but energetic sports commentary line.";
    }
  } else {
    prompt += " Generate one short, hyped, all-caps sports commentary line (max 5 words).";
  }

  await runGeminiText(
    res,
    prompt,
    "You are a lively stadium announcer for a marching band battle. Reply with only one short commentary line (max 8 words) and no quotation marks."
  );
});

app.post("/api/gemini/band-name", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const style = sanitizeText(body.style, 80, "Show-Style");
  await runGeminiText(
    res,
    `Generate one cool marching band name for a ${style} band.`,
    "Reply with only one marching band name (max 3 words), with no quotation marks or extra commentary."
  );
});

const httpServer = http.createServer(app);
setupMassBandServer(httpServer, app);

// Vite middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: "spa",
    });
    app.use((req, res, next) => {
      if (req.url?.startsWith("/node_modules/.vite/deps/")) {
        const origSetHeader = res.setHeader.bind(res);
        res.setHeader = ((name: string, value: number | string | readonly string[]) => {
          if (name.toLowerCase() === "cache-control") {
            return origSetHeader(name, "no-cache");
          }
          return origSetHeader(name, value);
        }) as typeof res.setHeader;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(3000, "0.0.0.0", () => {
    console.log("Server running on http://localhost:3000");
  });
}

startServer();
