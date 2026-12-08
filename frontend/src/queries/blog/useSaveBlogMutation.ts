import { QUERY_KEYS } from "@/constants/queryKeys";
import { saveBlog } from "@/api/blog";
import type { ApiEnvelope } from "@/api/http";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { errorResponse } from "@/types";
import { toast } from "sonner";

interface SaveBlogResponse {
    blogId: string;
    savedAt: string;
}

// 👇 Define context type for optimistic updates
interface SaveBlogContext {
    prevSavedBlogs?: string[];
}

const useSaveBlogMutation = (blogId: string, userId: string) => {
    const queryClient = useQueryClient();

    return useMutation<
        ApiEnvelope<SaveBlogResponse>, // Success data type
        errorResponse,                // Error type
        void,                         // Variables type (no vars)
        SaveBlogContext               // Context type for onMutate
    >({
        mutationFn: async () => {
            const response = await saveBlog(blogId);
            return response as ApiEnvelope<SaveBlogResponse>;
        },

        onMutate: async () => {
            await queryClient.cancelQueries({
                queryKey: QUERY_KEYS.BLOGS.SAVED(userId),
            });

            const prevSavedBlogs = queryClient.getQueryData<string[]>(
                QUERY_KEYS.BLOGS.SAVED(userId)
            );

            queryClient.setQueryData<string[]>(
                QUERY_KEYS.BLOGS.SAVED(userId),
                (old) => (old ? [blogId, ...old] : [blogId])
            );

            // 👇 Return context with previous state
            return { prevSavedBlogs };
        },

        onSuccess: (data) => {
            if (data.success === true) {
                toast.success(data.msg || "Blog saved successfully!");
            } else {
                toast.info("Problem while saving the blog!");
            }
        },

        onError: (error, _, context) => {
            // 👇 Now TypeScript knows this type
            if (context?.prevSavedBlogs) {
                queryClient.setQueryData(
                    QUERY_KEYS.BLOGS.SAVED(userId),
                    context.prevSavedBlogs
                );
            }
            toast.error(error.msg || "Failed to save blog!");
        },

        onSettled: async () => {
            await queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.BLOGS.SAVED(userId),
            });
        },
    });
};

export default useSaveBlogMutation;
