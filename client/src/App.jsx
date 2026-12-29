import { useEffect, useRef, useState } from "react";
import WeatherMap from "./WeatherMap.jsx";
import { fetchWeatherByCity, fetchWeatherByCoords, suggestCities } from "./weatherApi.js";

export default function App() {
  const [city, setCity] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [weather, setWeather] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [unit, setUnit] = useState("C");
  const [showCompare, setShowCompare] = useState(false);
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");
  const [compareSelA, setCompareSelA] = useState(null);
  const [compareSelB, setCompareSelB] = useState(null);
  const [compareSugA, setCompareSugA] = useState([]);
  const [compareSugB, setCompareSugB] = useState([]);
  const [compareData, setCompareData] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [defaultNote, setDefaultNote] = useState(false);
  const skipSuggestRef = useRef(false);
  const manualSearchRef = useRef(false);

  // Load recent searches, favorites, and initial weather (Lucknow or current location)
  useEffect(() => {
    fetchHistory();
    fetchFavorites();
    initInitialWeather();
  }, []);

  async function initInitialWeather() {
    const loadDefaultLucknow = () => {
      if (manualSearchRef.current) return;
      setDefaultNote(true);
      loadCityWeather("Lucknow", { save: false, isAuto: true });
    };

    const requestLocation = (fallbackOnFail) => {
      if (!("geolocation" in navigator)) {
        if (fallbackOnFail) loadDefaultLucknow();
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (manualSearchRef.current) return;
          setDefaultNote(false);
          loadCoordsWeather(pos.coords.latitude, pos.coords.longitude, {
            save: false,
            isAuto: true,
          });
        },
        () => {
          if (fallbackOnFail) loadDefaultLucknow();
        },
        { timeout: 8000 }
      );
    };

    try {
      if (navigator.permissions?.query) {
        const perm = await navigator.permissions.query({ name: "geolocation" });
        if (perm.state === "granted") {
          requestLocation(true);
          return;
        }
        loadDefaultLucknow();
        if (perm.state === "prompt") {
          requestLocation(false);
        }
        return;
      }
    } catch {
      // Fallback if permissions API is unsupported
    }

    loadDefaultLucknow();
    requestLocation(false);
  }

  // Fetch city suggestions as the user types (debounced)
  useEffect(() => {
    if (skipSuggestRef.current) {
      skipSuggestRef.current = false;
      return;
    }

    const query = city.trim();
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await suggestCities(query);
        setSuggestions(data);
        setShowSuggestions(data.length > 0);
      } catch {
        setSuggestions([]);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [city]);

  async function fetchHistory() {
    try {
      const res = await fetch("/api/history");
      if (res.ok) setHistory(await res.json());
    } catch {
      // Ignore history fetch errors so main UI stays usable
    }
  }

  async function fetchFavorites() {
    try {
      const res = await fetch("/api/favorites");
      if (res.ok) setFavorites(await res.json());
    } catch {
      // Ignore favorite fetch errors
    }
  }

  async function saveSearchToBackend(data) {
    try {
      await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: data.city,
          state: data.state || "",
          country: data.country,
          lat: data.lat,
          lon: data.lon,
          temperature: data.temperature,
          condition: data.condition,
          emoji: data.emoji,
        }),
      });
      fetchHistory();
    } catch {
      // Weather still works if backend is asleep or down
    }
  }

  async function loadCityWeather(targetCity, { save = true, isAuto = false } = {}) {
    const query = targetCity.trim();
    if (!query) {
      setError("Please enter a city name.");
      return;
    }
    if (isAuto && manualSearchRef.current) return;

    if (!isAuto) {
      skipSuggestRef.current = true;
      setShowSuggestions(false);
      setSuggestions([]);
      setSelectedDay(null);
    }
    setLoading(true);
    setError("");

    try {
      const data = await fetchWeatherByCity(query);
      if (isAuto && manualSearchRef.current) return;

      setWeather(data);
      skipSuggestRef.current = true;
      setCity(data.city);
      if (save) saveSearchToBackend(data);
    } catch (err) {
      if (!isAuto || !manualSearchRef.current) {
        setError(err.message || "Unable to fetch weather.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadCoordsWeather(
    lat,
    lon,
    { save = true, isAuto = false, cityName = "My Location", countryName = "", stateName = "" } = {}
  ) {
    if (isAuto && manualSearchRef.current) return;
    setLoading(true);
    setError("");
    if (!isAuto) {
      skipSuggestRef.current = true;
      setShowSuggestions(false);
      setSuggestions([]);
      setSelectedDay(null);
    }

    try {
      const data = await fetchWeatherByCoords(lat, lon, cityName, countryName, stateName);
      if (isAuto && manualSearchRef.current) return;

      setWeather(data);
      skipSuggestRef.current = true;
      setCity(data.city);
      if (save) saveSearchToBackend(data);
    } catch (err) {
      if (!isAuto || !manualSearchRef.current) {
        setError(err.message || "Unable to fetch weather for your location.");
      }
    } finally {
      setLoading(false);
    }
  }

  function searchWeather(targetCity) {
    manualSearchRef.current = true;
    setDefaultNote(false);
    loadCityWeather(targetCity, { save: true, isAuto: false });
  }

  function searchBySavedPlace(item) {
    manualSearchRef.current = true;
    setDefaultNote(false);
    if (typeof item.lat === "number" && typeof item.lon === "number") {
      loadCoordsWeather(item.lat, item.lon, {
        save: true,
        isAuto: false,
        cityName: item.city || item.name,
        countryName: item.country || "",
        stateName: item.state || item.admin1 || "",
      });
    } else {
      loadCityWeather(item.city || item.name, { save: true, isAuto: false });
    }
  }

  // Use browser geolocation to fetch weather for current coordinates
  function handleMyLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    manualSearchRef.current = true;
    setDefaultNote(false);
    setLoading(true);
    setError("");
    setSelectedDay(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        loadCoordsWeather(pos.coords.latitude, pos.coords.longitude, {
          save: true,
          isAuto: false,
        });
      },
      () => {
        setLoading(false);
        setError("Location access denied. Please allow location permission.");
      },
      { timeout: 8000 }
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    searchWeather(city);
  }

  function handleSelectSuggestion(item) {
    searchBySavedPlace(item);
  }

  async function handleClearHistory() {
    try {
      const res = await fetch("/api/history", { method: "DELETE" });
      if (res.ok) setHistory([]);
    } catch {
      setError("Failed to clear search history.");
    }
  }

  // Add or remove current city from favorites
  async function handleToggleFavorite() {
    if (!weather || weather.city === "My Location") return;
    const exists = favorites.some((f) => f.city.toLowerCase() === weather.city.toLowerCase());

    try {
      if (exists) {
        const res = await fetch(`/api/favorites/${encodeURIComponent(weather.city)}`, {
          method: "DELETE",
        });
        if (res.ok) fetchFavorites();
      } else {
        const res = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            city: weather.city,
            state: weather.state || "",
            country: weather.country,
            lat: weather.lat,
            lon: weather.lon,
          }),
        });
        if (res.ok) fetchFavorites();
      }
    } catch {
      setError("Could not update favorites.");
    }
  }

  async function handleRemoveFavorite(favCity) {
    try {
      const res = await fetch(`/api/favorites/${encodeURIComponent(favCity)}`, {
        method: "DELETE",
      });
      if (res.ok) fetchFavorites();
    } catch {
      setError("Failed to remove favorite.");
    }
  }

  // Fetch autocomplete suggestions for compare inputs
  async function handleCompareInput(value, which) {
    if (which === "A") {
      setCompareA(value);
      setCompareSelA(null);
      if (value.trim().length < 2) return setCompareSugA([]);
      setCompareSugA(await suggestCities(value.trim()));
    } else {
      setCompareB(value);
      setCompareSelB(null);
      if (value.trim().length < 2) return setCompareSugB([]);
      setCompareSugB(await suggestCities(value.trim()));
    }
  }

  // Compare two cities side by side without saving to search history
  async function handleCompare(e) {
    e.preventDefault();
    const first = compareA.trim();
    const second = compareB.trim();
    if (!first || !second) {
      setCompareError("Enter both city names to compare.");
      return;
    }

    setCompareSugA([]);
    setCompareSugB([]);
    setCompareLoading(true);
    setCompareError("");
    try {
      const fetchOne = (name, sel) =>
        sel
          ? fetchWeatherByCoords(sel.latitude, sel.longitude, sel.name, sel.country, sel.admin1)
          : fetchWeatherByCity(name);

      const [dataA, dataB] = await Promise.all([
        fetchOne(first, compareSelA),
        fetchOne(second, compareSelB),
      ]);
      setCompareData([dataA, dataB]);
    } catch (err) {
      setCompareError(err.message || "Failed to compare cities.");
    } finally {
      setCompareLoading(false);
    }
  }

  // Convert °C to °F on frontend only (alerts remain in °C)
  function displayTemp(tempC) {
    if (typeof tempC !== "number") return "—";
    return unit === "F" ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  }

  // Pick background theme based on day/night and weather code
  function getThemeClass() {
    if (!weather) return "theme-default";
    if (!weather.isDay) return "theme-night";
    const code = weather.weatherCode;
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) {
      return "theme-rainy";
    }
    if ([1, 2, 3, 45, 48, 71, 73, 75, 77, 85, 86].includes(code)) {
      return "theme-cloudy";
    }
    return "theme-sunny";
  }

  // Format YYYY-MM-DD into "Today" for index 0, otherwise "Wed, Dec 30"
  function formatDay(dateStr, idx) {
    if (idx === 0) return "Today";
    return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }

  function formatTime(isoStr) {
    if (!isoStr) return "—";
    return new Date(isoStr).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  const isFavorite =
    weather && favorites.some((f) => f.city.toLowerCase() === weather.city.toLowerCase());
  const activeForecastDay = selectedDay !== null ? weather?.forecast?.[selectedDay] : null;

  return (
    <div className={`app-shell ${getThemeClass()}`}>
      <div className="container">
        <header className="header">
          <div className="brand">
            <span className="brand-icon">🌦️</span>
            <div>
              <h1>MausamJanKari</h1>
              <p>Live weather, air quality, 5-day forecast &amp; alerts</p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className={`action-pill ${showCompare ? "pill-active" : ""}`}
              onClick={() => setShowCompare((prev) => !prev)}
            >
              ⚖️ Compare
            </button>
            <button
              type="button"
              className="unit-toggle"
              onClick={() => setUnit((prev) => (prev === "C" ? "F" : "C"))}
              aria-label="Toggle temperature unit"
            >
              °{unit}
            </button>
          </div>
        </header>

        {/* Search Bar with Autocomplete Suggestions + My Location */}
        <div className="search-wrapper">
          <form className="search-bar" onSubmit={handleSubmit}>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="Search any city (e.g., Delhi, London, Tokyo)..."
              aria-label="City name"
              autoComplete="off"
            />
            <button type="submit" disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </button>
            <button
              type="button"
              className="location-btn"
              onClick={handleMyLocation}
              disabled={loading}
            >
              📍 My Location
            </button>
          </form>

          {showSuggestions && suggestions.length > 0 && (
            <ul className="suggestions-list" role="listbox">
              {suggestions.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="suggestion-item"
                    onMouseDown={() => handleSelectSuggestion(item)}
                  >
                    <span className="suggestion-name">{item.name}</span>
                    <span className="suggestion-meta">
                      {[item.admin1, item.country].filter(Boolean).join(", ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Compare Two Cities Panel */}
        {showCompare && (
          <section className="compare-section">
            <h3>Compare Two Cities</h3>
            <form className="compare-form" onSubmit={handleCompare}>
              <div className="compare-input-wrap">
                <input
                  type="text"
                  value={compareA}
                  onChange={(e) => handleCompareInput(e.target.value, "A")}
                  onBlur={() => setTimeout(() => setCompareSugA([]), 150)}
                  placeholder="First city (e.g., Delhi)"
                  autoComplete="off"
                />
                {compareSugA.length > 0 && (
                  <ul className="suggestions-list">
                    {compareSugA.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="suggestion-item"
                          onMouseDown={() => {
                            setCompareA(item.name);
                            setCompareSelA(item);
                            setCompareSugA([]);
                          }}
                        >
                          <span className="suggestion-name">{item.name}</span>
                          <span className="suggestion-meta">
                            {[item.admin1, item.country].filter(Boolean).join(", ")}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="compare-input-wrap">
                <input
                  type="text"
                  value={compareB}
                  onChange={(e) => handleCompareInput(e.target.value, "B")}
                  onBlur={() => setTimeout(() => setCompareSugB([]), 150)}
                  placeholder="Second city (e.g., Mumbai)"
                  autoComplete="off"
                />
                {compareSugB.length > 0 && (
                  <ul className="suggestions-list">
                    {compareSugB.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="suggestion-item"
                          onMouseDown={() => {
                            setCompareB(item.name);
                            setCompareSelB(item);
                            setCompareSugB([]);
                          }}
                        >
                          <span className="suggestion-name">{item.name}</span>
                          <span className="suggestion-meta">
                            {[item.admin1, item.country].filter(Boolean).join(", ")}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="submit" disabled={compareLoading}>
                {compareLoading ? "Comparing..." : "Compare"}
              </button>
            </form>

            {compareError && <p className="compare-error">⚠️ {compareError}</p>}

            {compareData && (
              <div className="compare-grid">
                {compareData.map((item) => (
                  <div key={item.city} className="compare-card">
                    <div className="compare-top">
                      <strong>
                        {item.city}
                        {item.country ? `, ${item.country}` : ""}
                      </strong>
                      <span>{item.emoji}</span>
                    </div>
                    <div className="compare-temp">
                      {displayTemp(item.temperature)}°{unit}
                    </div>
                    <p className="compare-cond">{item.condition}</p>
                    <div className="compare-stats">
                      <span>Feels: {displayTemp(item.feelsLike)}°{unit}</span>
                      <span>Humidity: {item.humidity}%</span>
                      <span>Wind: {item.windSpeed} km/h</span>
                      <span>
                        AQI: {item.airQuality ? `${item.airQuality.usAqi} (${item.airQuality.label})` : "N/A"}
                      </span>
                      <span>Alerts: {item.alerts.length}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Favorite Cities */}
        {favorites.length > 0 && (
          <section className="history-card">
            <div className="history-header">
              <span>★ Favourite Cities</span>
            </div>
            <div className="history-chips">
              {favorites.map((fav) => (
                <div key={fav._id || fav.city} className="fav-chip">
                  <button
                    type="button"
                    className="fav-chip-name"
                    onClick={() => searchBySavedPlace(fav)}
                  >
                    ★ {fav.city}
                  </button>
                  <button
                    type="button"
                    className="fav-remove"
                    onClick={() => handleRemoveFavorite(fav.city)}
                    aria-label={`Remove ${fav.city}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Last 5 Searches */}
        {history.length > 0 && (
          <section className="history-card">
            <div className="history-header">
              <span>Recent Searches</span>
              <button type="button" className="clear-btn" onClick={handleClearHistory}>
                Clear
              </button>
            </div>
            <div className="history-chips">
              {history.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  className="chip"
                  onClick={() => searchBySavedPlace(item)}
                >
                  <span>{item.emoji}</span>
                  <span>{item.city}</span>
                  <span className="chip-temp">
                    {displayTemp(item.temperature)}°{unit}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Loading & Error States */}
        {loading && (
          <div className="status-box loading-box">
            <div className="spinner" />
            <span>Fetching live weather &amp; air quality...</span>
          </div>
        )}

        {error && !loading && (
          <div className="status-box error-box">
            <span>⚠️ {error}</span>
          </div>
        )}

        {/* Empty Initial State */}
        {!weather && !loading && !error && (
          <div className="empty-state">
            <div className="empty-emoji">🌍</div>
            <h2>Check Weather, AQI &amp; Alerts</h2>
            <p>Search a city or tap My Location to view live weather, map, and 5-day forecast.</p>
          </div>
        )}

        {/* Weather Dashboard */}
        {weather && !loading && (
          <main className="dashboard">
            {defaultNote && (
              <p className="default-note">
                📍 Showing Lucknow. Allow location for local weather.
              </p>
            )}
            {/* Current Weather Card */}
            <section className="current-card">
              <div className="current-top">
                <div className="city-block">
                  <div className="city-title-row">
                    <h2>
                      {weather.city}
                      {weather.country ? `, ${weather.country}` : ""}
                    </h2>
                    {weather.city !== "My Location" && (
                      <button
                        type="button"
                        className={`fav-btn ${isFavorite ? "fav-btn-active" : ""}`}
                        onClick={handleToggleFavorite}
                      >
                        {isFavorite ? "★ Saved" : "☆ Save"}
                      </button>
                    )}
                  </div>
                  <p className="condition-text">{weather.condition}</p>
                </div>
                <div className="weather-emoji">{weather.emoji}</div>
              </div>

              <div className="temp-row">
                <span className="big-temp">
                  {displayTemp(weather.temperature)}°{unit}
                </span>
                <span className="feels-like">
                  Feels like {displayTemp(weather.feelsLike)}°{unit}
                </span>
              </div>

              <div className="metrics-grid">
                <div className="metric">
                  <span className="metric-label">💧 Humidity</span>
                  <span className="metric-value">{weather.humidity}%</span>
                </div>
                <div className="metric">
                  <span className="metric-label">💨 Wind</span>
                  <span className="metric-value">{weather.windSpeed} km/h</span>
                </div>
                <div className="metric">
                  <span className="metric-label">☀️ UV Index</span>
                  <span className="metric-value">
                    {weather.uvIndex !== null ? weather.uvIndex : "—"}
                  </span>
                </div>
                <div className="metric">
                  <span className="metric-label">🌅 Sunrise / Sunset</span>
                  <span className="metric-value metric-small">
                    {formatTime(weather.sunrise)} / {formatTime(weather.sunset)}
                  </span>
                </div>
              </div>

              {/* Air Quality Row */}
              <div className="aqi-row">
                {weather.airQuality ? (
                  <>
                    <div className="aqi-info">
                      <span className="aqi-title">🌫️ Air Quality (US AQI)</span>
                      <span className="aqi-values">
                        <strong>{weather.airQuality.usAqi}</strong>
                        {weather.airQuality.pm25 !== null && (
                          <span> · PM2.5: {weather.airQuality.pm25} µg/m³</span>
                        )}
                      </span>
                    </div>
                    <span className={`aqi-badge aqi-${weather.airQuality.color}`}>
                      {weather.airQuality.label}
                    </span>
                  </>
                ) : (
                  <span className="aqi-unavailable">Air quality data unavailable</span>
                )}
              </div>

              {/* Short Advice Line */}
              {weather.advice && (
                <div className="advice-line">
                  <span>💡</span>
                  <span>{weather.advice}</span>
                </div>
              )}
            </section>

            {/* Color-Coded Alerts */}
            <section className="alerts-section">
              <h3>Weather &amp; Air Alerts</h3>
              {weather.alerts.length === 0 ? (
                <div className="alert-banner alert-green">
                  <span>✅</span>
                  <div>
                    <strong>
                      {weather.airQuality ? "No weather or air alerts" : "No weather alerts"}
                    </strong>
                    <p>Conditions are within safe limits.</p>
                  </div>
                </div>
              ) : (
                <div className="alerts-list">
                  {weather.alerts.map((alert, idx) => (
                    <div key={idx} className={`alert-banner alert-${alert.color}`}>
                      <span>🚨</span>
                      <div>
                        <strong>{alert.label}</strong>
                        <p>{alert.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 5-Day Forecast (Clickable Cards) */}
            <section className="forecast-section">
              <div className="forecast-header">
                <h3>5-Day Forecast</h3>
                <span className="forecast-hint">Tap a day for details</span>
              </div>

              <div className="forecast-grid">
                {weather.forecast.map((day, idx) => {
                  const isSelected = selectedDay === idx;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      className={`forecast-card ${isSelected ? "forecast-selected" : ""}`}
                      onClick={() => setSelectedDay(isSelected ? null : idx)}
                    >
                      <span className="forecast-date">{formatDay(day.date, idx)}</span>
                      <span className="forecast-emoji">{day.emoji}</span>
                      <span className="forecast-cond">{day.condition}</span>
                      <span className="forecast-rain">💧 {day.rainChance}%</span>
                      <div className="forecast-temps">
                        <span className="temp-max">
                          High {displayTemp(day.maxTemp)}°{unit}
                        </span>
                        <span className="temp-min">
                          Low {displayTemp(day.minTemp)}°{unit}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Day Detail Panel */}
              {activeForecastDay && (
                <div className="day-detail-card">
                  <div className="day-detail-header">
                    <strong>
                      {activeForecastDay.emoji} {formatDay(activeForecastDay.date, selectedDay)} —{" "}
                      {activeForecastDay.condition}
                    </strong>
                    <button
                      type="button"
                      className="close-detail-btn"
                      onClick={() => setSelectedDay(null)}
                    >
                      ✕
                    </button>
                  </div>
                  <div className="day-detail-grid">
                    <span>
                      High: {displayTemp(activeForecastDay.maxTemp)}°{unit}
                    </span>
                    <span>
                      Low: {displayTemp(activeForecastDay.minTemp)}°{unit}
                    </span>
                    <span>Rain Chance: {activeForecastDay.rainChance}%</span>
                    <span>
                      Max Wind:{" "}
                      {activeForecastDay.windSpeedMax !== null
                        ? `${activeForecastDay.windSpeedMax} km/h`
                        : "—"}
                    </span>
                    <span>
                      UV Index:{" "}
                      {activeForecastDay.uvIndex !== null ? activeForecastDay.uvIndex : "—"}
                    </span>
                    <span>
                      Sun: {formatTime(activeForecastDay.sunrise)} –{" "}
                      {formatTime(activeForecastDay.sunset)}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* OpenStreetMap with Marker */}
            <WeatherMap
              lat={weather.lat}
              lon={weather.lon}
              city={weather.city}
              temp={displayTemp(weather.temperature)}
              unit={unit}
            />
          </main>
        )}
      </div>
    </div>
  );
}
