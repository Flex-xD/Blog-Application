import { apiRequest, apiRequestData } from "@/api/http";
import type { ApiEnvelope } from "@/api/http";
import { BLOG_ENDPOINTS, SOCIAL_ENDPOINTS, USER_ENDPOINTS } from "@/constants/constants";
import type { IUser, TUserComment } from "@/types";

export interface TrendingTopic {
    id: string;
    name: string;
    postCount: number;
}

export interface SearchUsersPage {
    users: IUser[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasMore: boolean;
        nextPage: number | null;
        prevPage: number | null;
    };
}

export const followUser = (
    targetUserId: string,
    currentUserId: string
): Promise<ApiEnvelope<null>> =>
    apiRequest<null>({
        method: "POST",
        url: SOCIAL_ENDPOINTS.FOLLOW_USER(targetUserId),
        data: { currentUserId },
    });

export const unfollowUser = (
    targetUserId: string,
    currentUserId: string
): Promise<ApiEnvelope<null>> =>
    apiRequest<null>({
        method: "POST",
        url: SOCIAL_ENDPOINTS.UNFOLLOW_USER(targetUserId),
        data: { currentUserId },
    });

export const likeBlog = (blogId: string): Promise<ApiEnvelope<null>> =>
    apiRequest<null>({
        method: "POST",
        url: BLOG_ENDPOINTS.LIKE_BLOG(blogId),
    });

export const unlikeBlog = (blogId: string): Promise<ApiEnvelope<null>> =>
    apiRequest<null>({
        method: "POST",
        url: BLOG_ENDPOINTS.UNLIKE_BLOG(blogId),
    });

export const commentOnBlog = (
    blogId: string,
    commentBody: string
): Promise<ApiEnvelope<TUserComment>> =>
    apiRequest<TUserComment>({
        method: "POST",
        url: BLOG_ENDPOINTS.COMMENT_BLOG(blogId),
        data: { commentBody },
        timeout: 30000,
    });

export const updateProfilePicture = (
    file: File
): Promise<ApiEnvelope<{ profilePicture: IUser["profilePicture"] }>> => {
    const formData = new FormData();
    formData.append("profilePicture", file);

    return apiRequest<{ profilePicture: IUser["profilePicture"] }>({
        method: "POST",
        url: SOCIAL_ENDPOINTS.UPDATE_PROFILE_PICTURE,
        data: formData,
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
};

export const searchUsers = (
    query: string,
    page: number,
    limit: number
): Promise<ApiEnvelope<SearchUsersPage>> =>
    apiRequest<SearchUsersPage>({
        method: "GET",
        url: `${SOCIAL_ENDPOINTS.SEARCH_USERS}?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
        timeout: 30000,
    });

export const getTrendingTopics = (): Promise<ApiEnvelope<TrendingTopic[]>> =>
    apiRequest<TrendingTopic[]>({
        method: "GET",
        url: SOCIAL_ENDPOINTS.TRENDING_TOPICS,
    });

export const getFollowSuggestions = (): Promise<IUser[]> =>
    apiRequestData<IUser[]>({
        method: "GET",
        url: SOCIAL_ENDPOINTS.USER_SUGGESTIONS,
    });

export const getPopularUserSuggestions = (): Promise<IUser[]> =>
    apiRequestData<IUser[]>({
        method: "GET",
        url: SOCIAL_ENDPOINTS.POPULAR_USER_SUGGESTIONS,
    });

export const getPublicProfile = (userId: string): Promise<IUser> =>
    apiRequestData<IUser>({
        method: "GET",
        url: USER_ENDPOINTS.BY_ID(userId),
    });
