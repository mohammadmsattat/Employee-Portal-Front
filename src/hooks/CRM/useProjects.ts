import { useGetMyProjectsQuery } from "@/rtk/CRM/projectApi";

export const useProjects = () => {
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetMyProjectsQuery(undefined, {
      refetchOnMountOrArgChange: true,
    });

  return {
    projects: Array.isArray(data?.data) ? data.data : [],

    count: data?.count ?? 0,

    loading: isLoading,

    refreshing: isFetching,

    error: isError ? (error as any)?.data?.message || "Failed to load" : null,

    refetch,
  };
};
