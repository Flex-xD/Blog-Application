import { BlogCard } from '@/pages/NormalComponents/BlogCard';
import type { IBlog } from '@/types';
import useUnsaveBlogMutation from '@/queries/blog/useUnsaveBlogMutation';

interface ProfileBlogCardProps {
    blog: IBlog;
    isSaved: boolean;
    userId: string;
}

export const ProfileBlogCard = ({
    blog,
    isSaved,
    userId,
}: ProfileBlogCardProps) => {
    const unsaveMutation = useUnsaveBlogMutation(blog._id, userId);

    const handleUnsave = async () => {
        try {
            await unsaveMutation.mutateAsync();

            window.dispatchEvent(
                new CustomEvent('blogSaved', {
                    detail: {
                        blogId: blog._id,
                        isSaved: false,
                    },
                })
            );
        } catch (error) {
            console.error('Failed to unsave blog:', error);
        }
    };

    return (
        <BlogCard
            {...blog}
            image={
                typeof blog.image === 'string'
                    ? {
                        url: blog.image,
                        publicId: '',
                        width: 0,
                        height: 0,
                        format: '',
                    }
                    : blog.image
            }
            onSave={isSaved ? handleUnsave : undefined}
            isInitiallySaved={isSaved}
            isSaveLoading={unsaveMutation.isPending}
        />
    );
};

export default ProfileBlogCard;
