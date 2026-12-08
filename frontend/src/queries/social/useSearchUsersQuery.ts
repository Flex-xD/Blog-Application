import { useQuery } from "@tanstack/react-query";
import { searchUsers } from "@/api/social";
import type { SearchUsersPage } from "@/api/social";
import type { ApiEnvelope } from "@/api/http";
import { QUERY_KEYS } from "@/constants/queryKeys";
import type { errorResponse } from "@/types";
import { toast } from "sonner";

interface SearchUsersParams {
    userId: string;
    query: string;
    page?: number;
    limit?: number;
}

const useSearchUsersQuery = ({ userId, query, page = 1, limit = 10 }: SearchUsersParams) => {
    return useQuery<ApiEnvelope<SearchUsersPage>, errorResponse>({
        queryKey: QUERY_KEYS.USERS.SEARCH(userId, page, limit, query), // Define a SEARCH key in QUERY_KEYS
        queryFn: async () => {
            const response = await searchUsers(query, page, limit);
            return response;
        },
        enabled: !!userId && !!query && query.trim() !== "",
        onSuccess: ({ data: { success: searchSuccess, message: searchMessage } }) => {
            if (searchSuccess) {
                toast.success(searchMessage);
            } else {
                toast.info(searchMessage);
            }
        },
        onError: (error) => {
            toast.error(error.msg || "Failed to fetch search results!");
        },
    });
};

export default useSearchUsersQuery;
