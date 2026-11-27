import { ApiErrorResponse } from '@/types/api';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4050';

export class ApiError extends Error {
  statusCode: number;
  errors?: Array<{ field?: string; message: string }>;

  constructor(res: ApiErrorResponse) {
    super(res.message || 'API request failed');
    this.name = 'ApiError';
    this.statusCode = res.statusCode || 500;
    this.errors = res.errors;
  }
}

let isRefreshing = false;
let refreshSubscribers: Array<(success: boolean) => void> = [];

function onRefreshed(success: boolean) {
  refreshSubscribers.forEach((cb) => cb(success));
  refreshSubscribers = [];
}

/**
 * Typed HTTP Client matching contract:
 * - Credentials "include" (httpOnly cookies)
 * - Automatic 401 retry after POST /auth/refresh
 * - Standardized error handling
 */
export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  isRetry = false,
): Promise<T> {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  // Handle 401 Unauthorized token rotation
  if (response.status === 401 && !isRetry && !endpoint.includes('/auth/login')) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });

        if (refreshRes.ok) {
          isRefreshing = false;
          onRefreshed(true);
          return apiFetch<T>(endpoint, options, true);
        } else {
          isRefreshing = false;
          onRefreshed(false);
          if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
            window.location.href = '/login';
          }
          throw new ApiError({
            statusCode: 401,
            message: 'Session expired. Please log in again.',
          });
        }
      } catch (err) {
        isRefreshing = false;
        onRefreshed(false);
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
        throw err;
      }
    } else {
      // Queue requests while token is refreshing
      return new Promise<T>((resolve, reject) => {
        refreshSubscribers.push((success) => {
          if (success) {
            resolve(apiFetch<T>(endpoint, options, true));
          } else {
            reject(
              new ApiError({
                statusCode: 401,
                message: 'Session expired. Please log in again.',
              }),
            );
          }
        });
      });
    }
  }

  // Handle errors
  if (!response.ok) {
    let errBody: ApiErrorResponse;
    try {
      errBody = await response.json();
    } catch {
      errBody = {
        statusCode: response.status,
        message: response.statusText || 'Unknown server error',
      };
    }
    throw new ApiError(errBody);
  }

  // If response is a file download (e.g. export), return blob/response
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('spreadsheetml')) {
    return (await response.blob()) as unknown as T;
  }

  return response.json();
}
