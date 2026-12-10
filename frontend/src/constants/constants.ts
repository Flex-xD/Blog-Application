// API paths are relative on purpose: the axios client in api/http.ts owns the
// origin and the /api prefix, so the base URL is defined in exactly one place.
export const AUTH_ENDPOINTS = {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    LOGOUT: "/auth/logout",
    GET_USER_DATA: "/user/user-data",
};

export const USER_ENDPOINTS = {
    BY_ID: (userId: string) => `/user/${userId}`,
};

export const BLOG_ENDPOINTS = {
    CREATE_BLOG: "/blog/create",
    USER_FEED: "/blog/feed",
    SEARCH: "/blog/search",
    USER_FOLLOWING_BLOGS: "/blog/following-blogs",
    AI_ENHCANCEMENT: "/llm/ai-enhancing",
    SAVE_BLOG: (blogId: string) => `/blog/${blogId}/save-blog`,
    POPULAR: "/blog/popular-blogs",
    SINGLE_BLOG: (blogId: string) => `/blog/${blogId}`,

    FEATURED: "/blog/featured",

    DELETE_USER_BLOG: (blogId: string) => `/blog/${blogId}/delete-blog`,
    USER_SAVED_BLOGS: "/blog/saves",
    UNSAVE_BLOG: (blogId: string) => `/blog/${blogId}/unsave-blog`,
};

export const SOCIAL_ENDPOINTS = {
    FOLLOW_USER: (userToFollowId: string) =>
        `/user/${userToFollowId}/follow`,
    UNFOLLOW_USER: (userToFollowId: string) =>
        `/user/${userToFollowId}/unfollow`,
    USER_SUGGESTIONS: "/social/follow-suggestions",
    POPULAR_USER_SUGGESTIONS: "/social/popular-follow-suggestions",
    LIKE_BLOG: (blogToLikeId: string) => `/social/${blogToLikeId}/like`,
    UNLIKE_BLOG: (blogToUnlikeId: string) =>
        `/social/${blogToUnlikeId}/unlike`,
    COMMENT_BLOG: (blogId: string) => `/social/${blogId}/comment`,
    UPDATE_PROFILE_PICTURE: "/social/update-profile-picture",
    SEARCH_USERS: "/social/search-users",
    TRENDING_TOPICS: "/social/trending-topics",
};
