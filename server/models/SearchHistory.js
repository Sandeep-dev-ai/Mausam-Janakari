import mongoose from "mongoose";

// Schema to store recent city searches
const searchHistorySchema = new mongoose.Schema({
  city: { type: String, required: true },
  state: { type: String, default: "" },
  country: { type: String, default: "" },
  lat: { type: Number },
  lon: { type: Number },
  temperature: { type: Number, required: true },
  condition: { type: String, required: true },
  emoji: { type: String, default: "🌤️" },
  searchedAt: { type: Date, default: Date.now },
});

export default mongoose.model("SearchHistory", searchHistorySchema);
