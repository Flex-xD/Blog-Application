export const QUERY_KEYS = {
    // Current logged-in user
    PROFILE: {
        // Prefix for every profile query. A profile carries embedded blog
        // documents (userBlogs, saves), so a like has to rewrite it too.
        ALL: ["profile"] as const,

        ME: ["profile", "me"] as const,
        BY_ID: (userId: string) => ["profile", userId] as const,
        FOLLOWERS: (userId: string) =>
            ["profile", userId, "followers"] as const,
        FOLLOWING: (userId: string) =>
            ["profile", userId, "following"] as const,
    },

    BLOGS: {
        ALL: ["blogs"] as const,

        BY_ID: (blogId: string) =>
            ["blogs", "id", blogId] as const,

        BY_USER: (userId: string) =>
            ["blogs", "user", userId] as const,

        FEED: (
            userId: string,
            page?: number,
            limit?: number,
            query?: string
        ) =>
            query
                ? ["blogs", "feed", userId, page, limit, query] as const
                : ["blogs", "feed", userId, page, limit] as const,

        FOLLOWING: (userId: string, page?: number, limit?: number) =>
            ["blogs", "following", userId, page, limit] as const,

        SAVED: (userId: string) =>
            ["blogs", "saved", userId] as const,

        POPULAR: (page: number, limit: number) =>
            ["blogs", "popular", page, limit],

        // Public featured blogs
        FEATURED: (limit: number) =>
            ["blogs", "featured", limit] as const,
    },

    // Comments
    COMMENTS: {
        ALL_COMMENTS: ["comments"],
        USER_COMMENTS: (userId: string) =>
            ["comments", "user", userId],
        BY_BLOG: (blogId: string) =>
            ["comments", "blog", blogId] as const,
    },

    SOCIAL: {
        SUGGESTIONS: (userId: string) =>
            ["social", "suggestions", userId] as const,

        POPULAR_SUGGESTIONS: (userId: string) =>
            ["social", "popular-suggestions", userId] as const,

        MUTUALS: (userId: string) =>
            ["social", "mutuals", userId] as const,

        TRENDING: ["social", "trending"] as const,
    },

    CONTENT: {
        ENHANCEMENT: ["content", "enhancement"] as const,
    },

    USERS: {
        SEARCH: (
            userId: string,
            page: number,
            limit: number,
            query: string
        ) => [
            "users",
            "search",
            userId,
            page,
            limit,
            query,
        ],
    },
};