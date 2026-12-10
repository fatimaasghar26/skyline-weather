// Skyline — Weather Dashboard (vanilla JS, WeatherAPI.com via /api/weather proxy)

const CONFIG = {
  BASE_URL: "/api/weather",
  FORECAST_DAYS: 5,
  RECENT_KEY: "skyline_recent_searches",
  UNIT_KEY: "skyline_unit",
  THEME_KEY: "skyline_theme",
};

// DOM refs

const els = {
  form: document.getElementById("searchForm"),
  input: document.getElementById("cityInput"),
  recentRow: document.getElementById("recentRow"),
  loading: document.getElementById("loadingState"),
  error: document.getElementById("errorState"),
  errorMessage: document.getElementById("errorMessage"),
  empty: document.getElementById("emptyState"),
  card: document.getElementById("currentCard"),
  cityName: document.getElementById("cityName"),
  countryName: document.getElementById("countryName"),
  dateTime: document.getElementById("dateTime"),
  weatherIcon: document.getElementById("weatherIcon"),
  conditionText: document.getElementById("conditionText"),
  tempValue: document.getElementById("tempValue"),
  feelsLike: document.getElementById("feelsLike"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  sunrise: document.getElementById("sunrise"),
  sunset: document.getElementById("sunset"),
  uvIndex: document.getElementById("uvIndex"),
  airQuality: document.getElementById("airQuality"),
  forecastSection: document.getElementById("forecastSection"),
  forecastRow: document.getElementById("forecastRow"),
  unitToggle: document.getElementById("unitToggle"),
  themeToggle: document.getElementById("themeToggle"),
  geoBtn: document.getElementById("geoBtn"),
  arcBody: document.getElementById("arcBody"),
  arcPath: document.getElementById("arcPath"),
};

// State

let state = {
  unit: localStorage.getItem(CONFIG.UNIT_KEY) || "c", // "c" | "f"
  lastData: null,
};

// Init

function init() {
  applyTheme(localStorage.getItem(CONFIG.THEME_KEY) || "light");
  els.unitToggle.textContent = state.unit === "c" ? "°C" : "°F";
  renderRecentChips();

  els.form.addEventListener("submit", onSearchSubmit);
  els.unitToggle.addEventListener("click", onToggleUnit);
  els.themeToggle.addEventListener("click", onToggleTheme);
  els.geoBtn.addEventListener("click", onUseLocation);

  const recents = getRecentSearches();
  if (recents.length > 0) {
    fetchWeather(recents[0]);
  }
}

// Event handlers

function onSearchSubmit(e) {
  e.preventDefault();
  const city = els.input.value.trim();
  if (!city) return;
  fetchWeather(city);
  els.input.value = "";
}

function onToggleUnit() {
  state.unit = state.unit === "c" ? "f" : "c";
  localStorage.setItem(CONFIG.UNIT_KEY, state.unit);
  els.unitToggle.textContent = state.unit === "c" ? "°C" : "°F";
  if (state.lastData) renderWeather(state.lastData);
}

function onToggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(current === "light" ? "dark" : "light");
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  els.themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem(CONFIG.THEME_KEY, theme);
}

function onUseLocation() {
  if (!navigator.geolocation) {
    showError("Geolocation isn't supported by this browser.");
    return;
  }
  showLoading();
  navigator.geolocation.getCurrentPosition(
    (pos) => fetchWeather(`${pos.coords.latitude},${pos.coords.longitude}`),
    () => showError("Couldn't access your location. Search a city instead.")
  );
}

// API

async function fetchWeather(query) {
  showLoading();

  const url = `${CONFIG.BASE_URL}?q=${encodeURIComponent(query)}&days=${CONFIG.FORECAST_DAYS}`;

  try {
    const response = await fetch(url);
    const data = await response.json().catch(() => {
      throw new Error("Weather service is unavailable. Try again later.");
    });

    if (!response.ok) {
      const message = data?.error?.message || "Something went wrong fetching weather data.";
      throw new Error(message);
    }

    state.lastData = data;
    renderWeather(data);
    saveRecentSearch(data.location.name);
    renderRecentChips();
  } catch (err) {
    showError(
      err.message?.toLowerCase().includes("no matching")
        ? `Couldn't find "${query}". Check the spelling and try again.`
        : err.message || "Network error — check your connection and try again."
    );
  }
}

// Rendering

// WeatherAPI sends "YYYY-MM-DD H:MM" before 10 am; Date needs a two-digit hour.
function toIsoLocal(localtime) {
  const [date, time] = localtime.split(" ");
  return `${date}T${time.padStart(5, "0")}`;
}

