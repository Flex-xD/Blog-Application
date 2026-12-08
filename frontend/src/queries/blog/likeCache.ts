import type { QueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import type { IBlog } from "@/types";

/**
 * Rewrites one blog inside a cached query value, leaving every other object —
 * and the value itself when nothing matched — referentially intact, so memoised
 * cards only re-render when their own blog changed.
 */
const patchBlog = (
    value: unknown,
    blogId: string,
    patch: (blog: IBlog) => IBlog
): unknown => {
    if (Array.isArray(value)) {
        let changed = false;
        const next = value.map((entry) => {
            const patched = patchBlog(entry, blogId, patch);
            if (patched !== entry) changed = true;
            return patched;
        });
        return changed ? next : value;
    }

    if (!value || typeof value !== "object") return value;

    const record = value as Record<string, unknown>;

    if (record._id === blogId && Array.isArray(record.likes)) {
        return patch(record as unknown as IBlog);
    }

    let changed = false;
    const next: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(record)) {
        const patched = patchBlog(entry, blogId, patch);
        if (patched !== entry) changed = true;
        next[key] = patched;
    }
    return changed ? next : value;
};

/**
 * Keeps every cached blog list in step with a like the server just accepted.
 * A card's `likes` array is what decides its heart and its count, so patching it
 * is what stops a remount or a back-navigation showing a stale one.
 */
export const setCachedLike = ({
    queryClient,
    blogId,
    userId,
    liked,
}: {
    queryClient: QueryClient;
    blogId: string;
    userId: string;
    liked: boolean;
}) => {
    if (!userId) return;

    queryClient.setQueriesData(
        { queryKey: QUERY_KEYS.BLOGS.ALL },
        (data: unknown) =>
            patchBlog(data, blogId, (blog) => {
                const likes = blog.likes ?? [];
                const hasLiked = likes.includes(userId);

                if (liked === hasLiked) return blog;

                return {
                    ...blog,
                    likes: liked
                        ? [...likes, userId]
                        : likes.filter((id) => id !== userId),
                };
            })
    );
};
