import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import { searchBlogs } from "@/api/blog";
import type { BlogPage } from "@/api/blog";
import type { ApiEnvelope } from "@/api/http";
import { QUERY_KEYS } from "@/constants/queryKeys";
import type { errorResponse } from "@/types";
import { toast } from "sonner";

interface SearchBlogsParams {
    userId: string;
    query: string;
    page?: number;
    limit?: number;
}

const useSearchBlogsQuery = ({ userId, query, page = 1, limit = 10 }: SearchBlogsParams) => {
    return useQuery<ApiEnvelope<BlogPage>, errorResponse, ApiEnvelope<BlogPage>, readonly unknown[]>({
        queryKey: QUERY_KEYS.BLOGS.FEED(userId, page, limit, query),
        queryFn: async () => {
            const response = await searchBlogs(query, page, limit);
            return response;
        },
        enabled: !!userId && !!query && query.trim() !== "",
        onSuccess: ({ data }: { data: { success: boolean; message: string } }) => {
            const { success: searchSuccess, message: searchMessage } = data;

            if (searchSuccess) {
                toast.success(searchMessage);
            } else {
                toast.info(searchMessage);
            }
        },

        onError: (error: { msg: any; }) => {
            toast.error(error.msg || "Failed to fetch search results!");
        },
    } as UseQueryOptions<ApiEnvelope<BlogPage>, errorResponse>);
};

export default useSearchBlogsQuery;
