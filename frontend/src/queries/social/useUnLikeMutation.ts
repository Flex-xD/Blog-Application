import { unlikeBlog } from "@/api/social";
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { QUERY_KEYS } from "@/constants/queryKeys";
import getErrorMessage from "@/utility/errorUtility";
import { toast } from "sonner";

const useUnLikeMutation = (userId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (targetBlogId: string) => {
            const response = await unlikeBlog(targetBlogId);
            return response;
        },
        onError: (error: Error) => {
            toast.error(getErrorMessage(error));
        },
        onSettled: (_data, _error, variables) => {
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.LIKES.PERSONAL_LIKES(userId, variables)
            });
        }
    });
};



export default useUnLikeMutation;