function renderWeather(data) {
  const { location, current, forecast } = data;

  els.cityName.textContent = location.name;
  els.countryName.textContent = location.country;
  els.dateTime.textContent = formatDateTime(location.localtime);

  els.weatherIcon.src = `https:${current.condition.icon}`;
  els.weatherIcon.alt = current.condition.text;
  els.conditionText.textContent = current.condition.text;

  const temp = state.unit === "c" ? current.temp_c : current.temp_f;
  const feels = state.unit === "c" ? current.feelslike_c : current.feelslike_f;
  els.tempValue.textContent = Math.round(temp);
  els.feelsLike.textContent = `Feels like ${Math.round(feels)}°`;

  els.humidity.textContent = `${current.humidity}%`;
  const windSpeed = state.unit === "c" ? `${Math.round(current.wind_kph)} km/h` : `${Math.round(current.wind_mph)} mph`;
  els.wind.textContent = windSpeed;
  els.uvIndex.textContent = current.uv;
  els.airQuality.textContent = airQualityLabel(current.air_quality?.["us-epa-index"]);

  const today = forecast?.forecastday?.[0];
  if (today) {
    els.sunrise.textContent = today.astro.sunrise;
    els.sunset.textContent = today.astro.sunset;
    updateHorizon(today.astro, location.localtime);
  }

  applyConditionTheme(current.condition.code, current.is_day);
  renderForecast(forecast?.forecastday || []);

  els.card.hidden = false;
  els.forecastSection.hidden = false;
  els.empty.hidden = true;
  els.error.hidden = true;
  els.loading.hidden = true;
}

function renderForecast(days) {
  els.forecastRow.innerHTML = "";
  // The free plan can return fewer days than requested.
  document.querySelector("#forecastSection .section-title").textContent =
    days.length === 1 ? "Today" : `Next ${days.length} days`;
  days.forEach((d) => {
    const max = state.unit === "c" ? d.day.maxtemp_c : d.day.maxtemp_f;
    const min = state.unit === "c" ? d.day.mintemp_c : d.day.mintemp_f;
    const dayName = new Date(d.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });

    const card = document.createElement("div");
    card.className = "forecast-day";
    card.innerHTML = `
      <p class="fd-name">${dayName}</p>
      <img src="https:${d.day.condition.icon}" alt="${d.day.condition.text}" width="40" height="40" />
      <p class="fd-temps">${Math.round(max)}° <span>${Math.round(min)}°</span></p>
    `;
    els.forecastRow.appendChild(card);
  });
}

function renderRecentChips() {
  const recents = getRecentSearches();
  els.recentRow.innerHTML = "";
  recents.forEach((city) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "recent-chip";
    chip.textContent = city;
    chip.addEventListener("click", () => fetchWeather(city));
    els.recentRow.appendChild(chip);
  });
}

// Condition → theme mapping

function applyConditionTheme(code, isDay) {
  let cond = "cloud";
  if (!isDay) {
    cond = "night";
  } else if ([1000].includes(code)) {
    cond = "sunny";
  } else if ([1003, 1006, 1009, 1030, 1135, 1147].includes(code)) {
    cond = "cloud";
  } else if ([1063, 1150, 1153, 1180, 1183, 1186, 1189, 1192, 1195, 1240, 1243, 1246].includes(code)) {
    cond = "rain";
  } else if ([1066, 1069, 1072, 1114, 1117, 1210, 1213, 1216, 1219, 1222, 1225, 1255, 1258].includes(code)) {
    cond = "snow";
  } else if ([1087, 1273, 1276, 1279, 1282].includes(code)) {
    cond = "storm";
  }
  document.documentElement.setAttribute("data-cond", cond);
}

// Positions a dot on the horizon arc based on progress from sunrise to sunset

function updateHorizon(astro, localtime) {
  const now = new Date(toIsoLocal(localtime));
  const today = localtime.split(" ")[0];

  const sunrise = parseAstroTime(today, astro.sunrise);
  const sunset = parseAstroTime(today, astro.sunset);

  let progress = (now - sunrise) / (sunset - sunrise);
  // Polar regions can report "No sunrise" / "No sunset".
  if (!Number.isFinite(progress)) progress = 0.5;
  progress = Math.max(0, Math.min(1, progress));

  const path = els.arcPath;
  const length = path.getTotalLength();
  const point = path.getPointAtLength(length * progress);

  els.arcBody.setAttribute("cx", point.x);
  els.arcBody.setAttribute("cy", point.y);
}

function parseAstroTime(dateStr, timeStr) {
  // timeStr like "05:42 AM"
  const [time, meridiem] = timeStr.split(" ");
  let [h, m] = time.split(":").map(Number);
  if (meridiem === "PM" && h !== 12) h += 12;
  if (meridiem === "AM" && h === 12) h = 0;
  const d = new Date(dateStr + "T00:00:00");
  d.setHours(h, m, 0, 0);
  return d;
}

// Helpers

function airQualityLabel(index) {
  const labels = ["—", "Good", "Moderate", "Unhealthy (sensitive)", "Unhealthy", "Very unhealthy", "Hazardous"];
  return labels[index] || "—";
}

function formatDateTime(localtime) {
  const d = new Date(toIsoLocal(localtime));
  return d.toLocaleString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function showLoading() {
  els.loading.hidden = false;
  els.error.hidden = true;
  els.empty.hidden = true;
}

function showError(message) {
  els.errorMessage.textContent = message;
  els.error.hidden = false;
  els.loading.hidden = true;
  els.empty.hidden = true;
  els.card.hidden = true;
  els.forecastSection.hidden = true;
}

// Recent searches (local storage)

function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.RECENT_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecentSearch(city) {
  let recents = getRecentSearches().filter((c) => c.toLowerCase() !== city.toLowerCase());
  recents.unshift(city);
  recents = recents.slice(0, 5);
  localStorage.setItem(CONFIG.RECENT_KEY, JSON.stringify(recents));
}

// Go

init();
