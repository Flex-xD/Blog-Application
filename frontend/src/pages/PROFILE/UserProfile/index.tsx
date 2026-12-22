import * as React from 'react';
import { useState, useEffect, useMemo } from 'react';
import type { IBlog, IUser } from '@/types';
import Navbar from '@/pages/NormalComponents/Navbar';
import { logoutUser } from '@/api/auth';
import { useSavedBlogs } from '@/queries/blog/useSavedBlogs';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants/queryKeys';
import FollowListDialog from '../ProfileComponents/followersAndFollowingModal';
import { EditProfileModal } from '../ProfileComponents/EditProfileModal';
import ProfileHeader from '../ProfileComponents/ProfileHeader';
import ProfileTabs from '../ProfileComponents/ProfileTabs';
import ProfileSkeleton from '../ProfileComponents/ProfileSkeleton';
import useFollowOrUnfollowMutation from '@/queries/social/useFollowOrUnfollowMutation';
import { useAppStore } from '@/store';
import { useNavigate } from 'react-router-dom';

interface UserProfileProps {
    user: IUser;
    blogs: IBlog[];
    isLoading?: boolean;
    isCurrentUser?: boolean;
    onFollow?: () => void;
    currentUserId?: string;
}

const idOf = (person: string | IUser): string =>
    typeof person === 'string' ? person : person._id;

