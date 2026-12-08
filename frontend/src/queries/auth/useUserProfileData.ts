import { getUserData } from "@/api/auth";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { useAppStore } from "@/store";
import { useQuery } from "@tanstack/react-query";

export const useUserProfileData = (enabled = true) => {
    const { setIsAuthenticated } = useAppStore();

    return useQuery({
        queryKey: QUERY_KEYS.PROFILE.ME,
        enabled,
        queryFn: async () => {
            const user = await getUserData();

            if (user) {
                setIsAuthenticated(true);
            }

            return user;
        },
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });
};
