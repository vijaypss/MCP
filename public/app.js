const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const out = document.getElementById("out");
const statusEl = document.getElementById("status");
const btn = document.getElementById("btn");
const sumBtn = document.getElementById("sumBtn");

function setStatus(text, kind = "info") {
  statusEl.textContent = text || "";
  statusEl.dataset.kind = kind;
}

function setOut(obj) {
  out.textContent = obj ? JSON.stringify(obj, null, 2) : "";
}

async function fetchWeather(city) {
  const url = new URL("/api/weather", window.location.origin);
  url.searchParams.set("city", city);
  const res = await fetch(url, { headers: { accept: "application/json" } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json.result;
}

async function fetchSummary(city) {
  const url = new URL("/api/summary", window.location.origin);
  url.searchParams.set("city", city);
  const res = await fetch(url, { headers: { accept: "application/json" } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const city = (cityInput.value || "").trim();
  if (!city) {
    setStatus("Please enter a city name.", "warn");
    setOut(null);
    return;
  }

  btn.disabled = true;
  setStatus("Loading…", "info");
  setOut(null);
  try {
    const result = await fetchWeather(city);
    setStatus("Done.", "ok");
    setOut(result);
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Unknown error", "error");
    setOut(null);
  } finally {
    btn.disabled = false;
  }
});

sumBtn.addEventListener("click", async () => {
  const city = (cityInput.value || "").trim();
  if (!city) {
    setStatus("Please enter a city name.", "warn");
    setOut(null);
    return;
  }

  sumBtn.disabled = true;
  setStatus("Summarizing…", "info");
  setOut(null);
  try {
    const json = await fetchSummary(city);
    const header = { provider: json.provider, note: json.note };
    setStatus(`Summary (${json.provider}).`, "ok");
    setOut({ ...header, summary: json.summary });
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Unknown error", "error");
    setOut(null);
  } finally {
    sumBtn.disabled = false;
  }
});

cityInput.value = "Pune";

