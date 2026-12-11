// ---------- Elements ----------
const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const locationButton = document.getElementById('locationButton');
const celsiusButton = document.getElementById('celsiusButton');
const fahrenheitButton = document.getElementById('fahrenheitButton');
const statusEl = document.getElementById('status');

const currentSection = document.getElementById('currentSection');
const forecastSection = document.getElementById('forecastSection');
const placeName = document.getElementById('placeName');
const iconEl = document.getElementById('icon');
const tempEl = document.getElementById('temp');
const descriptionEl = document.getElementById('description');
const feelsLikeEl = document.getElementById('feelsLike');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const forecastList = document.getElementById('forecastList');

// ---------- Weather codes -> text and emoji ----------
const WEATHER_CODES = {
  0: ['Clear sky', '☀️'],
  1: ['Mainly clear', '🌤️'],
  2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Freezing fog', '🌫️'],
  51: ['Light drizzle', '🌦️'],
  53: ['Drizzle', '🌦️'],
  55: ['Heavy drizzle', '🌦️'],
  56: ['Freezing drizzle', '🌧️'],
  57: ['Heavy freezing drizzle', '🌧️'],
  61: ['Light rain', '🌧️'],
  63: ['Rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  66: ['Freezing rain', '🌧️'],
  67: ['Heavy freezing rain', '🌧️'],
  71: ['Light snow', '🌨️'],
  73: ['Snow', '🌨️'],
  75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '❄️'],
  80: ['Light rain showers', '🌦️'],
  81: ['Rain showers', '🌧️'],
  82: ['Violent rain showers', '⛈️'],
  85: ['Light snow showers', '🌨️'],
  86: ['Heavy snow showers', '❄️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm with hail', '⛈️'],
  99: ['Thunderstorm with heavy hail', '⛈️']
};

function describeWeather(code) {
  return WEATHER_CODES[code] || ['Unknown', '🌡️'];
}

// ---------- State (saved in the browser) ----------
let unit = localStorage.getItem('weatherUnit') === 'fahrenheit' ? 'fahrenheit' : 'celsius';
let currentPlace = null;

function getSavedPlace() {
  try {
    return JSON.parse(localStorage.getItem('weatherPlace'));
  } catch (error) {
    return null;
  }
}

// ---------- Small helpers ----------
function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
  statusEl.hidden = !message;
}

function friendlyError(error) {
  // fetch() throws a TypeError when there is no internet connection
  if (error instanceof TypeError) {
    return 'Could not connect. Check your internet and try again.';
  }
  return error.message || 'Something went wrong. Please try again.';
}

function updateUnitButtons() {
  celsiusButton.classList.toggle('active', unit === 'celsius');
  fahrenheitButton.classList.toggle('active', unit === 'fahrenheit');
  celsiusButton.setAttribute('aria-pressed', String(unit === 'celsius'));
  fahrenheitButton.setAttribute('aria-pressed', String(unit === 'fahrenheit'));
}

// ---------- API calls (Open-Meteo, no API key needed) ----------
async function fetchPlace(city) {
  const url =
    'https://geocoding-api.open-meteo.com/v1/search?name=' +
    encodeURIComponent(city) +
    '&count=1&language=en&format=json';

  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not search for that city.');

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('No city found for "' + city + '". Check the spelling.');
  }

  const result = data.results[0];
  const parts = [result.name, result.admin1, result.country].filter(Boolean);
  const uniqueParts = parts.filter((part, index) => parts.indexOf(part) === index);

  return {
    name: uniqueParts.join(', '),
    latitude: result.latitude,
    longitude: result.longitude
  };
}

async function fetchWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    temperature_unit: unit,
    wind_speed_unit: 'kmh',
    timezone: 'auto',
    forecast_days: 6
  });

  const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params);
  if (!response.ok) throw new Error('Could not load the weather. Please try again.');

  return response.json();
}

// ---------- Show the weather on the page ----------
function renderWeather(place, data) {
  const current = data.current;
  const units = data.current_units;
  const [label, icon] = describeWeather(current.weather_code);

  placeName.textContent = place.name;
  iconEl.textContent = icon;
  tempEl.textContent = Math.round(current.temperature_2m) + units.temperature_2m;
  descriptionEl.textContent = label;
  feelsLikeEl.textContent = Math.round(current.apparent_temperature) + units.apparent_temperature;
  humidityEl.textContent = current.relative_humidity_2m + units.relative_humidity_2m;
  windEl.textContent = Math.round(current.wind_speed_10m) + ' ' + units.wind_speed_10m;

  // Forecast: skip index 0 (today) and show the next 5 days
  const daily = data.daily;
  forecastList.textContent = '';

  for (let i = 1; i < daily.time.length; i++) {
    const [dayLabel, dayIcon] = describeWeather(daily.weather_code[i]);

    const card = document.createElement('div');
    card.className = 'day';

    const name = document.createElement('span');
    name.className = 'day-name';
    name.textContent = new Date(daily.time[i] + 'T00:00').toLocaleDateString('en-US', {
      weekday: 'short'
    });

    const dayIconEl = document.createElement('span');
    dayIconEl.className = 'day-icon';
    dayIconEl.textContent = dayIcon;
    dayIconEl.title = dayLabel;

    const high = document.createElement('span');
    high.className = 'day-high';
    high.textContent = Math.round(daily.temperature_2m_max[i]) + '°';

    const low = document.createElement('span');
    low.className = 'day-low';
    low.textContent = Math.round(daily.temperature_2m_min[i]) + '°';

    card.append(name, dayIconEl, high, low);
    forecastList.appendChild(card);
  }

  currentSection.hidden = false;
  forecastSection.hidden = false;
}

async function loadWeather(place) {
  setStatus('Loading weather...');
  currentSection.hidden = true;
  forecastSection.hidden = true;

  try {
    const data = await fetchWeather(place);
    currentPlace = place;
    localStorage.setItem('weatherPlace', JSON.stringify(place));
    renderWeather(place, data);
    setStatus('');
  } catch (error) {
    setStatus(friendlyError(error), true);
  }
}

// ---------- Events ----------
searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  setStatus('Searching...');
  try {
    const place = await fetchPlace(city);
    await loadWeather(place);
  } catch (error) {
    currentSection.hidden = true;
    forecastSection.hidden = true;
    setStatus(friendlyError(error), true);
  }
});

locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    setStatus('Your browser does not support location.', true);
    return;
  }

  setStatus('Getting your location...');
  navigator.geolocation.getCurrentPosition(
    (position) => {
      loadWeather({
        name: 'Your location',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      });
    },
    () => {
      setStatus('Could not get your location. Allow location access or search for a city.', true);
    }
  );
});

function setUnit(newUnit) {
  if (unit === newUnit) return;
  unit = newUnit;
  localStorage.setItem('weatherUnit', unit);
  updateUnitButtons();
  if (currentPlace) loadWeather(currentPlace);
}

celsiusButton.addEventListener('click', () => setUnit('celsius'));
fahrenheitButton.addEventListener('click', () => setUnit('fahrenheit'));

// ---------- Start ----------
updateUnitButtons();

const savedPlace = getSavedPlace();
if (savedPlace && savedPlace.latitude != null && savedPlace.longitude != null) {
  loadWeather(savedPlace);
}