export const UserProfile: React.FC<UserProfileProps> = ({
    user: initialUser,
    blogs,
    isLoading = false,
    isCurrentUser = false,
    onFollow,
    currentUserId = '',
}) => {
    const { logout } = useAppStore();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [activeTab, setActiveTab] = useState('blogs');
    const [isFollowModalOpen, setIsFollowModalOpen] = useState(false);
    const [modalUsers, setModalUsers] = useState<IUser[]>([]);
    const [modalTitle, setModalTitle] = useState('');
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isFollowing, setIsFollowing] = useState(false);
    const [user, setUser] = useState<IUser>(initialUser);
    const [followersCount, setFollowersCount] = useState(initialUser.followers.length);
    const [savedBlogsCount, setSavedBlogsCount] = useState(initialUser.saves?.length || 0);
    const [savedBlogs, setSavedBlogs] = useState<IBlog[]>([]);
    const [savedBlogIds, setSavedBlogIds] = useState<string[]>([]);
    const [displayBlogs, setDisplayBlogs] = useState<IBlog[]>(blogs);

    const { mutateAsync: followAndUnfollowFn } = useFollowOrUnfollowMutation();

    const {
        data: savedBlogsData,
        refetch: refetchSavedBlogs,
    } = useSavedBlogs(user._id, isCurrentUser);

    useEffect(() => {
        setDisplayBlogs(blogs);
    }, [blogs]);

    useEffect(() => {
        setUser(initialUser);
        setFollowersCount(initialUser.followers.length);
        setSavedBlogsCount(initialUser.saves?.length || 0);
        setSavedBlogIds(
            initialUser.saves?.map(s => s.toString()).filter(Boolean) || []
        );
    }, [initialUser]);

    useEffect(() => {
        if (savedBlogsData && isCurrentUser) {
            setSavedBlogs(savedBlogsData);

            const savedIds = savedBlogsData
                .map((blog: IBlog) => blog._id)
                .filter(Boolean);

            setSavedBlogIds(savedIds);
            setSavedBlogsCount(savedIds.length);
        }
    }, [savedBlogsData, isCurrentUser]);

    useEffect(() => {
        if (!user.followers || !currentUserId) {
            setIsFollowing(false);
            return;
        }

        const following = (user.followers as (string | IUser)[]).some(
            follower => idOf(follower) === currentUserId
        );

        setIsFollowing(following);
    }, [user.followers, currentUserId]);

    useEffect(() => {
        const handleBlogSaved = (event: Event) => {
            const customEvent = event as CustomEvent<{
                blogId: string;
                isSaved: boolean;
            }>;

            const { blogId, isSaved } = customEvent.detail;

            if (!blogId) return;

            setSavedBlogIds(prev => {
                if (isSaved) {
                    return prev.includes(blogId) ? prev : [...prev, blogId];
                }

                return prev.filter(id => id !== blogId);
            });

            setUser(prev => {
                const currentSaves = prev.saves || [];

                const updatedSaves = isSaved
                    ? currentSaves.some(id => id.toString() === blogId)
                        ? currentSaves
                        : [...currentSaves, blogId]
                    : currentSaves.filter(id => id.toString() !== blogId);

                return {
                    ...prev,
                    saves: updatedSaves,
                };
            });

            if (activeTab === 'saved' && isCurrentUser) {
                refetchSavedBlogs();
            }
        };

        window.addEventListener('blogSaved', handleBlogSaved);

        return () => {
            window.removeEventListener('blogSaved', handleBlogSaved);
        };
    }, [activeTab, isCurrentUser, refetchSavedBlogs]);

    useEffect(() => {
        setSavedBlogsCount(savedBlogIds.length);
    }, [savedBlogIds]);

    const handleFollowAndUnfollow = async () => {
        if (!currentUserId) {
            toast.error('Please login to follow users');
            return;
        }

        const previousState = isFollowing;
        const previousCount = followersCount;

        setIsFollowing(!previousState);
        setFollowersCount(prev =>
            Math.max(0, previousState ? prev - 1 : prev + 1)
        );

        try {
            await followAndUnfollowFn({
                targetUserId: user._id,
                currentUserId,
                isCurrentlyFollowing: previousState,
            });

            // Refetch instead of appending an id ourselves: the dialog can only
            // render populated followers, and the server already sends them so.
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.PROFILE.BY_ID(user._id),
                }),
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.PROFILE.ME,
                }),
            ]);

            toast.success(
                previousState
                    ? 'Unfollowed successfully!'
                    : 'Followed successfully!'
            );

            onFollow?.();
        } catch (error) {
            setIsFollowing(previousState);
            setFollowersCount(previousCount);
            console.error('Follow/Unfollow failed:', error);
        }
    };

    // Followers and following arrive populated; ids without user data cannot be
    // rendered in the dialog, so they are skipped instead of fetched.
    const populatedUsers = (ids: (string | IUser)[]) =>
        ids.filter((person): person is IUser => typeof person !== 'string');

    const handleShowFollowers = () => {
        setModalUsers(populatedUsers(user.followers));
        setModalTitle('Followers');
        setIsFollowModalOpen(true);
    };

    const handleShowFollowing = () => {
        setModalUsers(populatedUsers(user.following));
        setModalTitle('Following');
        setIsFollowModalOpen(true);
    };

    const handleCloseModal = () => setIsFollowModalOpen(false);

    const handleLogout = async () => {
        try {
            await logoutUser();

            logout();

            toast.success('Logged out Successfully!');

            setTimeout(() => {
                navigate('/auth', { replace: true });
            }, 500);
        } catch {
            toast.error('Error occurred while logging out!');
        }
    };

    const savedBlogIdSet = useMemo(
        () => new Set(savedBlogIds),
        [savedBlogIds]
    );

    if (isLoading) return <ProfileSkeleton />;

    return (
        <>
            <Navbar />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 min-h-screen">
                <FollowListDialog
                    currentUser={user}
                    isOpen={isFollowModalOpen}
                    onClose={handleCloseModal}
                    title={modalTitle}
                    users={modalUsers}
                />

                <EditProfileModal
                    isOpen={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    currentPicture={user.profilePicture?.url}
                />

                <ProfileHeader
                    user={user}
                    isCurrentUser={isCurrentUser}
                    isFollowing={isFollowing}
                    followersCount={followersCount}
                    savedBlogsCount={savedBlogsCount}
                    onFollowToggle={handleFollowAndUnfollow}
                    onLogout={handleLogout}
                    onEditProfile={() => setIsEditModalOpen(true)}
                    onShowFollowers={handleShowFollowers}
                    onShowFollowing={handleShowFollowing}
                />

                <ProfileTabs
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    displayBlogs={displayBlogs}
                    savedBlogs={savedBlogs}
                    savedBlogIdSet={savedBlogIdSet}
                    user={user}
                    isCurrentUser={isCurrentUser}
                />
            </div>
        </>
    );
};

export default UserProfile;
