import { useQuery } from "@tanstack/react-query";
import { GetStorageStats } from "@/lib/wailsjs/go/app/App";
import { storageKeys } from "@/lib/queryKeys";

export function useStorageStats() {
  return useQuery({
    queryKey: storageKeys.all,
    queryFn: () => GetStorageStats(),
    staleTime: 0,
  });
}
