import { likeBlog } from "@/api/social";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setCachedLike } from "@/queries/blog/likeCache";
import getErrorMessage from "@/utility/errorUtility";
import { toast } from "sonner";

const useLikeMutation = (userId: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (targetBlogId: string) => {
            const response = await likeBlog(targetBlogId);
            return response;
        },
        onSuccess: (_data, targetBlogId) => {
            setCachedLike({
                queryClient,
                blogId: targetBlogId,
                userId,
                liked: true,
            });
        },
        onError: (error: Error) => {
            toast.error(getErrorMessage(error));
        },
    });
};

export default useLikeMutation;
