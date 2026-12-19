import type { Variants } from "framer-motion";

export interface IUser {
    username: string;
    email: string;
    password: string;
    _id: string,
    bio: string,
    profilePicture?: {
        format: string,
        height: number,
        width: number,
        url: string,
        publicId: string
    };
    followers: string[];
    /* The profile endpoints populate this list, so entries can be user ids or
       the populated user documents. */
    following: (string | IUser)[];
    saves: string[];
    userBlogs: string[];
    createdAt: Date;
    updatedAt: Date;
}

export interface IBlog {
    _id: string
    title: string;
    body: string;
    image: {
        format: string,
        height: number,
        width: number,
        url: string,
        publicId: string
    };
    authorDetails: {
        username: string,
        _id: string,
        profilePicture: string
    };
    likes: string[];
    comments: TUserComment[];
    createdAt: Date;
    updatedAt: Date;
}

export type BlogFormState = {
    title: string;
    body: string;
    selectedImage: File | null;
    imagePreview: string | null;
};

export type BlogFormAction =
    | { type: "SET_TITLE"; payload: string }
    | { type: "SET_BODY"; payload: string }
    | { type: "SET_IMAGE"; payload: { file: File | null; preview: string | null } }
    | { type: "RESET" };


interface ITransition {
    type?: "tween" | "spring" | "keyframes";
    duration?: number;
    ease?: string | number[];
}

export type TUserComment = {
    commentAuthor: {
        _id: string,
        username: string,
        profilePicture: string
    },
    body: string,
    date: Date
}

interface IModalVariant {
    opacity: number;
    scale: number;
    transition: ITransition;
}

export interface IModalVariants {
    open: IModalVariant;
    closed: IModalVariant;
}

// ✅ Now define variants with `satisfies Variants`
export const modalVariants = {
    open: {
        opacity: 1,
        scale: 1,
        transition: {
            type: "tween",
            duration: 0.2,
            ease: "easeInOut",
        },
    },
    closed: {
        opacity: 0,
        scale: 0.9,
        transition: {
            type: "tween",
            duration: 0.15,
            ease: "easeInOut",
        },
    },
} satisfies Variants;
