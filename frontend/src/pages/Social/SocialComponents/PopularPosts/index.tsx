import usePopularBlogs from "@/queries/blog/usePopularBlogs";
import { BlogCard } from "@/pages/NormalComponents/BlogCard";
import * as React from "react";

export { suggestedUsersForSocial, popularBlogs } from "./data";

export const PopularPosts: React.FC = () => {
    const { data } = usePopularBlogs(1, 10);

    return (
        <div className="space-y-6">
            {data?.data.blogs?.map((post) => (
                <BlogCard
                    key={post._id}
                    _id={post._id}
                    title={post.title}
                    body={post.body}
                    image={{
                        url: post.image.url || "",
                        publicId: `blog-image-${post._id}`,
                        width: 1200,
                        height: 800,
                        format: "jpg",
                    }}
                    authorDetails={post.authorDetails}
                    likes={post.likes}
                    comments={post.comments}
                    createdAt={post.createdAt}
                />
            ))}
        </div>
    );
};
