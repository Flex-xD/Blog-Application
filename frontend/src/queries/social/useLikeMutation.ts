import { likeBlog } from "@/api/social";
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { errorResponse } from "@/types";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { toast } from "sonner";


const useLikeMutation = (userId:string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (targetBlogId: string) => {
            const response = await likeBlog(targetBlogId);
            return response
        },
        onMutate: async (targetBlogId:string) => {
            await queryClient.cancelQueries({ queryKey: QUERY_KEYS.LIKES.PERSONAL_LIKES(userId , targetBlogId) });
            const previousStatus = queryClient.getQueryData<boolean>(QUERY_KEYS.LIKES.PERSONAL_LIKES(userId , targetBlogId));
            queryClient.setQueryData(QUERY_KEYS.LIKES.ALL, !previousStatus);
            return { previousStatus  , targetBlogId};
        },
        onSuccess: (data) => {
            console.log(data);
        },
        onError: (error: errorResponse, _, context) => {
            console.log({ error });
            if (context?.previousStatus !== undefined) {
                queryClient.setQueryData(QUERY_KEYS.LIKES.ALL, context.previousStatus);
                return toast.error(error.msg);

            }
        },
        onSettled: async (_data , _error , targetBlogId , _context) => {
            queryClient.invalidateQueries({queryKey:QUERY_KEYS.LIKES.PERSONAL_LIKES(userId , targetBlogId)})
        },
    })
}

export default useLikeMutation;
