import { unlikeBlog } from "@/api/social";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setCachedLike } from "@/queries/blog/likeCache";
import getErrorMessage from "@/utility/errorUtility";
import { toast } from "sonner";

const useUnLikeMutation = (userId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (targetBlogId: string) => {
            const response = await unlikeBlog(targetBlogId);
            return response;
        },
        onSuccess: (_data, targetBlogId) => {
            setCachedLike({
                queryClient,
                blogId: targetBlogId,
                userId,
                liked: false,
            });
        },
        onError: (error: Error) => {
            toast.error(getErrorMessage(error));
        },
    });
};

export default useUnLikeMutation;
