export const BASE_URL = import.meta.env.VITE_API_BASE_URL || `${import.meta.env.BASE_URL}api`;

const _logoFallback = () => {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : base + '/'}logo.png`;
};

export const getImageUrl = (imageId) => {
  if (!imageId) return _logoFallback();
  return `${BASE_URL}/images/${imageId}`;
};

// Chemical structure PNGs are proxied through our own backend (with caching
// and request throttling) instead of hitting PubChem's rate-limited PUG-REST
// API directly from every client.
export const getStructureImageUrl = (pubchemId) => {
  if (!pubchemId) return _logoFallback();
  return `${BASE_URL}/structure/${pubchemId}`;
};

export const apiClient = {
  async request(endpoint, options = {}) {
    const base = BASE_URL.startsWith('http') ? BASE_URL : `${window.location.origin}${BASE_URL}`;
    const url = new URL(`${base}${endpoint}`);

    if (options.params && typeof options.params === 'object') {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, value);
        }
      });
    }
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    const config = {
      ...options,
      headers
    };
    
    if (options.signal) {
      config.signal = options.signal;
    }

    delete config.params;

    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url.toString(), config);
      
      // If HTTP error response (e.g. 500, 501, 404)
      if (!response.ok) {
        let errorMessage = `HTTP error! Status: ${response.status}`;
        try {
          const errBody = await response.json();
          errorMessage = errBody.error || errorMessage;
        } catch (_) {
          // If body is not JSON, ignore
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      // The BFF proxy normalizeResponse middleware returns { success, data, error }
      if (result && (result.success === false || result.success === 'false')) {
        throw new Error(result.error || 'Server request failed');
      }

      return result.data;
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error(`API client request error on ${endpoint}:`, error.message);
      }
      throw error;
    }
  },

  get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  },

  post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }
};
