/**
 * Утилита для обработки ошибок
 * В production режиме ошибки логируются, но не выводятся в консоль
 */

import { isAxiosError } from "axios";

interface ErrorInfo {
  message: string;
  code?: string;
  status?: number;
}

export function handleError(error: unknown, context?: string): ErrorInfo {
  const errorInfo: ErrorInfo = {
    message: "Произошла ошибка. Пожалуйста, попробуйте позже.",
  };

  if (error instanceof Error) {
    errorInfo.message = error.message;
  } else if (typeof error === "string") {
    errorInfo.message = error;
  } else if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    errorInfo.message = error.message;
  }

  // Логирование только в development
  if (import.meta.env.DEV) {
    const logContext = context ? `[${context}]` : "";
    // Axios errors contain request bodies and headers (passwords, codes, tokens).
    console.error(`${logContext} Error:`, isAxiosError(error)
      ? { code: error.code, status: error.response?.status }
      : { name: error instanceof Error ? error.name : "UnknownError" });
  }

  return errorInfo;
}

/**
 * Извлекает сообщение об ошибке из API ответа (axios error)
 * Поддерживает структуру: error.response.data.message
 */
export function getApiErrorMessage(error: unknown, fallback = "Ошибка"): string {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "data" in error.response &&
    error.response.data &&
    typeof error.response.data === "object" &&
    "message" in error.response.data &&
    typeof error.response.data.message === "string"
  ) {
    return error.response.data.message;
  }
  return fallback;
}
