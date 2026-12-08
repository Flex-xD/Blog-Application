import { commentOnBlog } from "@/api/social";
import type { ApiEnvelope } from "@/api/http";
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { TUserComment } from "@/types";
import { toast } from "sonner";
import getErrorMessage from "@/utility/errorUtility";
import { QUERY_KEYS } from "@/constants/queryKeys";

interface CommentVariables {
    commentBody: string;
}

const useCommentMutation = (
    blogId: string,
    currentUser: { username: string; profilePicture?: string, _id: string }
) => {
    const queryClient = useQueryClient();
    return useMutation<ApiEnvelope<TUserComment>, Error, CommentVariables>({
        mutationFn: async (variables) => {
            const response = await commentOnBlog(blogId, variables.commentBody);
            return response;
        },

        onMutate: async (variables) => {
            await queryClient.cancelQueries({
                queryKey: QUERY_KEYS.COMMENTS.BY_BLOG(blogId),
            });

            const prevComments = queryClient.getQueryData<TUserComment[]>(
                QUERY_KEYS.COMMENTS.BY_BLOG(blogId)
            );

            const optimisticComment: TUserComment = {
                commentAuthor: {
                    _id: currentUser._id,
                    username: currentUser.username,
                    profilePicture: currentUser.profilePicture ?? "",
                },
                body: variables.commentBody,
                date: new Date(),
            };

            queryClient.setQueryData<TUserComment[]>(
                QUERY_KEYS.COMMENTS.BY_BLOG(blogId),
                (old) => (old ? [optimisticComment, ...old] : [optimisticComment])
            );

            return { prevComments };
        },
        onSuccess: (data) => {
            if (data.success === true) {
                queryClient.setQueryData(QUERY_KEYS.COMMENTS.USER_COMMENTS(currentUser._id), data);
                return toast.success(data.msg);
            }
            return toast.info("Problem while your posting comment !")
        },
        onError: (error: Error) => {
            return toast.error(getErrorMessage(error));
        },
        onSettled: async () => {
            await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.COMMENTS.BY_BLOG(blogId) });
            await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.COMMENTS.USER_COMMENTS(currentUser._id) });
        }

    })
}

export default useCommentMutation;
