import { QUERY_KEYS } from "@/constants/queryKeys"
import { useQuery } from "@tanstack/react-query"
import { getFollowSuggestions } from "@/api/social";


const useSuggestedUserData = (userId:string) => {
    return useQuery({
        queryKey: userId ? QUERY_KEYS.SOCIAL.SUGGESTIONS(userId) : [],
        queryFn: async () => {
            const users = await getFollowSuggestions();
            return users;
        },
        enabled: !!userId
    })
}

export default useSuggestedUserData;
