# Real-Time Weather Report App

A modern, real-time weather application built with Hono framework and Cloudflare Pages, providing accurate weather forecasts powered by Open-Meteo API.

## 🌟 Project Overview

- **Name**: Weather Report App
- **Goal**: Provide real-time weather information with an intuitive interface
- **Tech Stack**: Hono + TypeScript + TailwindCSS + Open-Meteo API
- **Platform**: Cloudflare Pages (Edge Runtime)

## ✨ Completed Features

### Current Weather Display
- Real-time temperature and weather conditions
- Feels-like temperature
- Humidity levels
- Wind speed and direction
- Precipitation data
- Weather icons for visual representation

### Location Features
- Search cities worldwide with autocomplete
- Current location detection (geolocation)
- Support for multiple languages and regions

### Forecasts
- **24-Hour Forecast**: Hourly temperature and precipitation probability
- **7-Day Forecast**: Daily min/max temperatures and weather conditions

### User Interface
- Beautiful gradient design with glassmorphism effects
- Fully responsive layout (mobile, tablet, desktop)
- Smooth animations and transitions
- Real-time search with debouncing
- Loading states and error handling

## 🌐 URLs

- **Local Development**: http://localhost:3000
- **Sandbox URL**: https://3000-i8cstlx6dmevz140x444a-a402f90a.sandbox.novita.ai
- **GitHub**: https://github.com/mohammadshazil2024-jpg/Weather-app
- **Production**: Not yet deployed to Cloudflare Pages

## 📡 API Endpoints

### Get Weather Data
```
GET /api/weather?city={cityName}
GET /api/weather?lat={latitude}&lon={longitude}
```

**Response**:
```json
{
  "location": "London, England, United Kingdom",
  "current": {
    "temperature": 8.4,
    "feelsLike": 6.6,
    "humidity": 86,
    "precipitation": 0.4,
    "windSpeed": 6.1,
    "windDirection": 225,
    "weatherCode": 61,
    "description": "Slight rain",
    "icon": "🌧️",
    "time": "2026-02-01T11:45"
  },
  "hourly": { ... },
  "daily": { ... },
  "units": {
    "temperature": "°C",
    "windSpeed": "km/h",
    "precipitation": "mm"
  }
}
```

### Search Cities
```
GET /api/search?q={searchQuery}
```

**Response**:
```json
{
  "results": [
    {
      "name": "London",
      "country": "United Kingdom",
      "admin1": "England",
      "latitude": 51.5074,
      "longitude": -0.1278,
      "displayName": "London, England, United Kingdom"
    }
  ]
}
```

## 🏗️ Data Architecture

### Data Sources
- **Open-Meteo API**: Free weather API (no API key required)
- **Open-Meteo Geocoding API**: City search and coordinates

### Data Models
```typescript
interface WeatherData {
  location: string;
  current: CurrentWeather;
  hourly: HourlyForecast;
  daily: DailyForecast;
  units: Units;
}

interface CurrentWeather {
  temperature: number;
  feelsLike: number;
  humidity: number;
  precipitation: number;
  windSpeed: number;
  windDirection: number;
  weatherCode: number;
  description: string;
  icon: string;
  time: string;
}
```

### Storage Services
- **No persistent storage required**: All data fetched in real-time from Open-Meteo API
- **Client-side**: Uses browser geolocation API for current location

## 📖 User Guide

### Search for a City
1. Type a city name in the search bar
2. Select from the autocomplete dropdown
3. Weather data loads automatically

### Use Current Location
1. Click "Use Current Location" button
2. Allow location access when prompted
3. Weather data for your location loads automatically

### View Forecasts
- **24-Hour**: Scroll horizontally through hourly forecast cards
- **7-Day**: View the daily forecast grid below

## 🚀 Development

### Local Setup
```bash
# Install dependencies
npm install

# Build the project
npm run build

# Start development server
pm2 start ecosystem.config.cjs

# Test the API
curl http://localhost:3000/api/weather?city=London

# View logs
pm2 logs webapp --nostream
```

### Project Structure
```
webapp/
├── src/
│   └── index.tsx          # Main Hono application with API routes
├── public/
│   └── static/
│       └── app.js         # Frontend JavaScript logic
├── dist/                  # Build output
├── ecosystem.config.cjs   # PM2 configuration
├── wrangler.jsonc         # Cloudflare configuration
├── package.json
└── README.md
```

### Available Scripts
- `npm run build` - Build the project
- `npm run dev:sandbox` - Run development server (sandbox)
- `npm run deploy` - Deploy to Cloudflare Pages
- `npm run clean-port` - Kill process on port 3000
- `npm test` - Test local endpoint

## 🎯 Features Not Yet Implemented

- [ ] Weather alerts and warnings
- [ ] Air quality index
- [ ] UV index information
- [ ] Sunrise/sunset times
- [ ] Moon phases
- [ ] Historical weather data
- [ ] Weather maps and radar
- [ ] Multiple location favorites
- [ ] Weather notifications
- [ ] Dark/light theme toggle
- [ ] Unit conversion (Celsius/Fahrenheit)
- [ ] Share weather data

## 🔜 Recommended Next Steps

1. **Deploy to Cloudflare Pages**
   - Configure Cloudflare API key
   - Deploy using `npm run deploy:prod`

2. **Push to GitHub**
   - Set up GitHub authentication
   - Push code to repository

3. **Add More Features**
   - Implement unit conversion (°C ↔ °F)
   - Add dark mode theme
   - Store favorite locations using localStorage
   - Add weather alerts from API

4. **Enhance UI**
   - Add weather animations (rain, snow, clouds)
   - Improve mobile responsiveness
   - Add loading skeletons
   - Implement PWA features

5. **Optimize Performance**
   - Add caching for API responses
   - Implement service worker
   - Optimize images and assets

## 📦 Deployment Status

- **Local Development**: ✅ Active
- **GitHub**: ✅ Deployed - https://github.com/mohammadshazil2024-jpg/Weather-app
- **Cloudflare Pages**: ❌ Not deployed yet
- **Last Updated**: 2026-02-04

## 🔧 Technologies Used

- **Backend**: Hono v4.11.7 (Lightweight web framework)
- **Runtime**: Cloudflare Workers (Edge computing)
- **Frontend**: Vanilla JavaScript with Axios
- **Styling**: TailwindCSS (via CDN)
- **Icons**: Font Awesome
- **API**: Open-Meteo (Free weather API)
- **Build Tool**: Vite
- **Process Manager**: PM2

## 📝 License

This project is open source and available for personal and commercial use.

## 🙏 Acknowledgments

- Weather data provided by [Open-Meteo](https://open-meteo.com/)
- Icons from [Font Awesome](https://fontawesome.com/)
- Styling with [TailwindCSS](https://tailwindcss.com/)
