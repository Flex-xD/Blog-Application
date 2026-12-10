import { useQuery } from "@tanstack/react-query"
import { getPopularUserSuggestions } from "@/api/social";
import { QUERY_KEYS } from "@/constants/queryKeys"

const usePopularUserData = (userId: string) => {
    return useQuery({
        queryKey: userId ? QUERY_KEYS.SOCIAL.POPULAR_SUGGESTIONS(userId) : [],
        queryFn: getPopularUserSuggestions,
        enabled: !!userId
    })
}

export default usePopularUserData;
