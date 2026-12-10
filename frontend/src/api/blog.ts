import { apiRequest, apiRequestData } from "@/api/http";
import type { ApiEnvelope } from "@/api/http";
import { BLOG_ENDPOINTS } from "@/constants/constants";
import type { IBlog } from "@/types";

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
    hasMore: boolean;
    nextPage?: number | null;
    prevPage?: number | null;
}

export interface BlogPage {
    blogs: IBlog[];
    pagination: PaginationMeta;
}

export interface EnhancedContent {
    title: string;
    body: string;
}

export interface IFeaturedBlog {
    _id: string;
    title: string;
    body: string;
    image: { url: string | null } | null;
    createdAt: string;
    likesCount: number;
    commentsCount: number;
    authorDetails?: {
        _id: string;
        username: string;
        profilePicture?: string;
    };
}

export interface SavedBlogResponse {
    blogId: string;
    savedAt: string;
}

export interface UnsavedBlogResponse {
    blogId: string;
    unsavedAt: string;
}

export interface EnhanceContentPayload {
    title?: string;
    body: string;
    tone?: string;
    customInstructions?: string;
}

export const createBlog = (formData: FormData): Promise<ApiEnvelope<IBlog>> =>
    apiRequest<IBlog>({
        method: "POST",
        url: BLOG_ENDPOINTS.CREATE_BLOG,
        data: formData,
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });

export const getUserFeed = (
    page: number,
    limit: number
): Promise<ApiEnvelope<BlogPage>> =>
    apiRequest<BlogPage>({
        method: "GET",
        url: `${BLOG_ENDPOINTS.USER_FEED}?page=${page}&limit=${limit}`,
    });

export const getFollowingBlogs = (
    page: number,
    limit: number
): Promise<ApiEnvelope<BlogPage>> =>
    apiRequest<BlogPage>({
        method: "GET",
        url: `${BLOG_ENDPOINTS.USER_FOLLOWING_BLOGS}?page=${page}&limit=${limit}`,
    });

export const getPopularBlogs = (
    page: number,
    limit: number
): Promise<ApiEnvelope<BlogPage>> =>
    apiRequest<BlogPage>({
        method: "GET",
        url: `${BLOG_ENDPOINTS.POPULAR}?page=${page}&limit=${limit}`,
    });

export const getFeaturedBlogs = (
    limit: number
): Promise<ApiEnvelope<{ blogs: IFeaturedBlog[] }>> =>
    apiRequest<{ blogs: IFeaturedBlog[] }>({
        method: "GET",
        url: `${BLOG_ENDPOINTS.FEATURED}?limit=${limit}`,
    });

export const searchBlogs = (
    query: string,
    page: number,
    limit: number
): Promise<ApiEnvelope<BlogPage>> =>
    apiRequest<BlogPage>({
        method: "GET",
        url: `${BLOG_ENDPOINTS.SEARCH}?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
        timeout: 30000,
    });

export const getSingleBlog = (blogId: string): Promise<IBlog> =>
    apiRequestData<IBlog>({
        method: "GET",
        url: BLOG_ENDPOINTS.SINGLE_BLOG(blogId),
    });

export const getSavedBlogs = (): Promise<IBlog[]> =>
    apiRequestData<IBlog[]>({
        method: "GET",
        url: BLOG_ENDPOINTS.USER_SAVED_BLOGS,
    });

export const deleteBlog = (blogId: string): Promise<ApiEnvelope<null>> =>
    apiRequest<null>({
        method: "DELETE",
        url: BLOG_ENDPOINTS.DELETE_USER_BLOG(blogId),
        timeout: 30000,
    });

export const saveBlog = (blogId: string): Promise<ApiEnvelope<SavedBlogResponse>> =>
    apiRequest<SavedBlogResponse>({
        method: "POST",
        url: BLOG_ENDPOINTS.SAVE_BLOG(blogId),
        data: {},
        timeout: 30000,
    });

export const unsaveBlog = (blogId: string): Promise<ApiEnvelope<UnsavedBlogResponse>> =>
    apiRequest<UnsavedBlogResponse>({
        method: "POST",
        url: BLOG_ENDPOINTS.UNSAVE_BLOG(blogId),
        data: {},
        timeout: 30000,
    });

export const enhanceContent = (
    payload: EnhanceContentPayload
): Promise<ApiEnvelope<EnhancedContent | null>> =>
    apiRequest<EnhancedContent | null>({
        method: "POST",
        url: BLOG_ENDPOINTS.AI_ENHCANCEMENT,
        data: payload,
        timeout: 30000,
    });
