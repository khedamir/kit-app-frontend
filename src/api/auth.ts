import { apiClient } from "./client";
import type { AuthResponse, LoginCredentials, RegisterCredentials, User } from "@/types";

export const authApi = {
  sendEmailCode: async (email: string, student_workflow_id: number): Promise<{ retry_after: number; expires_in: number }> => {
    const { data } = await apiClient.post<{ retry_after: number; expires_in: number }>("/auth/email/send-code", { email, student_workflow_id });
    return data;
  },
  registrationStatus: async (studentId: number): Promise<"create" | "restore" | "active"> => {
    const { data } = await apiClient.get<{ mode: "create" | "restore" | "active" }>(`/auth/students/${studentId}/registration-status`);
    return data.mode;
  },
  searchStudents: async (query: string, signal?: AbortSignal): Promise<JournalStudentOption[]> => {
    const { data } = await apiClient.get<{ students: JournalStudentOption[] }>("/auth/students/search", { params: { q: query }, signal });
    return data.students;
  },
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>(
      "/auth/login",
      credentials
    );
    return data;
  },

  register: async (credentials: RegisterCredentials): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>(
      "/auth/register",
      credentials
    );
    return data;
  },

  registerAdmin: async (payload: {
    email: string;
    password: string;
    full_name?: string;
    position?: string;
  }): Promise<AuthResponse> => {
    const { email, password, full_name, position } = payload;
    const { data } = await apiClient.post<AuthResponse>("/auth/register-admin", {
      email,
      password,
      full_name,
      position,
    });
    return data;
  },

  refresh: async (): Promise<{ access_token: string }> => {
    const { data } = await apiClient.post<{ access_token: string }>(
      "/auth/refresh"
    );
    return data;
  },

  me: async (): Promise<User> => {
    const { data } = await apiClient.get<User>("/auth/me");
    return data;
  },
};

export interface JournalStudentOption {
  student_workflow_id: number;
  full_name: string;
  group_name: string | null;
}
