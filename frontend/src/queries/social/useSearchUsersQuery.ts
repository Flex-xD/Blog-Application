import { useQuery } from "@tanstack/react-query";
import { searchUsers } from "@/api/social";
import type { SearchUsersPage } from "@/api/social";
import type { ApiEnvelope } from "@/api/http";
import { QUERY_KEYS } from "@/constants/queryKeys";

interface SearchUsersParams {
    userId: string;
    query: string;
    page?: number;
    limit?: number;
}

const useSearchUsersQuery = ({ userId, query, page = 1, limit = 10 }: SearchUsersParams) => {
    return useQuery<ApiEnvelope<SearchUsersPage>, Error>({
        queryKey: QUERY_KEYS.USERS.SEARCH(userId, page, limit, query),
        queryFn: async () => {
            const response = await searchUsers(query, page, limit);
            return response;
        },
        enabled: !!userId && !!query && query.trim() !== "",
    });
};

export default useSearchUsersQuery;
