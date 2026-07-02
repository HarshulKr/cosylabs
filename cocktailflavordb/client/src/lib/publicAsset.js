/**
 * Resolves a path to a public asset (files in client/public/) relative to
 * Vite's base URL. This handles sub-directory deployments correctly.
 *
 * In development: BASE_URL = '/'        → '/logo.png'
 * In production:  BASE_URL = '/cocktailflavordb/' → '/cocktailflavordb/logo.png'
 *
 * @param {string} path - Path to the asset, e.g. '/logo.png'
 * @returns {string} - Fully resolved URL
 */
export function publicAsset(path) {
  const base = import.meta.env.BASE_URL || '/';
  // Remove leading slash from path to avoid double slashes
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  // Ensure base ends with slash
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${cleanPath}`;
}
