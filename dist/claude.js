function getClaudeConfig() {
    const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
    if (anthropicKey)
        return { provider: "anthropic", apiKey: anthropicKey };
    const openrouterKey = process.env.OPENROUTER_API_KEY?.trim();
    if (openrouterKey) {
        return {
            provider: "openrouter",
            apiKey: openrouterKey,
            model: process.env.OPENROUTER_MODEL?.trim() || "anthropic/claude-3.5-haiku"
        };
    }
    return null;
}
export async function summarizeWithClaude(weather) {
    const cfg = getClaudeConfig();
    if (!cfg) {
        throw new Error("No Claude key configured. Set ANTHROPIC_API_KEY or OPENROUTER_API_KEY to enable Claude summaries.");
    }
    const prompt = `You are a concise weather assistant. Summarize the weather for a human in 2-4 bullet points.

City: ${weather.resolvedLocation.name}
Region/Country: ${[weather.resolvedLocation.admin1, weather.resolvedLocation.country].filter(Boolean).join(", ")}
Temperature (C): ${weather.current.temperatureC}
Wind (km/h): ${weather.current.windSpeedKph}
Wind direction (deg): ${weather.current.windDirectionDeg}
Weather code: ${weather.current.weatherCode}
Time: ${weather.current.time}
`;
    if (cfg.provider === "anthropic") {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "content-type": "application/json",
                "x-api-key": cfg.apiKey,
                "anthropic-version": "2023-06-01"
            },
            body: JSON.stringify({
                model: process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest",
                max_tokens: 200,
                messages: [{ role: "user", content: prompt }]
            })
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
            const msg = json?.error?.message || `Anthropic error (${res.status})`;
            throw new Error(msg);
        }
        const text = json?.content?.[0]?.text;
        if (typeof text !== "string")
            throw new Error("Unexpected Anthropic response.");
        return { provider: "anthropic", text };
    }
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            authorization: `Bearer ${cfg.apiKey}`
        },
        body: JSON.stringify({
            model: cfg.model,
            messages: [{ role: "user", content: prompt }],
            max_tokens: 200
        })
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
        const msg = json?.error?.message || `OpenRouter error (${res.status})`;
        throw new Error(msg);
    }
    const text = json?.choices?.[0]?.message?.content;
    if (typeof text !== "string")
        throw new Error("Unexpected OpenRouter response.");
    return { provider: "openrouter", text };
}
