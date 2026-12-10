# Skyline — Weather Dashboard

A responsive weather dashboard built with vanilla HTML5, CSS3, and JavaScript (ES6+). Fetches live conditions and a 5-day forecast from [WeatherAPI.com](https://www.weatherapi.com/), with a signature horizon indicator that tracks the sun's position across the day based on real sunrise/sunset data.

## Features

- **Search by city** — press Enter or click Search
- **Current conditions** — city, country, temperature, feels-like, condition, icon, humidity, wind, sunrise/sunset, UV index, air quality
- **5-day forecast**
- **Recent searches** — last 5 cities saved to Local Storage, click to reload
- **Geolocation** — auto-detect current location
- **°C / °F toggle**
- **Light / dark mode**
- **Loading and error states** (invalid city, network failure)
- **Fully responsive** — mobile, tablet, desktop
- **Dynamic theming** — background and accent color shift with live weather conditions (sunny, rain, cloud, snow, storm, night)

## Setup

The API key is never exposed to the browser. A Vercel serverless function (`api/weather.js`) holds the key and proxies requests to WeatherAPI.com; the frontend just calls `/api/weather`.

1. Get a free API key at [weatherapi.com](https://www.weatherapi.com/signup.aspx) (no credit card required, 100K calls/month free).
2. Copy `.env.example` to `.env` and paste your key in:
   ```
   WEATHERAPI_KEY=your_actual_key
   ```
3. Run locally with the Vercel CLI (needed for the `/api` function to work):
   ```
   npm i -g vercel
   vercel dev
   ```
   Opening `index.html` directly in a browser will NOT work anymore — `/api/weather` only exists when served by Vercel (or `vercel dev` locally).

## Folder structure

```
Frontend-Week5/
│
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
├── images/
├── assets/
└── README.md
```

## Tech

- HTML5, CSS3 (custom properties, CSS Grid/Flexbox)
- JavaScript ES6+ (async/await, Fetch API, destructuring, template literals, modules-ready structure)
- Local Storage for recent search persistence
- WeatherAPI.com `forecast.json` endpoint (current + forecast + astronomy + air quality in one call)

## Deployment (Vercel + GitHub)

1. Push this repo to GitHub. `.env` is gitignored — the key never gets committed.
2. On [vercel.com](https://vercel.com), **New Project** → import the GitHub repo.
3. Before the first deploy, go to **Settings → Environment Variables** and add:
   - Key: `WEATHERAPI_KEY`
   - Value: your WeatherAPI key
   - Environment: Production, Preview, Development (all three)
4. Deploy. Vercel auto-detects `api/weather.js` as a serverless function — no extra config needed.
5. Any future `git push` to the connected branch auto-redeploys.

Note: GitHub Pages won't work anymore since this now needs a server-side function — it has to be Vercel (or a similar platform with serverless functions).

## Screenshots

_Add desktop and mobile screenshots here before submission._

## Known limitations

- Air quality data availability depends on WeatherAPI's coverage for the queried location.

**Live site:** https://skyline-weather-gray.vercel.app
