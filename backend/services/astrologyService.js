import axios from 'axios';

const PRIMARY_PLANETS_URL = 'https://json.freeastrologyapi.com/planets';
const FALLBACK_WESTERN_PLANETS_URL = 'https://json.freeastrologyapi.com/western/planets';

const ZODIAC_SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

function parseDateOfBirth(dateOfBirth) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth.trim());
  if (!match) {
    const error = new Error('Date of birth must be in YYYY-MM-DD format.');
    error.statusCode = 400;
    throw error;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const date = Number(match[3]);

  const utcDate = new Date(Date.UTC(year, month - 1, date));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== date
  ) {
    const error = new Error('Date of birth is not a valid calendar date.');
    error.statusCode = 400;
    throw error;
  }

  return { year, month, date };
}

function parseTimeOfBirth(timeOfBirth) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeOfBirth.trim());
  if (!match) {
    const error = new Error('Time of birth must be in HH:MM (24-hour) format.');
    error.statusCode = 400;
    throw error;
  }

  return {
    hours: Number(match[1]),
    minutes: Number(match[2]),
    seconds: 0,
  };
}

function resolveSign(entry) {
  const directSign =
    entry.sign ??
    entry.zodiac_sign_name ??
    entry.zodiac_sign?.name?.en ??
    (typeof entry.zodiac_sign?.name === 'string' ? entry.zodiac_sign.name : null);

  if (typeof directSign === 'string' && directSign.trim()) {
    return directSign.trim();
  }

  const signNumber = Number(entry.current_sign ?? entry.zodiac_sign?.number);
  if (Number.isInteger(signNumber) && signNumber >= 1 && signNumber <= 12) {
    return ZODIAC_SIGNS[signNumber - 1];
  }

  const fullDegree = Number(entry.fullDegree ?? entry.full_degree);
  if (Number.isFinite(fullDegree)) {
    const normalized = ((fullDegree % 360) + 360) % 360;
    return ZODIAC_SIGNS[Math.floor(normalized / 30)];
  }

  return null;
}

function resolveDegree(entry) {
  const norm = entry.normDegree ?? entry.norm_degree ?? entry.degree;
  if (norm !== undefined && norm !== null && Number.isFinite(Number(norm))) {
    return Number(Number(norm).toFixed(2));
  }

  const full = entry.fullDegree ?? entry.full_degree;
  if (full !== undefined && full !== null && Number.isFinite(Number(full))) {
    const normalized = ((Number(full) % 360) + 360) % 360;
    return Number((normalized % 30).toFixed(2));
  }

  return null;
}

function resolveHouse(entry) {
  const rawHouse = entry.house ?? entry.house_number ?? entry.houseNumber;
  if (rawHouse !== undefined && rawHouse !== null && rawHouse !== '' && Number.isFinite(Number(rawHouse))) {
    return Number(rawHouse);
  }
  return null;
}

function resolveRetrograde(entry) {
  const raw = entry.isRetro ?? entry.is_retrograde ?? entry.isRetrograde;
  if (typeof raw === 'boolean') {
    return raw;
  }
  if (typeof raw === 'string') {
    return raw.trim().toLowerCase() === 'true';
  }
  return false;
}

function resolvePlanetName(entry, fallbackKey) {
  if (typeof entry.name === 'string' && entry.name.trim()) {
    return entry.name.trim();
  }
  if (typeof entry.planet?.en === 'string' && entry.planet.en.trim()) {
    return entry.planet.en.trim();
  }
  if (typeof entry.planet === 'string' && entry.planet.trim()) {
    return entry.planet.trim();
  }
  if (typeof fallbackKey === 'string' && !/^\d+$/.test(fallbackKey)) {
    return fallbackKey.trim();
  }
  return null;
}

function normalizePlanetaryPositions(rawResponse) {
  const output = rawResponse?.output ?? rawResponse;
  const entries = [];

  if (Array.isArray(output)) {
    const looksLikeDirectItems = output.some(
      (item) => item && typeof item === 'object' && ('name' in item || 'planet' in item)
    );

    if (looksLikeDirectItems) {
      for (const item of output) {
        if (item && typeof item === 'object') {
          entries.push([null, item]);
        }
      }
    } else if (output.length > 0 && output[0] && typeof output[0] === 'object') {
      // FreeAstrologyAPI /planets frequently returns [indexedMap, namedMap].
      for (const [key, val] of Object.entries(output[0])) {
        if (val && typeof val === 'object') {
          entries.push([key, val]);
        }
      }
    }
  } else if (output && typeof output === 'object') {
    for (const [key, val] of Object.entries(output)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        entries.push([key, val]);
      }
    }
  }

  const seen = new Set();
  const positions = [];

  for (const [fallbackKey, item] of entries) {
    const planet = resolvePlanetName(item, fallbackKey);
    if (!planet) {
      continue;
    }

    const sign = resolveSign(item);
    const degree = resolveDegree(item);
    // Ignore non-planetary metadata blocks (e.g., "debug", "ayanamsa") that lack sign/degree.
    if (sign === null && degree === null) {
      continue;
    }

    const dedupeKey = planet.toLowerCase();
    if (seen.has(dedupeKey)) {
      continue;
    }
    seen.add(dedupeKey);

    positions.push({
      planet,
      sign,
      degree,
      house: resolveHouse(item),
      isRetrograde: resolveRetrograde(item),
    });
  }

  return positions;
}

