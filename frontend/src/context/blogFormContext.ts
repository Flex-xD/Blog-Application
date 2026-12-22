import type { BlogFormAction, BlogFormState } from "@/types";
import { createContext } from "react";
import type { ChangeEvent, Dispatch } from "react";

export type BlogFormContextType = {
    blogForm: BlogFormState;
    dispatch: Dispatch<BlogFormAction>;
    handleImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
    handleBlogPost: () => Promise<void>;
    postBlogPending: boolean;
};

export const BlogFormContext = createContext<BlogFormContextType | undefined>(undefined);
