import { QUERY_KEYS } from "@/constants/queryKeys";
import type { IBlog } from "@/types";
import { getSingleBlog } from "@/api/blog";
import { useQuery } from "@tanstack/react-query";
import type { AxiosError } from "axios";


export const useSingleBlogData = (blogId: string | undefined) =>
    useQuery<IBlog, AxiosError>({
        queryKey: QUERY_KEYS.BLOGS.BY_ID(blogId ?? ""),
        queryFn: async () => {
            const blog = await getSingleBlog(blogId ?? "");

            if (!blog) {
                throw new Error("Post not found");
            }

            return blog;
        },
        enabled: Boolean(blogId),
        staleTime: 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
    });
