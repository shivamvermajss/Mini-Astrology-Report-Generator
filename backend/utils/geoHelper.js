import axios from 'axios';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

/**
 * Estimates UTC timezone offset (in hours) from displayName and longitude.
 * Defaults India locations to IST (+5.5) and falls back to 0.5-hour longitude rounding.
 */
function estimateTimezoneOffset(displayName, latitude, longitude) {
  const nameIndicatesIndia = /\bindia\b/i.test(displayName);
  const neighborsExcluded = /\b(pakistan|nepal|bhutan|bangladesh|sri lanka|china|myanmar|afghanistan)\b/i.test(displayName);
  const coordsInIndiaBox =
    latitude >= 6.5 &&
    latitude <= 37.5 &&
    longitude >= 68.0 &&
    longitude <= 97.5;

  if (nameIndicatesIndia || (coordsInIndiaBox && !neighborsExcluded)) {
    return 5.5;
  }

  const estimated = Math.round((longitude / 15) * 2) / 2;
  return estimated === 0 ? 0 : estimated;
}

/**
 * Resolves a place name to coordinates and an approximate timezone offset using OpenStreetMap Nominatim.
 */
export async function getCoordinatesFromPlace(place) {
  if (typeof place !== 'string' || !place.trim()) {
    const error = new Error('Place of birth is required.');
    error.statusCode = 400;
    error.field = 'placeOfBirth';
    throw error;
  }

  const trimmedPlace = place.trim();

  try {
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
      timeout: 8000,
    });

    const results = response.data;
    if (!Array.isArray(results) || results.length === 0) {
      const error = new Error(
        `Could not resolve location "${trimmedPlace}". Please enter a more specific city or place name.`
      );
      error.statusCode = 400;
      error.field = 'placeOfBirth';
      throw error;
    }

    const match = results[0];
    const latitude = Number(match.lat);
    const longitude = Number(match.lon);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      const error = new Error(`Geocoding service returned invalid coordinates for "${trimmedPlace}".`);
      error.statusCode = 502;
      throw error;
    }

    const displayName = typeof match.display_name === 'string' && match.display_name.trim()
      ? match.display_name.trim()
      : trimmedPlace;

    const timezone = estimateTimezoneOffset(displayName, latitude, longitude);

    return {
      latitude,
      longitude,
      displayName,
      timezone,
    };
  } catch (err) {
    if (err.statusCode) {
      throw err;
    }

    if (err.code === 'ECONNABORTED') {
      const timeoutError = new Error('Location lookup timed out while contacting Nominatim. Please try again.');
      timeoutError.statusCode = 504;
      throw timeoutError;
    }

    if (err.response?.status === 429) {
      const rateLimitError = new Error('Location lookup service is temporarily rate-limited. Please try again shortly.');
      rateLimitError.statusCode = 503;
      throw rateLimitError;
    }

    const upstreamError = new Error('Unable to resolve place of birth via geocoding service. Please try again.');
    upstreamError.statusCode = 502;
    throw upstreamError;
  }
}
