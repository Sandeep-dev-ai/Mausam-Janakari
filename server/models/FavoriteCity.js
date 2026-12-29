import mongoose from "mongoose";

// Schema to store user's favorite cities
const favoriteCitySchema = new mongoose.Schema({
  city: { type: String, required: true },
  state: { type: String, default: "" },
  country: { type: String, default: "" },
  lat: { type: Number },
  lon: { type: Number },
  addedAt: { type: Date, default: Date.now },
});

export default mongoose.model("FavoriteCity", favoriteCitySchema);
