import type { ApiErrorBody } from '@event-booking/contracts';
import axios, { isAxiosError } from 'axios';
import { session } from './session';

/** A failed API call, carrying the API's error code, message and details. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const NETWORK_MESSAGE = "We couldn't reach the server. Check your connection and try again.";

/** Normalises anything thrown by an API call into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isAxiosError<ApiErrorBody>(error) && error.response) {
    const body = error.response.data?.error;
    return new ApiError(
      error.response.status,
      body?.code ?? 'UNKNOWN_ERROR',
      body?.message ?? 'Something went wrong. Please try again.',
      body?.details ?? {},
    );
  }
  return new ApiError(0, 'NETWORK_ERROR', NETWORK_MESSAGE);
}

/** In development VITE_API_URL is empty and Vite proxies /api to the local API. */
export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api`,
  timeout: 20_000,
});

api.interceptors.request.use((config) => {
  const token = session.get()?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error: unknown) => {
  const apiError = toApiError(error);
  // A 401 on a signed-in request means the token expired or was revoked; a failed login is not.
  if (apiError.status === 401 && session.get()) session.clear('expired');
  return Promise.reject(apiError);
});
