import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// Enable CORS for API routes
app.use('/api/*', cors())

// Serve static files
app.use('/static/*', serveStatic({ root: './public' }))

// Weather API route - uses Open-Meteo (free, no API key required)
app.get('/api/weather', async (c) => {
  const city = c.req.query('city')
  const lat = c.req.query('lat')
  const lon = c.req.query('lon')
  
  if (!city && (!lat || !lon)) {
    return c.json({ error: 'City name or coordinates (lat, lon) required' }, 400)
  }
  
  try {
    let latitude = lat
    let longitude = lon
    let locationName = city
    
    // If city name provided, geocode it first
    if (city && !lat && !lon) {
      const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      const geocodeResponse = await fetch(geocodeUrl)
      const geocodeData = await geocodeResponse.json()
      
      if (!geocodeData.results || geocodeData.results.length === 0) {
        return c.json({ error: 'City not found' }, 404)
      }
      
      latitude = geocodeData.results[0].latitude
      longitude = geocodeData.results[0].longitude
      locationName = geocodeData.results[0].name
      
      if (geocodeData.results[0].admin1) {
        locationName += `, ${geocodeData.results[0].admin1}`
      }
      if (geocodeData.results[0].country) {
        locationName += `, ${geocodeData.results[0].country}`
      }
    }
    
    // Fetch weather data from Open-Meteo API
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto`
    const weatherResponse = await fetch(weatherUrl)
    const weatherData = await weatherResponse.json()
    
    // Get weather description from weather code
    const getWeatherDescription = (code: number) => {
      const weatherCodes: Record<number, { description: string, icon: string }> = {
        0: { description: 'Clear sky', icon: '☀️' },
        1: { description: 'Mainly clear', icon: '🌤️' },
        2: { description: 'Partly cloudy', icon: '⛅' },
        3: { description: 'Overcast', icon: '☁️' },
        45: { description: 'Foggy', icon: '🌫️' },
        48: { description: 'Foggy', icon: '🌫️' },
        51: { description: 'Light drizzle', icon: '🌦️' },
        53: { description: 'Moderate drizzle', icon: '🌦️' },
        55: { description: 'Dense drizzle', icon: '🌧️' },
        61: { description: 'Slight rain', icon: '🌧️' },
        63: { description: 'Moderate rain', icon: '🌧️' },
        65: { description: 'Heavy rain', icon: '⛈️' },
        71: { description: 'Slight snow', icon: '🌨️' },
        73: { description: 'Moderate snow', icon: '❄️' },
        75: { description: 'Heavy snow', icon: '❄️' },
        77: { description: 'Snow grains', icon: '🌨️' },
        80: { description: 'Slight rain showers', icon: '🌦️' },
        81: { description: 'Moderate rain showers', icon: '🌧️' },
        82: { description: 'Violent rain showers', icon: '⛈️' },
        85: { description: 'Slight snow showers', icon: '🌨️' },
        86: { description: 'Heavy snow showers', icon: '❄️' },
        95: { description: 'Thunderstorm', icon: '⛈️' },
        96: { description: 'Thunderstorm with hail', icon: '⛈️' },
        99: { description: 'Thunderstorm with hail', icon: '⛈️' },
      }
      return weatherCodes[code] || { description: 'Unknown', icon: '🌡️' }
    }
    
    const currentWeather = getWeatherDescription(weatherData.current.weather_code)
    
    return c.json({
      location: locationName || `${latitude}, ${longitude}`,
      current: {
        temperature: weatherData.current.temperature_2m,
        feelsLike: weatherData.current.apparent_temperature,
        humidity: weatherData.current.relative_humidity_2m,
        precipitation: weatherData.current.precipitation,
        windSpeed: weatherData.current.wind_speed_10m,
        windDirection: weatherData.current.wind_direction_10m,
        weatherCode: weatherData.current.weather_code,
        description: currentWeather.description,
        icon: currentWeather.icon,
        time: weatherData.current.time
      },
      hourly: {
        time: weatherData.hourly.time.slice(0, 24),
        temperature: weatherData.hourly.temperature_2m.slice(0, 24),
        precipitation: weatherData.hourly.precipitation_probability.slice(0, 24),
        weatherCode: weatherData.hourly.weather_code.slice(0, 24)
      },
      daily: {
        time: weatherData.daily.time,
        maxTemp: weatherData.daily.temperature_2m_max,
        minTemp: weatherData.daily.temperature_2m_min,
        precipitation: weatherData.daily.precipitation_sum,
        precipitationProb: weatherData.daily.precipitation_probability_max,
        weatherCode: weatherData.daily.weather_code
      },
      units: {
        temperature: weatherData.current_units.temperature_2m,
        windSpeed: weatherData.current_units.wind_speed_10m,
        precipitation: weatherData.current_units.precipitation
      }
    })
  } catch (error) {
    console.error('Weather API error:', error)
    return c.json({ error: 'Failed to fetch weather data' }, 500)
  }
})

// Search cities API route
app.get('/api/search', async (c) => {
  const query = c.req.query('q')
  
  if (!query) {
    return c.json({ error: 'Search query required' }, 400)
  }
  
  try {
    const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=en&format=json`
    const response = await fetch(geocodeUrl)
    const data = await response.json()
    
    if (!data.results) {
      return c.json({ results: [] })
    }
    
    const cities = data.results.map((result: any) => ({
      name: result.name,
      country: result.country,
      admin1: result.admin1,
      latitude: result.latitude,
      longitude: result.longitude,
      displayName: `${result.name}${result.admin1 ? ', ' + result.admin1 : ''}${result.country ? ', ' + result.country : ''}`
    }))
    
    return c.json({ results: cities })
  } catch (error) {
    console.error('Search API error:', error)
    return c.json({ error: 'Failed to search cities' }, 500)
  }
})

