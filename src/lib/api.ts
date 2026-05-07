/**
 * API utility for making authenticated requests to the Django backend
 * Automatically adds Authorization headers with Bearer token
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface APIResponse<T = any> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

/**
 * Get the auth token from localStorage
 */
function getAuthToken(): string | null {
  return localStorage.getItem('auth_token');
}

/**
 * Build headers object with authentication
 */
function buildHeaders(
  headers: Record<string, string> = {},
  includeAuth = true
): Record<string, string> {
  const finalHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (includeAuth) {
    const token = getAuthToken();
    if (token) {
      finalHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  return finalHeaders;
}

/**
 * Make an authenticated API request
 */
export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit & { includeAuth?: boolean } = {}
): Promise<APIResponse<T>> {
  const { includeAuth = true, ...fetchOptions } = options;
  
  const url = endpoint.startsWith('http') 
    ? endpoint 
    : `${API_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers: buildHeaders(
        fetchOptions.headers as Record<string, string>,
        includeAuth
      ),
    });

    // Log for debugging
    console.log(`[API] ${fetchOptions.method || 'GET'} ${endpoint} - Status: ${response.status}`);

    if (!response.ok) {
      const text = await response.text();
      let error: string;
      try {
        const json = JSON.parse(text);
        error = json.detail || json.error || `HTTP ${response.status}`;
      } catch {
        error = text || `HTTP ${response.status}`;
      }

      // Log auth failures
      if (response.status === 401) {
        console.warn('[API] Unauthorized - token may be invalid or expired');
      }

      return {
        ok: false,
        status: response.status,
        error,
      };
    }

    const data = await response.json();
    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (error) {
    console.error(`[API] Request failed: ${endpoint}`, error);
    return {
      ok: false,
      status: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * GET request
 */
export function apiGet<T = any>(
  endpoint: string,
  options?: Omit<RequestInit, 'method'>
): Promise<APIResponse<T>> {
  return apiRequest<T>(endpoint, { ...options, method: 'GET' });
}

/**
 * POST request
 */
export function apiPost<T = any>(
  endpoint: string,
  body?: any,
  options?: Omit<RequestInit, 'method' | 'body'>
): Promise<APIResponse<T>> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Clear auth state (used on logout)
 */
export function clearAuth(): void {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_user');
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return !!getAuthToken();
}
