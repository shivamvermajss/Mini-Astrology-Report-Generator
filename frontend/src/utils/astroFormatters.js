const ZODIAC_GLYPHS = {
  aries: '♈',
  taurus: '♉',
  gemini: '♊',
  cancer: '♋',
  leo: '♌',
  virgo: '♍',
  libra: '♎',
  scorpio: '♏',
  sagittarius: '♐',
  capricorn: '♑',
  aquarius: '♒',
  pisces: '♓',
};

export function getZodiacGlyph(sign) {
  if (!sign || typeof sign !== 'string') {
    return '✦';
  }
  return ZODIAC_GLYPHS[sign.trim().toLowerCase()] ?? '✦';
}

export function formatTimezoneOffset(offset) {
  if (typeof offset !== 'number' || !Number.isFinite(offset)) {
    return 'N/A';
  }
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const wholeHours = Math.floor(abs);
  const minutes = Math.round((abs - wholeHours) * 60);
  const minPart = minutes === 0 ? '' : `:${String(minutes).padStart(2, '0')}`;
  return `UTC${sign}${wholeHours}${minPart}`;
}

export function formatDegree(degree) {
  if (typeof degree !== 'number' || !Number.isFinite(degree)) {
    return '—';
  }
  return `${degree.toFixed(2)}°`;
}

export function formatReportDate(isoString) {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function extractApiError(err, fallbackMessage) {
  if (err?.response?.data?.error) {
    return err.response.data.error;
  }
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.';
  }
  if (!err?.response) {
    return 'Unable to reach the server. Please verify the backend is running.';
  }
  return fallbackMessage;
}
