import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { getFeaturedBlogs } from "@/api/blog";
import type { IFeaturedBlog } from "@/api/blog";
import type { ApiEnvelope } from "@/api/http";
import type { AxiosError } from "axios";

export type { IFeaturedBlog };

const useFeaturedBlogs = (limit: number = 3) => {
    return useQuery<ApiEnvelope<{ blogs: IFeaturedBlog[] }>, AxiosError, IFeaturedBlog[]>({
        queryKey: QUERY_KEYS.BLOGS.FEATURED(limit),

        queryFn: async (): Promise<ApiEnvelope<{ blogs: IFeaturedBlog[] }>> => {
            const response = await getFeaturedBlogs(limit);

            return response;
        },

        select: (response) => response.data.blogs,

        staleTime: 5 * 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });
};

export default useFeaturedBlogs;
