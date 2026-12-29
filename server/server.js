import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import SearchHistory from "./models/SearchHistory.js";
import FavoriteCity from "./models/FavoriteCity.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Leave blank to fill with your MongoDB URI (e.g. "mongodb://127.0.0.1:27017/weatherdb")
const MONGODB_URI = process.env.MONGODB_URI || "";

app.use(cors());
app.use(express.json());

// In-memory fallbacks so history & favorites still work if MongoDB is down or URI is blank
let memoryHistory = [];
let memoryFavorites = [];

// Connect to MongoDB without crashing the server if unavailable
if (MONGODB_URI) {
  mongoose
    .connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 })
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.warn("MongoDB unavailable, using in-memory fallback:", err.message));
} else {
  console.warn("MONGODB_URI is blank. Running with in-memory history fallback.");
}

const isDbConnected = () => mongoose.connection.readyState === 1;

// Save search entry to MongoDB or in-memory fallback (no duplicates, newest first, max 5)
async function saveSearch(entry) {
  const escapedCity = entry.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedCountry = (entry.country || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (isDbConnected()) {
    await SearchHistory.deleteMany({
      city: { $regex: new RegExp(`^${escapedCity}$`, "i") },
      country: { $regex: new RegExp(`^${escapedCountry}$`, "i") },
    });
    await SearchHistory.create(entry);
    const all = await SearchHistory.find().sort({ searchedAt: -1 });
    if (all.length > 5) {
      const idsToDelete = all.slice(5).map((item) => item._id);
      await SearchHistory.deleteMany({ _id: { $in: idsToDelete } });
    }
  } else {
    memoryHistory = memoryHistory.filter(
      (item) =>
        !(
          item.city.toLowerCase() === entry.city.toLowerCase() &&
          (item.country || "").toLowerCase() === (entry.country || "").toLowerCase()
        )
    );
    memoryHistory.unshift({ ...entry, _id: Date.now().toString(), searchedAt: new Date() });
    memoryHistory = memoryHistory.slice(0, 5);
  }
}

// GET last 5 searches
app.get("/api/history", async (_req, res) => {
  try {
    if (isDbConnected()) {
      const history = await SearchHistory.find().sort({ searchedAt: -1 }).limit(5);
      return res.json(history);
    }
    res.json(memoryHistory);
  } catch {
    res.json(memoryHistory);
  }
});

// POST save a city search to history
app.post("/api/history", async (req, res) => {
  try {
    const { city, state = "", country = "", lat, lon, temperature, condition, emoji = "🌤️" } = req.body;
    if (!city || typeof temperature !== "number" || !condition) {
      return res.status(400).json({ error: "city, temperature, and condition are required." });
    }
    await saveSearch({
      city: city.trim(),
      state,
      country,
      ...(typeof lat === "number" && { lat }),
      ...(typeof lon === "number" && { lon }),
      temperature,
      condition,
      emoji,
    });
    res.status(201).json({ message: "Search saved." });
  } catch {
    res.status(500).json({ error: "Failed to save search." });
  }
});

// DELETE all search history
app.delete("/api/history", async (_req, res) => {
  try {
    memoryHistory = [];
    if (isDbConnected()) {
      await SearchHistory.deleteMany({});
    }
    res.json({ message: "Search history cleared." });
  } catch {
    res.status(500).json({ error: "Failed to clear history." });
  }
});

// GET favorite cities
app.get("/api/favorites", async (_req, res) => {
  try {
    if (isDbConnected()) {
      const favs = await FavoriteCity.find().sort({ addedAt: -1 });
      return res.json(favs);
    }
    res.json(memoryFavorites);
  } catch {
    res.json(memoryFavorites);
  }
});

// POST add a favorite city
app.post("/api/favorites", async (req, res) => {
  try {
    const city = (req.body.city || "").trim();
    const state = (req.body.state || "").trim();
    const country = (req.body.country || "").trim();
    const { lat, lon } = req.body;
    if (!city) return res.status(400).json({ error: "City name is required." });

    if (isDbConnected()) {
      const existing = await FavoriteCity.findOne({ city, country });
      if (existing) return res.json(existing);
      const created = await FavoriteCity.create({
        city,
        state,
        country,
        ...(typeof lat === "number" && { lat }),
        ...(typeof lon === "number" && { lon }),
      });
      return res.status(201).json(created);
    }

    const existsInMemory = memoryFavorites.some(
      (f) => f.city.toLowerCase() === city.toLowerCase() && (f.country || "").toLowerCase() === country.toLowerCase()
    );
    if (!existsInMemory) {
      memoryFavorites.unshift({
        _id: Date.now().toString(),
        city,
        state,
        country,
        ...(typeof lat === "number" && { lat }),
        ...(typeof lon === "number" && { lon }),
        addedAt: new Date(),
      });
    }
    res.status(201).json(memoryFavorites[0]);
  } catch {
    res.status(500).json({ error: "Failed to save favorite." });
  }
});

// DELETE remove a favorite city
app.delete("/api/favorites/:city", async (req, res) => {
  try {
    const city = req.params.city.trim();
    memoryFavorites = memoryFavorites.filter((f) => f.city.toLowerCase() !== city.toLowerCase());
    if (isDbConnected()) {
      await FavoriteCity.deleteOne({ city });
    }
    res.json({ message: "Favorite removed." });
  } catch {
    res.status(500).json({ error: "Failed to remove favorite." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
