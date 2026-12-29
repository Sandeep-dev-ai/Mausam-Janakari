# 🌦️ Mausam Janakari – Weather Alert App

**Live Website:** https://mausam-janakari.vercel.app/

A simple weather website that shows the weather of any city and warns you when conditions may be unsafe, such as extreme heat, cold, strong wind, rain, thunderstorms or polluted air.

---

## 1. Why this project?

Most weather websites show a lot of numbers. Mausam Janakari also tells you, in simple words, whether you need to be careful and what to do, for example, "wear a mask" or "carry an umbrella".

---

## 2. What can it do?

| Feature | What it means for you |
|---|---|
| 🔍 City search | Type a city name. Suggestions appear while you type. |
| 📍 My Location | Shows the weather where you are. |
| 🏙️ Default city | If location is blocked or unavailable, Lucknow is shown. |
| 🌡️ Current weather | Temperature, feels like, humidity, wind, UV index, sunrise and sunset. |
| 🍃 Air quality | Shows how clean or polluted the air is. |
| 📅 5-day forecast | High and low temperature and chance of rain. |
| ⚠️ Alerts | Coloured warnings for risky conditions. |
| 💡 Advice | A short, practical tip. |
| 🔁 °C / °F | Change the temperature unit. |
| ⭐ Favourite cities | Save cities and open them with one click. |
| 🕘 Recent searches | Your last 5 searches, with a Clear button. |
| ⚖️ Compare | See two cities side by side. |
| 🗺️ Map | Shows the searched city on a map. |
| 🎨 Themes | Background changes for sunny, cloudy, rainy and night. |

---

## 3. How to use the website

1. **Open the website:** Visit https://mausam-janakari.vercel.app/ and allow location access to see your local weather. If you do not, you will see Lucknow.
2. **Search a city:** Type a name such as `Delhi` and press Search.
3. **Read the result:** Check the temperature, air quality, alerts and advice.
4. **Look ahead:** Scroll to see the 5-day forecast and the map.
5. **Save a favourite:** Use the star option. Click the city's name later to open it again, or `×` to remove it.
6. **Compare:** Click Compare and enter two cities.
7. **Change the unit:** Use the °C / °F button.
8. **Clear history:** Click Clear beside Recent Searches.

---

## 4. Technologies used

**MERN** means MongoDB, Express, React and Node.js.

| Technology | Its job in this project |
|---|---|
| **React** | Builds the website screens, search box, cards and buttons. |
| **Vite** | Runs and builds the React application. |
| **Node.js** | Runs JavaScript outside the browser. |
| **Express.js** | Creates the backend server and API endpoints. |
| **MongoDB Atlas** | Stores recent searches and favourite cities. |
| **Mongoose** | Connects Node.js to MongoDB. |
| **Open-Meteo** | Provides geocoding, weather and air quality data. |
| **Leaflet + OpenStreetMap** | Displays interactive maps. |
| **CSS** | Styles the website, colours, layout and themes. |

---

## 5. How does it work?

```text
                  USER
                    |
                    v
              React Frontend
                    |
          +---------+---------+
          |                   |
          v                   v
      Open-Meteo          Express Backend
   Weather & Air Quality       |
                              v
                         MongoDB Atlas
                      History & Favourites
```

1. You type a city or allow browser location access.
2. React (`weatherApi.js`) communicates directly with Open-Meteo to get coordinates, current weather, the 5-day forecast and air quality.
3. React checks alert rules and generates practical weather advice.
4. For manual searches and favourites, React communicates with the Express backend.
5. Express uses Mongoose to save and retrieve data from MongoDB Atlas.

Weather information can still work if the backend is temporarily unavailable, but history and favourites require the backend.

### Backend API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/history` | Get the last 5 recent searches. |
| `POST` | `/api/history` | Save a manual search. |
| `DELETE` | `/api/history` | Clear recent searches. |
| `GET` | `/api/favorites` | Get saved favourite cities. |
| `POST` | `/api/favorites` | Add a favourite city. |
| `DELETE` | `/api/favorites/:city` | Remove a favourite city. |

---

## 6. Weather alert rules

| Alert | When it appears |
|---|---|
| 🔥 Heat | Temperature is 40°C or more. |
| ❄️ Cold | Temperature is 5°C or less. |
| 💨 Strong wind | Wind is 40 km/h or faster. |
| 🌧️ Rain | It is raining or drizzling. |
| ⛈️ Thunderstorm | There is a thunderstorm. |
| 😷 Poor air | Air Quality Index (US AQI) is above 150. |
| ✅ No alerts | None of the above conditions apply. |

> These are simple rules created for this project. They are not official government warnings.

---

## 7. MongoDB explained

### What is stored?

- **Recent searches:** The cities searched by users.
- **Favourite cities:** The cities saved as favourites.

No passwords or personal accounts are stored by the application. It has no login system, so everyone using the same website shares the same history and favourites.

### Set up MongoDB Atlas

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a free cluster.
3. Under **Database Access**, create a database user and password.
4. Under **Network Access**, configure access for your application.
5. Click **Connect → Drivers** and copy the connection string.

### What is the MongoDB URI?

It is the address used by your backend to connect to the database.

