import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { servicesApi, studentServicesApi } from "@/api/services";
import { useAuthStore } from "@/store/auth";

export function useStudentServices() {
  const userId = useAuthStore(state => state.user?.id);
  return useQuery({
    queryKey: ["college-services", "student-catalog", userId],
    queryFn: studentServicesApi.catalog,
    refetchInterval: 30000,
    staleTime: 0,
  });
}

export function useMyServiceRequests(page: number) {
  const userId = useAuthStore(state => state.user?.id);
  return useQuery({
    queryKey: ["college-services", "my-requests", userId, page],
    queryFn: () => studentServicesApi.requests(page),
    refetchInterval: 15000,
    staleTime: 0,
  });
}

export function useSubmitServiceRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: studentServicesApi.submit,
    onSuccess: () => client.invalidateQueries({ queryKey: ["college-services"] }),
  });
}

export function useServiceCategories() {
  return useQuery({ queryKey: ["college-services", "categories"], queryFn: servicesApi.categories });
}

export function useCollegeServices() {
  return useQuery({ queryKey: ["college-services", "catalog"], queryFn: servicesApi.services });
}

export function useServiceRequests(status: string, categoryId: string, page: number) {
  return useQuery({
    queryKey: ["college-services", "requests", status, categoryId, page],
    queryFn: () => servicesApi.requests(status, categoryId, page),
    refetchInterval: 30000,
  });
}

export function useSaveServiceCategory() {
  const client = useQueryClient();
  return useMutation({ mutationFn: servicesApi.saveCategory, onSuccess: () => client.invalidateQueries({ queryKey: ["college-services"] }) });
}

export function useSaveCollegeService() {
  const client = useQueryClient();
  return useMutation({ mutationFn: servicesApi.saveService, onSuccess: () => client.invalidateQueries({ queryKey: ["college-services"] }) });
}

export function useReviewServiceRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: servicesApi.review,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["college-services", "requests"] }),
        client.invalidateQueries({ queryKey: ["admin"] }),
        client.invalidateQueries({ queryKey: ["student"] }),
        client.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    },
  });
}
