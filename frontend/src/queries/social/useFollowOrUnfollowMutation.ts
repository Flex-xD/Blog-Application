import { QUERY_KEYS } from "@/constants/queryKeys";
import { followUser, unfollowUser } from "@/api/social";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import getErrorMessage from "@/utility/errorUtility";
import { toast } from "sonner";

interface MutationParams {
    targetUserId: string;
    currentUserId: string;
    isCurrentlyFollowing: boolean;
}

const useFollowOrUnfollowMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ targetUserId, currentUserId, isCurrentlyFollowing }: MutationParams) => {
            const response = isCurrentlyFollowing
                ? await unfollowUser(targetUserId, currentUserId)
                : await followUser(targetUserId, currentUserId);

            return response;
        },

        onSuccess: (data) => {
            toast.success(data.msg);
        },

        onError: (error: Error) => {
            toast.error(getErrorMessage(error));
        },

        // ♻️ Revalidate relevant queries
        onSettled: async (_data, _error, variables) => {
            if (!variables) return;
            const { targetUserId, currentUserId } = variables;

            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.SOCIAL.SUGGESTIONS(currentUserId),
                }),
                // The popular list leaves out people you follow, so a follow or
                // unfollow makes it stale. Refetch it with the suggestions.
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.SOCIAL.POPULAR_SUGGESTIONS(currentUserId),
                }),
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.PROFILE.FOLLOWERS(targetUserId),
                }),
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.PROFILE.FOLLOWING(currentUserId),
                }),
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.PROFILE.ME,
                }),
            ]);
        },
    });
};

export default useFollowOrUnfollowMutation;