```text
mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/MausamJanakari?retryWrites=true&w=majority
```

| Part | Meaning |
|---|---|
| `USERNAME` | Your MongoDB database username. |
| `PASSWORD` | Your MongoDB database password. |
| `YOUR-CLUSTER.mongodb.net` | Your MongoDB cluster address. |
| `MausamJanakari` | Database name. |

### See your data

In MongoDB Atlas, open **Data Explorer → your cluster → MausamJanakari**, then refresh to view your collections and stored data.

---

## 8. Run the project on your computer

### Requirements

- Node.js version 22 or newer.
- MongoDB Atlas account.
- Internet connection.
- VS Code or another code editor.

### Step 1: Clone the repository

```bash
git clone https://github.com/Sandeep-dev-ai/Mausam-Janakari.git
cd Mausam-Janakari
```

### Step 2: Configure MongoDB

Create a file named `.env` inside the `server` folder.

Add your MongoDB connection string:

```env
MONGODB_URI=your_mongodb_connection_string
```

**Important:** Never share your `.env` file or upload it to GitHub.

### Step 3: Start the backend

Open a terminal:

```bash
cd server
npm install
node --env-file=.env server.js
```

The backend runs on:

```text
http://localhost:5000
```

### Step 4: Start the frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

### Step 5: Open the website

Visit:

http://localhost:5173

---

## 9. Deployment

The project is deployed using three services:

| Service | Purpose | URL |
|---|---|---|
| **GitHub** | Source code repository | https://github.com/Sandeep-dev-ai/Mausam-Janakari |
| **Vercel** | Frontend hosting | https://mausam-janakari.vercel.app/ |
| **Render** | Backend hosting | https://mausam-janakari.onrender.com |
| **MongoDB Atlas** | Cloud database | https://www.mongodb.com/atlas |

### Step 1: Upload the project to GitHub

Push the project repository without the `.env` file or other secret credentials.

### Step 2: Configure MongoDB Atlas

In MongoDB Atlas, open **Network Access** and configure access for Render. For this deployment, `0.0.0.0/0` allows connections from any IP address. Use a strong database password and restrict access where practical.

### Step 3: Deploy the backend on Render

Create a new Web Service and connect the GitHub repository.

Use these settings:

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Environment Variable | `MONGODB_URI` = your MongoDB connection string |

Backend URL:

https://mausam-janakari.onrender.com

### Step 4: Connect the frontend to the backend

The file `client/vercel.json` contains the rewrite configuration that forwards API requests from Vercel to Render.

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://mausam-janakari.onrender.com/api/:path*"
    }
  ]
}
```

### Step 5: Deploy the frontend on Vercel

Import the GitHub repository into Vercel and use these settings:

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

Your frontend is available at:

https://mausam-janakari.vercel.app/

> **Note:** A free Render service may sleep when unused. History and favourites may take some time to respond on the first request after inactivity.

---

## 10. Project folder structure

```text
Mausam-Janakari/
│
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── App.jsx         # Main application screen
│   │   ├── App.css         # Application styling
│   │   ├── main.jsx        # React entry point
│   │   └── weatherApi.js   # Weather API logic
│   ├── index.html
│   ├── package.json
│   ├── vercel.json         # Vercel API rewrite
│   └── vite.config.js
│
├── server/                 # Express backend
│   ├── models/             # MongoDB models
│   ├── server.js           # Server and API routes
│   ├── package.json
│   └── .env                # Private database credentials
│
├── .gitignore
└── README.md
```

---

## 11. Common problems

| Problem | What to do |
|---|---|
| `MONGODB_URI is blank` | Check the `server/.env` file and start using `node --env-file=.env server.js`. |
| `bad auth` | Check your MongoDB database username and password. |
| MongoDB connection timeout | Check Atlas Network Access and the connection string. |
| Nothing appears in Atlas | Search a city, then refresh Data Explorer. |
| My Location not working | Allow location access in your browser. |
| Map is empty | Check your internet connection. |
| History or favourites not loading | Check the Render backend and Vercel rewrite configuration. |

---

## 12. Limitations

- Requires an internet connection.
- Does not have a user login system.
- Weather values may differ slightly from other weather websites.
- Alerts appear only on the website; no SMS or email messages are sent.
- History and favourites are shared between all website visitors.

---

## 13. Future scope

| Idea | Description |
|---|---|
| 👤 User login | Give every user separate favourites and search history. |
| 🔔 Notifications | Send weather warnings through mobile or email notifications. |
| 🎚️ Personal alert limits | Let users choose their own warning thresholds. |
| 📈 Hourly graph | Display temperature changes throughout the day. |
| 🌐 Hindi and other languages | Make the application accessible to more people. |
| 📱 Mobile app | Make the website installable as a mobile application. |
| 📴 Offline mode | Show previously fetched weather information without internet. |
| 🤖 Smart advice | Generate suggestions based on weather conditions and daily plans. |

---

**Project Name:** Mausam Janakari – Weather Alert App  
**Developer:** Sandeep Yadav  
**Live Demo:** https://mausam-janakari.vercel.app/  
**Source Code:** https://github.com/Sandeep-dev-ai/Mausam-Janakari