import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { API_BASE_URL } from "@/config/api";
import { handleError } from "@/lib/error-handler";
import { clearAuthSession } from "@/lib/auth-session";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor для добавления токена
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem("access_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor для обработки ошибок и refresh token
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    // Autocomplete cancels superseded requests as the student keeps typing.
    if (axios.isCancel(error)) return Promise.reject(error);

    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if ((error.response?.data as { code?: string } | undefined)?.code === "SESSION_REVOKED") {
      clearAuthSession();
      window.location.href = `${import.meta.env.BASE_URL}login`;
      return Promise.reject(error);
    }

    // Если 401 и это не повторный запрос и не запрос на login/refresh
    if (
      error.response?.status === 401 &&
      originalRequest && !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login") &&
      !originalRequest.url?.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem("refresh_token");
      if (refreshToken) {
        try {
          const response = await axios.post(
            `${API_BASE_URL}/auth/refresh`,
            {},
            {
              headers: {
                Authorization: `Bearer ${refreshToken}`,
              },
            }
          );

          const { access_token } = response.data;
          // Ignore a refresh response from a session that was deleted or replaced.
          if (localStorage.getItem("refresh_token") !== refreshToken) return Promise.reject(error);
          localStorage.setItem("access_token", access_token);

          originalRequest.headers.Authorization = `Bearer ${access_token}`;
          return apiClient(originalRequest);
        } catch (refreshError) {
          // Refresh failed - очищаем токены
          handleError(refreshError, "apiClient.refreshToken");
          if (localStorage.getItem("refresh_token") === refreshToken) {
            clearAuthSession();
            window.location.href = `${import.meta.env.BASE_URL}login`;
          }
        }
      } else {
        // Нет refresh token - редирект на логин
        clearAuthSession();
        window.location.href = `${import.meta.env.BASE_URL}login`;
      }
    }

    // Обработка других ошибок
    if (error.response) {
      // Сервер вернул ошибку
      const status = error.response.status;
      if (status >= 500) {
        handleError(error, "apiClient.serverError");
      } else if (status === 404) {
        handleError(error, "apiClient.notFound");
      }
    } else if (error.request) {
      // Запрос отправлен, но ответа нет
      handleError(error, "apiClient.networkError");
    } else {
      // Ошибка при настройке запроса
      handleError(error, "apiClient.requestError");
    }

    return Promise.reject(error);
  }
);
