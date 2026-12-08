import { useQuery } from "@tanstack/react-query";
import { searchBlogs } from "@/api/blog";
import type { BlogPage } from "@/api/blog";
import type { ApiEnvelope } from "@/api/http";
import { QUERY_KEYS } from "@/constants/queryKeys";

interface SearchBlogsParams {
    userId: string;
    query: string;
    page?: number;
    limit?: number;
}

const useSearchBlogsQuery = ({ userId, query, page = 1, limit = 10 }: SearchBlogsParams) => {
    return useQuery<ApiEnvelope<BlogPage>, Error>({
        queryKey: QUERY_KEYS.BLOGS.FEED(userId, page, limit, query),
        queryFn: async () => {
            const response = await searchBlogs(query, page, limit);
            return response;
        },
        enabled: !!userId && !!query && query.trim() !== "",
    });
};

export default useSearchBlogsQuery;
