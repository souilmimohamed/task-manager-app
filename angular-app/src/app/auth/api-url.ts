const apiOrigin = window.location.port === '4200'
  ? `${window.location.protocol}//${window.location.hostname}:5000`
  : window.location.origin;

export const API_BASE_URL = `${apiOrigin}/api`;
