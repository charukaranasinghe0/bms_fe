import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${accessToken}`,
    };
  }
  return config;
});

/** Use in catch: error.response?.status (404, 401, etc.) and error.response?.data?.message */
export interface ApiErrorPayload {
  message: string;
  statusCode?: number;
  error?: string;
  details?: unknown;
}

export function isApiError(
  err: unknown
): err is AxiosError<ApiErrorPayload> {
  return axios.isAxiosError(err);
}

function getErrorMessage(error: AxiosError<ApiErrorPayload>): string {
  const data = error.response?.data;
  if (data?.message) {
    return typeof data.message === "string" ? data.message : JSON.stringify(data.message);
  }
  if (error.response?.status === 404) return "Resource not found.";
  if (error.response?.status === 401) return "Unauthorized. Please sign in.";
  if (error.response?.status === 403) return "You don't have permission.";
  if (error.response?.status && error.response.status >= 500) {
    return "Server error. Please try again later.";
  }
  return error.message || "An unexpected error occurred.";
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = api
    .post<{ accessToken: string }>("/auth/refresh", {}, { timeout: 3000 })
    .then((res) => {
      const newToken = res.data.accessToken;
      setAccessToken(newToken);
      return newToken;
    })
    .catch(() => {
      setAccessToken(null);
      if (typeof window !== "undefined") {
        window.location.href = "/auth";
      }
      return null;
    })
    .finally(() => {
      isRefreshing = false;
      refreshPromise = null;
    });

  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorPayload>) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const originalRequest = error.config as (InternalAxiosRequestConfig & {
      _retry?: boolean;
    }) | undefined;
    const message = getErrorMessage(error);

    // Centralized handling: you can toast, log, or redirect here
    if (typeof window !== "undefined") {
      // 404: log or show toast
      if (status === 404) {
        console.warn("[API 404]", error.config?.url, message);
        // Optional: dispatch event for UI to show toast
        window.dispatchEvent(
          new CustomEvent("api-error", { detail: { status: 404, message } })
        );
      }
      // 401: often redirect to login
      if (status === 401) {
        console.warn("[API 401]", message);
        window.dispatchEvent(
          new CustomEvent("api-error", { detail: { status: 401, message } })
        );
      }
      // 5xx or other
      if (status && status >= 500) {
        console.error("[API Error]", status, message);
        window.dispatchEvent(
          new CustomEvent("api-error", { detail: { status, message } })
        );
      }
    }

    if (status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();

      if (newToken) {
        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${newToken}`,
        };
        return api(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
