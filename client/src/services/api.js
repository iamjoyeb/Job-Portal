import axios from 'axios';

const DEFAULT_API_BASE_URL = '/api/v1';

function normalizeBaseUrl(value) {
  const baseUrl = (value || DEFAULT_API_BASE_URL).trim() || DEFAULT_API_BASE_URL;
  return baseUrl.replace(/\/+$/, '');
}

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);

export class ApiError extends Error {
  constructor({
    status = null,
    code = 'REQUEST_FAILED',
    message = 'The request could not be completed.',
    details,
    isNetworkError = false,
    isTimeout = false,
    isCancelled = false,
  }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.isTimeout = isTimeout;
    this.isCancelled = isCancelled;
    if (details !== undefined) this.details = details;
  }
}

/**
 * Convert Axios and API-envelope failures into one predictable ApiError shape:
 * { status, code, message, details? } plus transport flags for quiet handling.
 */
export function normalizeApiError(error) {
  if (error instanceof ApiError) return error;

  if (error?.code === 'ERR_CANCELED') {
    return new ApiError({
      code: 'REQUEST_CANCELLED',
      message: 'The request was cancelled.',
      isCancelled: true,
    });
  }

  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return new ApiError({
      code: 'REQUEST_TIMEOUT',
      message: 'The request took too long. Check your connection and try again.',
      isTimeout: true,
    });
  }

  const response = error?.response;

  if (!response) {
    return new ApiError({
      code: 'NETWORK_ERROR',
      message: 'We could not reach JobConnect. Check your connection and try again.',
      isNetworkError: true,
    });
  }

  const status = typeof response.status === 'number' ? response.status : null;
  const envelope = response.data?.error;
  const details = Array.isArray(envelope?.details) ? envelope.details : undefined;

  if (envelope && typeof envelope.code === 'string' && typeof envelope.message === 'string') {
    return new ApiError({
      status,
      code: envelope.code,
      message: envelope.message,
      details,
    });
  }

  if (status !== null && status !== undefined && status >= 500) {
    return new ApiError({
      status,
      code: 'SERVER_ERROR',
      message: 'Something went wrong on our side. Please try again.',
    });
  }

  return new ApiError({
    status,
    code: 'REQUEST_FAILED',
    message: 'The request could not be completed. Please try again.',
    details,
  });
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.delete === 'function') {
      config.headers.delete('Content-Type');
    } else if (config.headers) {
      delete config.headers['Content-Type'];
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
);

export async function fetchHealth() {
  const response = await api.get('/health');
  return response.data.data;
}

export default api;
