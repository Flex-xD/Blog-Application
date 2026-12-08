import { likeBlog } from "@/api/social";
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { QUERY_KEYS } from "@/constants/queryKeys";
import getErrorMessage from "@/utility/errorUtility";
import { toast } from "sonner";


const useLikeMutation = (userId:string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (targetBlogId: string) => {
            const response = await likeBlog(targetBlogId);
            return response
        },
        onError: (error: Error) => {
            toast.error(getErrorMessage(error));
        },
        onSettled: async (_data , _error , targetBlogId) => {
            queryClient.invalidateQueries({queryKey:QUERY_KEYS.LIKES.PERSONAL_LIKES(userId , targetBlogId)})
        },
    })
}

export default useLikeMutation;