function buildSummary(planetaryPositions) {
  const findSign = (pattern) =>
    planetaryPositions.find((p) => pattern.test(p.planet))?.sign ?? null;

  return {
    ascendant: findSign(/^(ascendant|lagna)$/i),
    sunSign: findSign(/^sun$/i),
    moonSign: findSign(/^moon$/i),
  };
}

async function fetchFromEndpoint(url, payload, apiKey) {
  const response = await axios.post(url, payload, {
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    timeout: 12000,
  });

  const positions = normalizePlanetaryPositions(response.data);
  if (positions.length === 0) {
    const structureError = new Error(`Astrology API returned an unexpected or empty structure from ${url}.`);
    structureError.statusCode = 502;
    throw structureError;
  }

  return positions;
}

function mapApiError(err) {
  if (err.statusCode) {
    return err;
  }

  const status = err.response?.status;
  if (status === 401 || status === 403) {
    const authError = new Error('Astrology API authentication failed. Please verify ASTROLOGY_API_KEY.');
    authError.statusCode = 502;
    return authError;
  }
  if (status === 429) {
    const rateError = new Error('Astrology API rate limit reached. Please try again shortly.');
    rateError.statusCode = 503;
    return rateError;
  }
  if (status === 400 || status === 422) {
    const detail = err.response?.data?.message || err.response?.data?.error || 'Invalid birth parameters.';
    const badReqError = new Error(`Astrology API rejected birth details: ${detail}`);
    badReqError.statusCode = 400;
    return badReqError;
  }
  if (err.code === 'ECONNABORTED') {
    const timeoutError = new Error('Astrology API request timed out. Please try again.');
    timeoutError.statusCode = 504;
    return timeoutError;
  }

  const upstreamError = new Error('Failed to fetch planetary positions from Astrology API.');
  upstreamError.statusCode = 502;
  return upstreamError;
}

/**
 * Generates a formatted astrology report for validated birth details and resolved coordinates.
 */
export async function generateAstrologyReport({
  fullName,
  dateOfBirth,
  timeOfBirth,
  placeOfBirth,
  location,
}) {
  const apiKey = process.env.ASTROLOGY_API_KEY;
  if (!apiKey) {
    const configError = new Error('ASTROLOGY_API_KEY is not configured on the server.');
    configError.statusCode = 500;
    throw configError;
  }

  const { year, month, date } = parseDateOfBirth(dateOfBirth);
  const { hours, minutes, seconds } = parseTimeOfBirth(timeOfBirth);

  const basePayload = {
    year,
    month,
    date,
    hours,
    minutes,
    seconds,
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
    settings: {
      observation_point: 'topocentric',
      ayanamsa: 'lahiri',
    },
  };

  let planetaryPositions;
  let endpointUsed = PRIMARY_PLANETS_URL;

  try {
    planetaryPositions = await fetchFromEndpoint(PRIMARY_PLANETS_URL, basePayload, apiKey);
  } catch (primaryErr) {
    const primaryStatus = primaryErr.response?.status;
    // Do not retry fallback on invalid credentials or invalid birth data.
    if (primaryStatus === 401 || primaryStatus === 403 || primaryStatus === 400 || primaryStatus === 422 || primaryErr.statusCode === 400) {
      throw mapApiError(primaryErr);
    }

    try {
      endpointUsed = FALLBACK_WESTERN_PLANETS_URL;
      const fallbackPayload = {
        ...basePayload,
        settings: {
          observation_point: 'topocentric',
          ayanamsa: 'tropical',
        },
      };
      planetaryPositions = await fetchFromEndpoint(FALLBACK_WESTERN_PLANETS_URL, fallbackPayload, apiKey);
    } catch (fallbackErr) {
      throw mapApiError(fallbackErr);
    }
  }

  return {
    userDetails: {
      fullName: fullName.trim(),
      dateOfBirth: dateOfBirth.trim(),
      timeOfBirth: timeOfBirth.trim(),
      placeOfBirth: placeOfBirth.trim(),
      resolvedLocation: location.displayName,
      latitude: location.latitude,
      longitude: location.longitude,
      timezone: location.timezone,
    },
    summary: buildSummary(planetaryPositions),
    planetaryPositions,
    rawApiMeta: {
      endpointUsed,
      status: 'success',
    },
  };
}
