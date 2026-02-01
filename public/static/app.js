// Weather App Frontend Logic

let searchTimeout;
let currentWeatherData = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  // Load default city (New York)
  loadWeather('New York');
});

function setupEventListeners() {
  const searchInput = document.getElementById('citySearch');
  const currentLocationBtn = document.getElementById('currentLocationBtn');
  
  // Search input with debounce
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    
    if (query.length < 2) {
      hideSearchResults();
      return;
    }
    
    searchTimeout = setTimeout(() => {
      searchCities(query);
    }, 300);
  });
  
  // Close search results when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#citySearch') && !e.target.closest('#searchResults')) {
      hideSearchResults();
    }
  });
  
  // Current location button
  currentLocationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
      showLoading();
      navigator.geolocation.getCurrentPosition(
        (position) => {
          loadWeatherByCoords(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          showError('Unable to get your location. Please search for a city.');
          hideLoading();
        }
      );
    } else {
      showError('Geolocation is not supported by your browser.');
    }
  });
}

async function searchCities(query) {
  try {
    const response = await axios.get(`/api/search?q=${encodeURIComponent(query)}`);
    displaySearchResults(response.data.results);
  } catch (error) {
    console.error('Search error:', error);
  }
}

function displaySearchResults(cities) {
  const resultsDiv = document.getElementById('searchResults');
  
  if (!cities || cities.length === 0) {
    hideSearchResults();
    return;
  }
  
  resultsDiv.innerHTML = cities.map(city => `
    <div class="search-result px-6 py-3 cursor-pointer border-b border-gray-100 last:border-b-0"
         onclick="selectCity('${city.name}', ${city.latitude}, ${city.longitude})">
      <div class="font-semibold text-gray-800">${city.name}</div>
      <div class="text-sm text-gray-600">${city.admin1 ? city.admin1 + ', ' : ''}${city.country}</div>
    </div>
  `).join('');
  
  resultsDiv.classList.remove('hidden');
}

function hideSearchResults() {
  document.getElementById('searchResults').classList.add('hidden');
}

function selectCity(cityName, lat, lon) {
  document.getElementById('citySearch').value = cityName;
  hideSearchResults();
  loadWeatherByCoords(lat, lon);
}

async function loadWeather(city) {
  showLoading();
  hideError();
  
  try {
    const response = await axios.get(`/api/weather?city=${encodeURIComponent(city)}`);
    currentWeatherData = response.data;
    displayWeather(response.data);
  } catch (error) {
    showError(error.response?.data?.error || 'Failed to load weather data');
  } finally {
    hideLoading();
  }
}

async function loadWeatherByCoords(lat, lon) {
  showLoading();
  hideError();
  
  try {
    const response = await axios.get(`/api/weather?lat=${lat}&lon=${lon}`);
    currentWeatherData = response.data;
    displayWeather(response.data);
  } catch (error) {
    showError(error.response?.data?.error || 'Failed to load weather data');
  } finally {
    hideLoading();
  }
}

function displayWeather(data) {
  // Update location and time
  document.getElementById('locationName').textContent = data.location;
  document.getElementById('currentTime').textContent = new Date(data.current.time).toLocaleString();
  
  // Update current weather
  document.getElementById('weatherIcon').textContent = data.current.icon;
  document.getElementById('temperature').textContent = `${Math.round(data.current.temperature)}°${data.units.temperature}`;
  document.getElementById('weatherDescription').textContent = data.current.description;
  document.getElementById('feelsLike').textContent = `${Math.round(data.current.feelsLike)}°${data.units.temperature}`;
  document.getElementById('humidity').textContent = `${data.current.humidity}%`;
  document.getElementById('windSpeed').textContent = `${Math.round(data.current.windSpeed)} ${data.units.windSpeed}`;
  document.getElementById('precipitation').textContent = `${data.current.precipitation} ${data.units.precipitation}`;
  document.getElementById('windDirection').textContent = `${Math.round(data.current.windDirection)}°`;
  
  // Display hourly forecast
  displayHourlyForecast(data.hourly, data.units);
  
  // Display daily forecast
  displayDailyForecast(data.daily, data.units);
  
  // Show weather display
  document.getElementById('weatherDisplay').classList.remove('hidden');
}

function displayHourlyForecast(hourly, units) {
  const container = document.getElementById('hourlyForecast').querySelector('.flex');
  
  container.innerHTML = hourly.time.map((time, index) => {
    const hour = new Date(time).getHours();
    const temp = Math.round(hourly.temperature[index]);
    const precip = hourly.precipitation[index];
    const weatherCode = hourly.weatherCode[index];
    const icon = getWeatherIcon(weatherCode);
    
    return `
      <div class="hourly-card min-w-[100px] p-4 rounded-xl text-center bg-gradient-to-br from-indigo-50 to-purple-50">
        <div class="text-sm font-semibold text-gray-700 mb-2">
          ${hour === 0 ? '12 AM' : hour < 12 ? hour + ' AM' : hour === 12 ? '12 PM' : (hour - 12) + ' PM'}
        </div>
        <div class="text-3xl mb-2">${icon}</div>
        <div class="text-xl font-bold text-gray-800">${temp}°</div>
        <div class="text-xs text-gray-600 mt-1">
          <i class="fas fa-droplet text-blue-500"></i> ${precip}%
        </div>
      </div>
    `;
  }).join('');
}

function displayDailyForecast(daily, units) {
  const container = document.getElementById('dailyForecast');
  
  container.innerHTML = daily.time.map((date, index) => {
    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
    const maxTemp = Math.round(daily.maxTemp[index]);
    const minTemp = Math.round(daily.minTemp[index]);
    const precipProb = daily.precipitationProb[index];
    const weatherCode = daily.weatherCode[index];
    const icon = getWeatherIcon(weatherCode);
    
    return `
      <div class="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-4 text-center">
        <div class="font-bold text-gray-700 mb-2">${dayName}</div>
        <div class="text-4xl mb-2">${icon}</div>
        <div class="flex justify-center gap-2 mb-2">
          <span class="font-bold text-gray-800">${maxTemp}°</span>
          <span class="text-gray-500">${minTemp}°</span>
        </div>
        <div class="text-xs text-gray-600">
          <i class="fas fa-droplet text-blue-500"></i> ${precipProb || 0}%
        </div>
      </div>
    `;
  }).join('');
}

function getWeatherIcon(code) {
  const weatherIcons = {
    0: '☀️',
    1: '🌤️',
    2: '⛅',
    3: '☁️',
    45: '🌫️',
    48: '🌫️',
    51: '🌦️',
    53: '🌦️',
    55: '🌧️',
    61: '🌧️',
    63: '🌧️',
    65: '⛈️',
    71: '🌨️',
    73: '❄️',
    75: '❄️',
    77: '🌨️',
    80: '🌦️',
    81: '🌧️',
    82: '⛈️',
    85: '🌨️',
    86: '❄️',
    95: '⛈️',
    96: '⛈️',
    99: '⛈️'
  };
  return weatherIcons[code] || '🌡️';
}

function showLoading() {
  document.getElementById('loading').classList.remove('hidden');
  document.getElementById('weatherDisplay').classList.add('hidden');
}

function hideLoading() {
  document.getElementById('loading').classList.add('hidden');
}

function showError(message) {
  document.getElementById('errorMessage').textContent = message;
  document.getElementById('error').classList.remove('hidden');
}

function hideError() {
  document.getElementById('error').classList.add('hidden');
}
