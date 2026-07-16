// Vercel serverless function - proxies WeatherAPI requests.
// The key lives here (server-side) and never reaches the browser.

export default async function handler(req, res) {
  const { q, days = 5 } = req.query;

  if (!q) {
    return res.status(400).json({ error: { message: "Missing city or coordinates." } });
  }

  const key = process.env.WEATHERAPI_KEY;
  if (!key) {
    return res.status(500).json({ error: { message: "Server is missing WEATHERAPI_KEY." } });
  }

  const url = `https://api.weatherapi.com/v1/forecast.json?key=${key}&q=${encodeURIComponent(q)}&days=${days}&aqi=yes&alerts=no`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch {
    res.status(500).json({ error: { message: "Failed to fetch weather data." } });
  }
}
