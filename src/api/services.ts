import { apiClient } from "./client";

export interface ServiceCategory {
  id: number;
  name: string;
  is_active: boolean;
}

export interface CollegeService {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  description: string | null;
  price_som: number;
  is_active: boolean;
}

export interface ServiceRequest {
  id: number;
  service_id: number;
  service_name: string;
  category_id: number;
  category_name: string;
  price_som: number;
  status: "pending" | "approved" | "rejected";
  student_comment: string | null;
  admin_comment: string | null;
  reviewed_at: string | null;
  reviewed_by: number | null;
  reviewer_email: string | null;
  created_at: string;
  student: { id: number; name: string; email: string; group_name: string | null; total_som: number };
}

export type ServiceInput = Omit<CollegeService, "id" | "category_name" | "description"> & { description: string };
export type StudentServiceRequest = Omit<ServiceRequest, "student" | "reviewed_by" | "reviewer_email">;
export const studentServicesApi = {
  catalog: async () => (await apiClient.get<{ services: CollegeService[]; balance_som: number }>("/students/services")).data,
  requests: async (page: number) => (await apiClient.get<{ requests: StudentServiceRequest[]; total: number; page: number; pages: number }>("/students/services/requests", { params: { page } })).data,
  submit: async (data: { service_id: number; student_comment: string; expected_price_som: number }) =>
    (await apiClient.post<StudentServiceRequest>("/students/services/requests", data)).data,
};
export const servicesApi = {
  categories: async () => (await apiClient.get<{ categories: ServiceCategory[] }>("/admins/services/categories")).data.categories,
  saveCategory: async ({ id, ...data }: { id?: number; name: string; is_active: boolean }) =>
    (await apiClient.request<ServiceCategory>({ url: `/admins/services/categories${id ? `/${id}` : ""}`, method: id ? "PATCH" : "POST", data })).data,
  services: async () => (await apiClient.get<{ services: CollegeService[] }>("/admins/services")).data.services,
  saveService: async ({ id, ...data }: ServiceInput & { id?: number }) =>
    (await apiClient.request<CollegeService>({ url: `/admins/services${id ? `/${id}` : ""}`, method: id ? "PATCH" : "POST", data })).data,
  requests: async (status: string, categoryId: string, page: number) =>
    (await apiClient.get<{ requests: ServiceRequest[]; total: number; page: number; pages: number }>("/admins/services/requests", {
      params: { status, category_id: categoryId, page },
    })).data,
  review: async ({ id, decision, admin_comment }: { id: number; decision: "approve" | "reject"; admin_comment: string }) =>
    (await apiClient.patch<ServiceRequest>(`/admins/services/requests/${id}/${decision}`, { admin_comment })).data,
};
