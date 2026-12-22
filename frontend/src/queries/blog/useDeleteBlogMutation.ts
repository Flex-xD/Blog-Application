import { QUERY_KEYS } from "@/constants/queryKeys";
import { deleteBlog } from "@/api/blog";
import type { ApiEnvelope } from "@/api/http";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import getErrorMessage from "@/utility/errorUtility";
import { toast } from "sonner";
import type { IBlog } from "@/types";

interface DeleteBlogContext {
    prevUserBlogs?: IBlog[];
}

const useDeleteBlogMutation = (blogId: string, userId: string, refreshFeed?: () => void) => {
    const queryClient = useQueryClient();

    return useMutation<ApiEnvelope<null>, Error, void, DeleteBlogContext>({
        mutationFn: async () => {
            const response = await deleteBlog(blogId);
            return response;
        },
        onMutate: async () => {
            await queryClient.cancelQueries({ queryKey: QUERY_KEYS.BLOGS.ALL });

            const prevUserBlogs = queryClient.getQueryData<IBlog[]>(QUERY_KEYS.BLOGS.BY_USER(userId));

            queryClient.setQueryData<IBlog[]>(
                QUERY_KEYS.BLOGS.BY_USER(userId),
                (old) => (old ? old.filter((blog) => blog._id !== blogId) : [])
            );

            return { prevUserBlogs };
        },
        onSuccess: (data) => {
            if (data.success === true) {
                toast.success(data.msg || "Blog deleted successfully!");

                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.BLOGS.FEED(userId, 1, 10),
                    exact: true,
                });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BLOGS.ALL });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BLOGS.BY_USER(userId) });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BLOGS.SAVED(userId) });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BLOGS.POPULAR(1, 10) });
                queryClient.invalidateQueries({ queryKey: ["blogs", "following"] });
                queryClient.invalidateQueries({ queryKey: ["blogs", "popular"] });

                refreshFeed?.(); 
            } else {
                toast.info("Problem while deleting the blog!");
            }
        },
        onError: (error, _, context) => {
            if (context?.prevUserBlogs) {
                queryClient.setQueryData(QUERY_KEYS.BLOGS.BY_USER(userId), context.prevUserBlogs);
            }
            toast.error(getErrorMessage(error));
        },
    });
};

export default useDeleteBlogMutation;
