import { getUserData } from "@/api/auth";
import { useAppStore } from "@/store";
import type { IUser } from "@/types";
import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import type { AxiosError } from "axios";

export const useUserProfileData = (enabled = true) => {
    const { setIsAuthenticated } = useAppStore();

    return useQuery(
        {
            queryKey: ["profile", "me"],
            enabled,
            queryFn: async () => {
                const user = await getUserData();

                if (user) {
                    setIsAuthenticated(true);
                }

                return user;
            },
            staleTime: 5 * 60 * 1000,
            cacheTime: 30 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
        } as UseQueryOptions<IUser, AxiosError>
    );
};
