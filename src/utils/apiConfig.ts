/**
 * Centralized API & App URL resolution for MR TECH AI.
 * Enables static deployments (GitHub Pages) and embedded widgets on external websites
 * to communicate with a live MR TECH AI backend server (server.ts) without 405 errors.
 */

const STORAGE_KEY = 'mrtech_api_base_url';

function normalizeBaseUrl(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) return '';
  return trimmed.replace(/\/+$/, '');
}

/**
 * Capture ?api=https://... if provided via widget iframe URL or direct link.
 */
if (typeof window !== 'undefined') {
  try {
    const params = new URLSearchParams(window.location.search);
    const queryApi = normalizeBaseUrl(params.get('api'));
    if (queryApi) {
      localStorage.setItem(STORAGE_KEY, queryApi);
    }
  } catch {
    // ignore storage/URL errors in restricted sandboxed iframes
  }
}

export function getApiBaseUrl(): string {
  // 1. User/widget runtime override in localStorage
  if (typeof window !== 'undefined') {
    try {
      const saved = normalizeBaseUrl(localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch {
      // ignore
    }
  }

  // 2. Build-time environment variable (e.g. GitHub Actions VITE_API_BASE_URL)
  const envUrl = normalizeBaseUrl(
    (import.meta as any)?.env?.VITE_API_BASE_URL
  );
  if (envUrl) return envUrl;

  // 3. Default to same-origin relative /api/* (when hosted on Express server.ts)
  return '';
}

export function setApiBaseUrl(url: string): string {
  const normalized = normalizeBaseUrl(url);
  if (typeof window !== 'undefined') {
    try {
      if (normalized) {
        localStorage.setItem(STORAGE_KEY, normalized);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }
  return normalized;
}

export function getApiUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const base = getApiBaseUrl();
  return base ? `${base}${cleanEndpoint}` : cleanEndpoint;
}

/**
 * Returns full base URL of the frontend app including Vite BASE_URL (e.g. /MRTECH-AI-CREATED-BY-RAYYAN on GitHub Pages)
 * with no trailing slash.
 */
export function getAppBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  const basePath = ((import.meta as any)?.env?.BASE_URL || '/').replace(/\/+$/, '');
  const origin = window.location.origin.replace(/\/+$/, '');
  return `${origin}${basePath}`;
}

export function isStaticHostWithoutBackend(): boolean {
  if (typeof window === 'undefined') return false;
  if (getApiBaseUrl()) return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host.endsWith('.github.io') ||
    host.endsWith('.pages.dev') ||
    host.endsWith('.netlify.app') ||
    host.endsWith('.surge.sh')
  );
}
