import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { IUser } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import useFollowOrUnfollowMutation from '@/queries/social/useFollowOrUnfollowMutation';

interface FollowListDialogProps {
    currentUser: IUser;
    isOpen: boolean;
    onClose: () => void;
    title: string;
    users: IUser[];
}

const idOf = (entry: string | IUser): string =>
    typeof entry === 'string' ? entry : entry._id;

const FollowListDialog = ({
    currentUser,
    isOpen,
    onClose,
    title,
    users,
}: FollowListDialogProps) => {
    const { mutateAsync: followOrUnfollow } = useFollowOrUnfollowMutation();
    const [overrides, setOverrides] = useState<Record<string, boolean>>({});
    const [pendingId, setPendingId] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) setOverrides({});
    }, [isOpen]);

    const followingIds = useMemo(() => {
        const ids = new Set<string>();
        for (const entry of currentUser.following as (string | IUser)[]) {
            ids.add(idOf(entry));
        }
        return ids;
    }, [currentUser.following]);

    const follows = (userId: string): boolean =>
        overrides[userId] ?? followingIds.has(userId);

    const handleToggle = async (user: IUser) => {
        if (user._id === currentUser._id || pendingId === user._id) return;

        const wasFollowing = follows(user._id);
        setOverrides((prev) => ({ ...prev, [user._id]: !wasFollowing }));
        setPendingId(user._id);

        try {
            await followOrUnfollow({
                targetUserId: user._id,
                currentUserId: currentUser._id,
                isCurrentlyFollowing: wasFollowing,
            });
        } catch {
            setOverrides((prev) => ({ ...prev, [user._id]: wasFollowing }));
        } finally {
            setPendingId(null);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[85vh] gap-0 overflow-hidden p-0 sm:max-w-md">
                <DialogHeader className="border-b border-border px-5 py-4">
                    <DialogTitle className="font-serif text-xl">{title}</DialogTitle>
                    <DialogDescription className="text-sm text-muted-foreground">
                        {users.length} {users.length === 1 ? 'person' : 'people'}
                    </DialogDescription>
                </DialogHeader>

                <div className="custom-scrollbar max-h-[62vh] overflow-y-auto">
                    {users.length === 0 ? (
                        <p className="px-5 py-10 text-sm text-muted-foreground">
                            {title === 'Followers'
                                ? 'No one follows this account yet.'
                                : 'Not following anyone yet.'}
                        </p>
                    ) : (
                        <ul className="divide-y divide-border">
                            {users.map((user) => {
                                const isSelf = user._id === currentUser._id;
                                const isFollowing = follows(user._id);

                                return (
                                    <li
                                        key={user._id}
                                        className="relative flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-accent/40"
                                    >
                                        <Avatar className="size-10 shrink-0">
                                            <AvatarImage
                                                src={user.profilePicture?.url}
                                                alt=""
                                                className="object-cover"
                                            />
                                            <AvatarFallback className="bg-muted text-sm text-muted-foreground">
                                                {user.username.charAt(0).toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>

                                        <div className="min-w-0 flex-1">
                                            {isSelf ? (
                                                <p className="truncate text-sm font-medium">
                                                    {user.username}
                                                </p>
                                            ) : (
                                                <Link
                                                    to={`/u/${user._id}`}
                                                    className="block truncate text-sm font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                                >
                                                    {user.username}
                                                </Link>
                                            )}
                                            {user.bio && (
                                                <p className="truncate text-sm text-muted-foreground">
                                                    {user.bio}
                                                </p>
                                            )}
                                        </div>

                                        {isSelf ? (
                                            <span className="shrink-0 text-sm text-muted-foreground">
                                                You
                                            </span>
                                        ) : (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={isFollowing ? 'ghost' : 'outline'}
                                                onClick={() => handleToggle(user)}
                                                disabled={pendingId === user._id}
                                                className={
                                                    isFollowing
                                                        ? 'relative z-10 min-w-24 shrink-0 text-muted-foreground'
                                                        : 'relative z-10 min-w-24 shrink-0'
                                                }
                                            >
                                                {isFollowing ? 'Following' : 'Follow'}
                                            </Button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default FollowListDialog;