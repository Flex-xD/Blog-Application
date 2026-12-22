import { motion } from 'framer-motion';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Pencil,
    Bookmark,
    UserPlus,
    Users,
    Mail,
    LucideLogOut,
    Check,
} from 'lucide-react';
import type { IUser } from '@/types';

interface ProfileHeaderProps {
    user: IUser;
    isCurrentUser: boolean;
    isFollowing: boolean;
    followersCount: number;
    savedBlogsCount: number;
    onFollowToggle: () => void;
    onLogout: () => void;
    onEditProfile: () => void;
    onShowFollowers: () => void;
    onShowFollowing: () => void;
}

export const ProfileHeader = ({
    user,
    isCurrentUser,
    isFollowing,
    followersCount,
    savedBlogsCount,
    onFollowToggle,
    onLogout,
    onEditProfile,
    onShowFollowers,
    onShowFollowing,
}: ProfileHeaderProps) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-sm border border-gray-100 mb-8"
    >
        <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-shrink-0 relative">
                <Avatar className="h-28 w-28 md:h-36 md:w-36 border-4 border-white shadow-lg">
                    <AvatarImage
                        src={user.profilePicture?.url || ''}
                        alt={user.username}
                        className="object-cover"
                    />

                    <AvatarFallback className="text-3xl font-bold bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-600">
                        {user.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>

                {isCurrentUser && (
                    <button
                        onClick={onEditProfile}
                        className="absolute -bottom-2 -right-2 bg-white p-2 rounded-full shadow-md border border-gray-200 hover:bg-gray-50 transition-colors duration-200"
                    >
                        <Pencil className="h-4 w-4 text-indigo-600" />
                    </button>
                )}
            </div>

            <div className="flex-1 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                            {user.username}
                        </h1>

                        <p className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4" />
                            {user.email}
                        </p>
                    </div>

                    <div className="flex gap-3">
                        {isCurrentUser ? (
                            <>
                                <Button
                                    variant="outline"
                                    onClick={onLogout}
                                    className="gap-2 shadow-sm border-gray-300 hover:bg-gray-50 transition-colors duration-200"
                                >
                                    <LucideLogOut className="h-4 w-4" />
                                    Logout
                                </Button>

                                <Button
                                    onClick={onEditProfile}
                                    className="gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg transition-all duration-200"
                                >
                                    <Pencil className="h-4 w-4" />
                                    Edit Profile
                                </Button>
                            </>
                        ) : (
                            <Button
                                onClick={onFollowToggle}
                                variant={isFollowing ? 'outline' : 'default'}
                                className={`gap-2 transition-all duration-200 ${
                                    isFollowing
                                        ? 'border-indigo-600 text-indigo-600 hover:bg-indigo-50'
                                        : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg'
                                }`}
                            >
                                {isFollowing ? (
                                    <>
                                        <Check className="h-4 w-4" />
                                        Following
                                    </>
                                ) : (
                                    <>
                                        <UserPlus className="h-4 w-4" />
                                        Follow
                                    </>
                                )}
                            </Button>
                        )}
                    </div>
                </div>

                {user.bio && (
                    <p className="text-gray-700 max-w-prose leading-relaxed text-lg">
                        {user.bio}
                    </p>
                )}

                <div className="flex flex-wrap gap-4 pt-2">
                    <button
                        onClick={onShowFollowers}
                        className="flex items-center gap-3 bg-white px-4 py-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:shadow-md transition-all duration-200 cursor-pointer group"
                    >
                        <div className="p-2 rounded-full bg-indigo-50 group-hover:bg-indigo-100 transition-colors duration-200">
                            <Users className="h-4 w-4 text-indigo-600" />
                        </div>

                        <div className="text-left">
                            <p className="font-semibold text-gray-900 text-lg">
                                {followersCount}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Followers
                            </p>
                        </div>
                    </button>

                    <button
                        onClick={onShowFollowing}
                        className="flex items-center gap-3 bg-white px-4 py-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:shadow-md transition-all duration-200 cursor-pointer group"
                    >
                        <div className="p-2 rounded-full bg-indigo-50 group-hover:bg-indigo-100 transition-colors duration-200">
                            <Users className="h-4 w-4 text-indigo-600" />
                        </div>

                        <div className="text-left">
                            <p className="font-semibold text-gray-900 text-lg">
                                {user.following.length}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Following
                            </p>
                        </div>
                    </button>

                    <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-lg border border-gray-200">
                        <div className="p-2 rounded-full bg-indigo-50">
                            <Bookmark className="h-4 w-4 text-indigo-600" />
                        </div>

                        <div>
                            <p className="font-semibold text-gray-900 text-lg">
                                {savedBlogsCount}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Saved
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </motion.div>
);

export default ProfileHeader;
