import { useQuery } from "@tanstack/react-query";
import { getSavedBlogs } from "@/api/blog";
import { QUERY_KEYS } from "@/constants/queryKeys";
import type { IBlog } from "@/types";

export const useSavedBlogs = (userId: string, enabled: boolean) =>
    useQuery<IBlog[], Error>({
        queryKey: QUERY_KEYS.BLOGS.SAVED(userId),
        queryFn: getSavedBlogs,
        enabled: Boolean(userId) && enabled,
    });
