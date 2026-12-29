// Map Open-Meteo WMO weather codes to human-readable text and emoji
export function getWeatherInfo(code) {
  if (code === 0) return { condition: "Clear Sky", emoji: "☀️" };
  if ([1, 2, 3].includes(code)) return { condition: "Partly Cloudy", emoji: "⛅" };
  if ([45, 48].includes(code)) return { condition: "Foggy", emoji: "🌫️" };
  if ([51, 53, 55, 56, 57].includes(code)) return { condition: "Drizzle", emoji: "🌦️" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { condition: "Rain", emoji: "🌧️" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { condition: "Snow", emoji: "❄️" };
  if ([95, 96, 99].includes(code)) return { condition: "Thunderstorm", emoji: "⛈️" };
  return { condition: "Cloudy", emoji: "☁️" };
}

// Classify US AQI value into label and badge color
function getAqiCategory(aqi) {
  if (aqi <= 50) return { label: "Good", color: "green" };
  if (aqi <= 100) return { label: "Moderate", color: "yellow" };
  if (aqi <= 150) return { label: "Sensitive", color: "orange" };
  if (aqi <= 200) return { label: "Unhealthy", color: "red" };
  if (aqi <= 300) return { label: "Very Unhealthy", color: "purple" };
  return { label: "Hazardous", color: "maroon" };
}

// Evaluate alert rules (temperatures stay in °C)
function getAlerts(temp, windSpeed, weatherCode, aqi) {
  const alerts = [];

  if (temp >= 40) {
    alerts.push({ type: "heat", label: "Extreme Heat Alert", message: `High temperature (${temp}°C >= 40°C)`, color: "red" });
  }
  if (temp <= 5) {
    alerts.push({ type: "cold", label: "Cold Wave Alert", message: `Low temperature (${temp}°C <= 5°C)`, color: "blue" });
  }
  if (windSpeed >= 40) {
    alerts.push({ type: "wind", label: "High Wind Alert", message: `Strong wind (${windSpeed} km/h >= 40 km/h)`, color: "orange" });
  }
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) {
    alerts.push({ type: "rain", label: "Rain Alert", message: "Rainfall expected — carry an umbrella", color: "teal" });
  }
  if ([95, 96, 99].includes(weatherCode)) {
    alerts.push({ type: "thunderstorm", label: "Thunderstorm Alert", message: "Severe thunderstorm activity detected", color: "purple" });
  }
  if (typeof aqi === "number" && aqi > 150) {
    alerts.push({ type: "aqi", label: "Poor Air Quality Alert", message: `US AQI is ${aqi} (> 150) — limit outdoor activity`, color: "red" });
  }

  return alerts;
}

// Build a short, practical advice line
function getAdvice({ temp, weatherCode, rainChance, uvIndex, aqi }) {
  if (typeof aqi === "number" && aqi > 150) {
    return "Wear a mask outdoors and keep windows closed due to poor air quality.";
  }
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(weatherCode) || rainChance >= 50) {
    return "Carry an umbrella and allow extra travel time for wet roads.";
  }
  if (temp >= 35) {
    return "Stay hydrated, wear light clothing, and avoid direct afternoon sun.";
  }
  if (temp <= 10) {
    return "Wear warm layers, especially during early morning and evening.";
  }
  if (typeof uvIndex === "number" && uvIndex >= 7) {
    return "High UV today — apply sunscreen and wear sunglasses outdoors.";
  }
  return "Pleasant conditions — great time for outdoor activities.";
}

// City autocomplete suggestions from Open-Meteo Geocoding API
export async function suggestCities(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results || []).map((place) => ({
    id: place.id,
    name: place.name,
    admin1: place.admin1 || "",
    country: place.country || "",
    latitude: place.latitude,
    longitude: place.longitude,
  }));
}

// Fetch weather, air quality & 5-day forecast directly from Open-Meteo by coordinates
export async function fetchWeatherByCoords(lat, lon, cityName, countryName = "", stateName = "") {
  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset,wind_speed_10m_max` +
    `&timezone=auto&forecast_days=5`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&current=us_aqi,pm2_5`;

  const [weatherResult, aqiResult] = await Promise.allSettled([
    fetch(forecastUrl).then((r) => {
      if (!r.ok) throw new Error("Failed to reach weather forecast service.");
      return r.json();
    }),
    fetch(aqiUrl).then((r) => {
      if (!r.ok) throw new Error("Air quality unavailable");
      return r.json();
    }),
  ]);

  if (weatherResult.status === "rejected") {
    throw new Error(weatherResult.reason?.message || "Failed to fetch weather.");
  }

  const weatherData = weatherResult.value;
  const current = weatherData.current;
  const daily = weatherData.daily;

  let airQuality = null;
  if (aqiResult.status === "fulfilled" && aqiResult.value?.current) {
    const usAqi = aqiResult.value.current.us_aqi;
    const pm25 = aqiResult.value.current.pm2_5;
    if (typeof usAqi === "number") {
      const category = getAqiCategory(usAqi);
      airQuality = {
        usAqi,
        pm25: typeof pm25 === "number" ? Number(pm25.toFixed(1)) : null,
        label: category.label,
        color: category.color,
      };
    }
  }

  const { condition, emoji } = getWeatherInfo(current.weather_code);
  const alerts = getAlerts(current.temperature_2m, current.wind_speed_10m, current.weather_code, airQuality?.usAqi);

  const forecast = daily.time.map((date, idx) => {
    const dayInfo = getWeatherInfo(daily.weather_code[idx]);
    return {
      date,
      maxTemp: daily.temperature_2m_max[idx],
      minTemp: daily.temperature_2m_min[idx],
      rainChance: daily.precipitation_probability_max?.[idx] ?? 0,
      uvIndex: daily.uv_index_max?.[idx] ?? null,
      sunrise: daily.sunrise?.[idx] ?? null,
      sunset: daily.sunset?.[idx] ?? null,
      windSpeedMax: daily.wind_speed_10m_max?.[idx] ?? null,
      condition: dayInfo.condition,
      emoji: dayInfo.emoji,
    };
  });

  const advice = getAdvice({
    temp: current.temperature_2m,
    weatherCode: current.weather_code,
    rainChance: forecast[0]?.rainChance ?? 0,
    uvIndex: forecast[0]?.uvIndex ?? null,
    aqi: airQuality?.usAqi ?? null,
  });

  return {
    city: cityName,
    state: stateName,
    country: countryName,
    lat,
    lon,
    isDay: current.is_day === 1,
    weatherCode: current.weather_code,
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    windSpeed: current.wind_speed_10m,
    uvIndex: forecast[0]?.uvIndex ?? null,
    sunrise: forecast[0]?.sunrise ?? null,
    sunset: forecast[0]?.sunset ?? null,
    condition,
    emoji,
    airQuality,
    advice,
    alerts,
    forecast,
  };
}

// Geocode city name and fetch weather + AQI + forecast
export async function fetchWeatherByCity(cityQuery) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl);
  if (!geoRes.ok) throw new Error("Failed to reach geocoding service.");
  const geoData = await geoRes.json();

  if (!geoData.results || geoData.results.length === 0) {
    throw new Error(`City "${cityQuery}" not found.`);
  }

  const place = geoData.results[0];
  return fetchWeatherByCoords(
    place.latitude,
    place.longitude,
    place.name,
    place.country || "",
    place.admin1 || ""
  );
}
