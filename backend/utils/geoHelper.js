import axios from 'axios';

const OPEN_METEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const REQUEST_TIMEOUT_MS = 6000;

const COMMON_INDIAN_CITIES = {
  'new delhi': { latitude: 28.6139, longitude: 77.209, displayName: 'New Delhi, Delhi, India' },
  delhi: { latitude: 28.7041, longitude: 77.1025, displayName: 'Delhi, India' },
  mumbai: { latitude: 19.076, longitude: 72.8777, displayName: 'Mumbai, Maharashtra, India' },
  bengaluru: { latitude: 12.9716, longitude: 77.5946, displayName: 'Bengaluru, Karnataka, India' },
  bangalore: { latitude: 12.9716, longitude: 77.5946, displayName: 'Bengaluru, Karnataka, India' },
  kolkata: { latitude: 22.5726, longitude: 88.3639, displayName: 'Kolkata, West Bengal, India' },
  chennai: { latitude: 13.0827, longitude: 80.2707, displayName: 'Chennai, Tamil Nadu, India' },
  hyderabad: { latitude: 17.385, longitude: 78.4867, displayName: 'Hyderabad, Telangana, India' },
  pune: { latitude: 18.5204, longitude: 73.8567, displayName: 'Pune, Maharashtra, India' },
  varanasi: { latitude: 25.3176, longitude: 82.9739, displayName: 'Varanasi, Uttar Pradesh, India' },
  lucknow: { latitude: 26.8467, longitude: 80.9462, displayName: 'Lucknow, Uttar Pradesh, India' },
  jaipur: { latitude: 26.9124, longitude: 75.7873, displayName: 'Jaipur, Rajasthan, India' },
  ahmedabad: { latitude: 23.0225, longitude: 72.5714, displayName: 'Ahmedabad, Gujarat, India' },
  patna: { latitude: 25.5941, longitude: 85.1376, displayName: 'Patna, Bihar, India' },
  bhopal: { latitude: 23.2599, longitude: 77.4126, displayName: 'Bhopal, Madhya Pradesh, India' },
  noida: { latitude: 28.5355, longitude: 77.391, displayName: 'Noida, Uttar Pradesh, India' },
  gurugram: { latitude: 28.4595, longitude: 77.0266, displayName: 'Gurugram, Haryana, India' },
  faridabad: { latitude: 28.4089, longitude: 77.3178, displayName: 'Faridabad, Haryana, India' },
};

const INDIAN_REGION_HINTS = new Set([
  'india',
  'in',
  'delhi',
  'maharashtra',
  'karnataka',
  'west bengal',
  'tamil nadu',
  'telangana',
  'uttar pradesh',
  'rajasthan',
  'gujarat',
  'bihar',
  'madhya pradesh',
  'haryana',
]);

function calculateTimezone(longitude, isIndia) {
  if (isIndia) {
    return 5.5;
  }
  const estimated = Math.round((longitude / 15) * 2) / 2;
  return estimated === 0 ? 0 : estimated;
}

function isIndiaLocation(displayName, latitude, longitude) {
  const nameIndicatesIndia = /\bindia\b/i.test(displayName);
  const neighborsExcluded = /\b(pakistan|nepal|bhutan|bangladesh|sri lanka|china|myanmar|afghanistan)\b/i.test(displayName);
  const coordsInIndiaBox =
    latitude >= 6.5 &&
    latitude <= 37.5 &&
    longitude >= 68.0 &&
    longitude <= 97.5;

  return nameIndicatesIndia || (coordsInIndiaBox && !neighborsExcluded);
}

function pickBestOpenMeteoMatch(results, hintParts) {
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }
  if (hintParts.length === 0) {
    return results[0];
  }

  const normalizedHints = hintParts.map((part) => part.toLowerCase());
  const matched = results.find((item) => {
    const haystack = [item.country, item.country_code, item.admin1, item.admin2]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return normalizedHints.some((hint) => haystack.includes(hint));
  });

  return matched || results[0];
}