// Main page
app.get('/', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Real-Time Weather Report</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <style>
            .weather-card {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            }
            .hourly-card {
                background: rgba(255, 255, 255, 0.1);
                backdrop-filter: blur(10px);
            }
            .search-result {
                transition: all 0.2s;
            }
            .search-result:hover {
                background: rgba(102, 126, 234, 0.1);
            }
        </style>
    </head>
    <body class="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
        <div class="container mx-auto px-4 py-8 max-w-6xl">
            <!-- Header -->
            <div class="text-center mb-8">
                <h1 class="text-5xl font-bold text-gray-800 mb-2">
                    <i class="fas fa-cloud-sun text-indigo-600"></i>
                    Weather Report
                </h1>
                <p class="text-gray-600">Real-time weather information powered by Open-Meteo</p>
            </div>

            <!-- Search Section -->
            <div class="bg-white rounded-2xl shadow-xl p-6 mb-8">
                <div class="relative">
                    <input
                        type="text"
                        id="citySearch"
                        placeholder="Search for a city..."
                        class="w-full px-6 py-4 text-lg border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                        autocomplete="off"
                    />
                    <i class="fas fa-search absolute right-6 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                    
                    <!-- Search Results Dropdown -->
                    <div id="searchResults" class="hidden absolute w-full bg-white rounded-xl shadow-lg mt-2 max-h-96 overflow-y-auto z-10 border border-gray-200">
                    </div>
                </div>
                
                <div class="mt-4 flex gap-3">
                    <button
                        id="currentLocationBtn"
                        class="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 transition font-semibold"
                    >
                        <i class="fas fa-location-crosshairs mr-2"></i>
                        Use Current Location
                    </button>
                </div>
            </div>

            <!-- Loading Indicator -->
            <div id="loading" class="hidden text-center py-8">
                <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                <p class="mt-4 text-gray-600">Loading weather data...</p>
            </div>

            <!-- Error Message -->
            <div id="error" class="hidden bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-xl mb-8">
                <i class="fas fa-exclamation-circle mr-2"></i>
                <span id="errorMessage"></span>
            </div>

            <!-- Weather Display -->
            <div id="weatherDisplay" class="hidden">
                <!-- Current Weather Card -->
                <div class="weather-card rounded-2xl shadow-2xl p-8 text-white mb-8">
                    <div class="flex justify-between items-start mb-6">
                        <div>
                            <h2 id="locationName" class="text-3xl font-bold mb-2"></h2>
                            <p id="currentTime" class="text-sm opacity-90"></p>
                        </div>
                        <div class="text-6xl" id="weatherIcon"></div>
                    </div>
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <div class="text-7xl font-bold mb-2" id="temperature"></div>
                            <p class="text-2xl opacity-90 mb-4" id="weatherDescription"></p>
                            <p class="text-lg opacity-80">
                                Feels like <span id="feelsLike" class="font-semibold"></span>
                            </p>
                        </div>
                        
                        <div class="grid grid-cols-2 gap-4">
                            <div class="bg-white bg-opacity-20 rounded-xl p-4">
                                <i class="fas fa-droplet text-2xl mb-2"></i>
                                <p class="text-sm opacity-80">Humidity</p>
                                <p id="humidity" class="text-2xl font-semibold"></p>
                            </div>
                            <div class="bg-white bg-opacity-20 rounded-xl p-4">
                                <i class="fas fa-wind text-2xl mb-2"></i>
                                <p class="text-sm opacity-80">Wind Speed</p>
                                <p id="windSpeed" class="text-2xl font-semibold"></p>
                            </div>
                            <div class="bg-white bg-opacity-20 rounded-xl p-4">
                                <i class="fas fa-cloud-rain text-2xl mb-2"></i>
                                <p class="text-sm opacity-80">Precipitation</p>
                                <p id="precipitation" class="text-2xl font-semibold"></p>
                            </div>
                            <div class="bg-white bg-opacity-20 rounded-xl p-4">
                                <i class="fas fa-compass text-2xl mb-2"></i>
                                <p class="text-sm opacity-80">Wind Direction</p>
                                <p id="windDirection" class="text-2xl font-semibold"></p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 24 Hour Forecast -->
                <div class="bg-white rounded-2xl shadow-xl p-6 mb-8">
                    <h3 class="text-2xl font-bold text-gray-800 mb-4">
                        <i class="fas fa-clock mr-2 text-indigo-600"></i>
                        24-Hour Forecast
                    </h3>
                    <div id="hourlyForecast" class="overflow-x-auto">
                        <div class="flex gap-4 pb-4"></div>
                    </div>
                </div>

                <!-- 7 Day Forecast -->
                <div class="bg-white rounded-2xl shadow-xl p-6">
                    <h3 class="text-2xl font-bold text-gray-800 mb-4">
                        <i class="fas fa-calendar-week mr-2 text-indigo-600"></i>
                        7-Day Forecast
                    </h3>
                    <div id="dailyForecast" class="grid grid-cols-1 md:grid-cols-7 gap-4"></div>
                </div>
            </div>
        </div>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script src="/static/app.js"></script>
    </body>
    </html>
  `)
})

export default app
