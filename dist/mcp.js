import "dotenv/config";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { getWeatherByCity } from "./weather.js";
const server = new Server({ name: "weather-mcp", version: "0.1.0" }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "get_weather",
                description: "Get current weather for a city (free, no API key). Returns temperature (C), wind, time, and location resolution details.",
                inputSchema: {
                    type: "object",
                    properties: {
                        city: { type: "string", description: "City name, e.g. 'Mumbai' or 'San Francisco'." }
                    },
                    required: ["city"]
                }
            }
        ]
    };
});
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name !== "get_weather") {
        return {
            content: [{ type: "text", text: `Unknown tool: ${request.params.name}` }],
            isError: true
        };
    }
    try {
        const args = z.object({ city: z.string() }).parse(request.params.arguments ?? {});
        const result = await getWeatherByCity(args.city);
        return {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
        };
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return {
            content: [{ type: "text", text: message }],
            isError: true
        };
    }
});
const transport = new StdioServerTransport();
await server.connect(transport);
