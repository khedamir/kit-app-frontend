import { queryClient } from "@/lib/query-client";

export function clearAuthSession() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("auth-storage");
  queryClient.clear();
}