function formatOpenMeteoMatch(match, fallbackPlace) {
  const latitude = Number(match?.latitude);
  const longitude = Number(match?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  const displayName =
    [match.name, match.admin1, match.country].filter(Boolean).join(', ') || fallbackPlace;
  const isIndia = match.country_code === 'IN' || match.country === 'India';

  return {
    latitude,
    longitude,
    displayName,
    timezone: calculateTimezone(longitude, isIndia),
  };
}

async function fetchFromOpenMeteo(trimmedPlace) {
  const response = await axios.get(OPEN_METEO_URL, {
    params: {
      name: trimmedPlace,
      count: 1,
      language: 'en',
      format: 'json',
    },
    timeout: REQUEST_TIMEOUT_MS,
  });

  const primaryResults = response.data?.results;
  if (Array.isArray(primaryResults) && primaryResults.length > 0) {
    return formatOpenMeteoMatch(primaryResults[0], trimmedPlace);
  }

  // Open-Meteo expects city names rather than comma-separated "City, Country" strings.
  if (trimmedPlace.includes(',')) {
    const parts = trimmedPlace
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length > 0) {
      const retryResponse = await axios.get(OPEN_METEO_URL, {
        params: {
          name: parts[0],
          count: 5,
          language: 'en',
          format: 'json',
        },
        timeout: REQUEST_TIMEOUT_MS,
      });

      const bestMatch = pickBestOpenMeteoMatch(retryResponse.data?.results, parts.slice(1));
      if (bestMatch) {
        return formatOpenMeteoMatch(bestMatch, trimmedPlace);
      }
    }
  }

  return null;
}

async function fetchFromNominatim(trimmedPlace) {
  const response = await axios.get(NOMINATIM_URL, {
    params: {
      q: trimmedPlace,
      format: 'json',
      limit: 1,
    },
    headers: {
      'User-Agent': 'MiniAstrologyApp/1.0',
      'Accept-Language': 'en',
    },
    timeout: REQUEST_TIMEOUT_MS,
  });

  const results = response.data;
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }

  const match = results[0];
  const latitude = Number(match.lat);
  const longitude = Number(match.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  const displayName =
    typeof match.display_name === 'string' && match.display_name.trim()
      ? match.display_name.trim()
      : trimmedPlace;

  return {
    latitude,
    longitude,
    displayName,
    timezone: calculateTimezone(longitude, isIndiaLocation(displayName, latitude, longitude)),
  };
}

function lookupCommonIndianCity(trimmedPlace) {
  const directKey = trimmedPlace.toLowerCase();
  if (COMMON_INDIAN_CITIES[directKey]) {
    return { ...COMMON_INDIAN_CITIES[directKey], timezone: 5.5 };
  }

  const parts = trimmedPlace
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  if (parts.length > 1 && COMMON_INDIAN_CITIES[parts[0]]) {
    const hintsValidForIndia = parts
      .slice(1)
      .every((hint) => INDIAN_REGION_HINTS.has(hint));
    if (hintsValidForIndia) {
      return { ...COMMON_INDIAN_CITIES[parts[0]], timezone: 5.5 };
    }
  }

  return null;
}

/**
 * Resolves a place name to coordinates and an approximate timezone offset.
 * Uses Open-Meteo as primary, Nominatim as secondary, and a built-in Indian city fallback dictionary.
 */
export async function getCoordinatesFromPlace(place) {
  if (typeof place !== 'string' || !place.trim()) {
    const error = new Error('Place of birth is required.');
    error.statusCode = 400;
    error.field = 'placeOfBirth';
    throw error;
  }

  const trimmedPlace = place.trim();
  let openMeteoFailed = false;
  let nominatimFailed = false;

  try {
    const primaryResult = await fetchFromOpenMeteo(trimmedPlace);
    if (primaryResult) {
      return primaryResult;
    }
  } catch {
    openMeteoFailed = true;
  }

  try {
    const secondaryResult = await fetchFromNominatim(trimmedPlace);
    if (secondaryResult) {
      return secondaryResult;
    }
  } catch {
    nominatimFailed = true;
  }

  const builtInMatch = lookupCommonIndianCity(trimmedPlace);
  if (builtInMatch) {
    return builtInMatch;
  }

  if (openMeteoFailed && nominatimFailed) {
    const serviceError = new Error(
      `Unable to resolve location "${trimmedPlace}" because geocoding services are temporarily unavailable. Please try again.`
    );
    serviceError.statusCode = 503;
    throw serviceError;
  }

  const notFoundError = new Error(
    `Could not resolve location "${trimmedPlace}". Please enter a more specific city or place name.`
  );
  notFoundError.statusCode = 400;
  notFoundError.field = 'placeOfBirth';
  throw notFoundError;
}
