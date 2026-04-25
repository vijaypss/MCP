import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";
import { getWeatherByCity } from "./weather.js";
import { localWeatherSummary } from "./summary.js";
import { summarizeWithClaude } from "./claude.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
app.use(express.json());
const publicDir = path.join(__dirname, "..", "public");
app.use(express.static(publicDir));
app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
});
app.get("/api/weather", async (req, res) => {
    try {
        const city = z.string().parse(req.query.city);
        const result = await getWeatherByCity(city);
        res.json({ ok: true, result });
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        res.status(400).json({ ok: false, error: message });
    }
});
app.get("/api/summary", async (req, res) => {
    try {
        const city = z.string().parse(req.query.city);
        const weather = await getWeatherByCity(city);
        const mode = z
            .enum(["local", "claude"])
            .optional()
            .parse(typeof req.query.mode === "string" ? req.query.mode : undefined);
        if (mode === "local") {
            res.json({ ok: true, provider: "local", summary: localWeatherSummary(weather) });
            return;
        }
        try {
            const { provider, text } = await summarizeWithClaude(weather);
            res.json({ ok: true, provider, summary: text, weather });
        }
        catch (e) {
            // Graceful fallback if Claude isn't configured
            res.json({
                ok: true,
                provider: "local",
                summary: localWeatherSummary(weather),
                note: e instanceof Error
                    ? `Claude unavailable: ${e.message}`
                    : "Claude unavailable; falling back to local summary."
            });
        }
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        res.status(400).json({ ok: false, error: message });
    }
});
const port = Number(process.env.PORT ?? 5175);
app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`UI: http://localhost:${port}`);
    // eslint-disable-next-line no-console
    console.log(`API: http://localhost:${port}/api/weather?city=Pune`);
    // eslint-disable-next-line no-console
    console.log(`Summary: http://localhost:${port}/api/summary?city=Pune`);
});
