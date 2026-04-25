import { WeatherResult } from "./weather.js";

export function localWeatherSummary(w: WeatherResult): string {
  const locBits = [w.resolvedLocation.name, w.resolvedLocation.admin1, w.resolvedLocation.country].filter(
    Boolean
  );
  return [
    `Current weather for ${locBits.join(", ")}:`,
    `- Temperature: ${w.current.temperatureC}°C`,
    `- Wind: ${w.current.windSpeedKph} km/h (dir ${w.current.windDirectionDeg}°)`,
    `- Weather code: ${w.current.weatherCode}`,
    `- Time: ${w.current.time}`
  ].join("\n");
}

