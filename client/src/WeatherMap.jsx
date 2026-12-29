import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Fix default marker icon paths broken by Vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Recenter the map whenever coordinates change
function RecenterMap({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], 10);
  }, [lat, lon, map]);
  return null;
}

export default function WeatherMap({ lat, lon, city, temp, unit }) {
  if (typeof lat !== "number" || typeof lon !== "number") return null;

  return (
    <section className="map-card">
      <h3>Location Map</h3>
      <div className="map-box">
        <MapContainer center={[lat, lon]} zoom={10} scrollWheelZoom={false} className="leaflet-map">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap lat={lat} lon={lon} />
          <Marker position={[lat, lon]}>
            <Popup>
              <strong>{city}</strong> — {temp}°{unit}
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    </section>
  );
}
