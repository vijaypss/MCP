import { z } from "zod";

const GeocodeResponseSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        admin1: z.string().optional(),
        timezone: z.string().optional()
      })
    )
    .optional()
});

const ForecastResponseSchema = z.object({
  current_weather: z
    .object({
      temperature: z.number(),
      windspeed: z.number(),
      winddirection: z.number(),
      weathercode: z.number(),
      time: z.string()
    })
    .optional(),
  hourly: z
    .object({
      time: z.array(z.string()),
      relative_humidity_2m: z.array(z.number()).optional()
    })
    .optional()
});

export type WeatherResult = {
  city: string;
  resolvedLocation: {
    name: string;
    country?: string;
    admin1?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  };
  current: {
    temperatureC: number;
    windSpeedKph: number;
    windDirectionDeg: number;
    weatherCode: number;
    time: string;
  };
  note?: string;
};

export async function getWeatherByCity(city: string): Promise<WeatherResult> {
  const trimmed = city.trim();
  if (!trimmed) throw new Error("City is required.");

  const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
  geoUrl.searchParams.set("name", trimmed);
  geoUrl.searchParams.set("count", "1");
  geoUrl.searchParams.set("language", "en");
  geoUrl.searchParams.set("format", "json");

  const geoRes = await fetch(geoUrl);
  if (!geoRes.ok) {
    throw new Error(`Geocoding failed (${geoRes.status}).`);
  }
  const geoJson = GeocodeResponseSchema.parse(await geoRes.json());
  const place = geoJson.results?.[0];
  if (!place) throw new Error(`No results for "${trimmed}".`);

  const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
  forecastUrl.searchParams.set("latitude", String(place.latitude));
  forecastUrl.searchParams.set("longitude", String(place.longitude));
  forecastUrl.searchParams.set("current_weather", "true");
  forecastUrl.searchParams.set("hourly", "relative_humidity_2m");
  if (place.timezone) forecastUrl.searchParams.set("timezone", place.timezone);

  const forecastRes = await fetch(forecastUrl);
  if (!forecastRes.ok) {
    throw new Error(`Forecast failed (${forecastRes.status}).`);
  }
  const forecastJson = ForecastResponseSchema.parse(await forecastRes.json());
  const current = forecastJson.current_weather;
  if (!current) throw new Error("No current weather returned.");

  return {
    city: trimmed,
    resolvedLocation: {
      name: place.name,
      country: place.country,
      admin1: place.admin1,
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: place.timezone
    },
    current: {
      temperatureC: current.temperature,
      windSpeedKph: current.windspeed,
      windDirectionDeg: current.winddirection,
      weatherCode: current.weathercode,
      time: current.time
    },
    note:
      "Weather data from Open-Meteo (free, no API key). Weather codes follow Open-Meteo WMO mapping."
  };
}

