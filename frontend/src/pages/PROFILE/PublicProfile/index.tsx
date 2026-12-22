import { useParams, Link } from 'react-router-dom';
import { useAppStore } from '@/store';
import { useUserProfileData } from '@/queries/auth/useUserProfileData';
import { usePublicProfileData } from '@/queries/social/usePublicProfileData';
import Navbar from '@/pages/NormalComponents/Navbar';
import { UserProfile } from '../UserProfile';
import type { IBlog } from '@/types';

export function PublicProfilePage() {
    const { id } = useParams<{ id: string }>();
    const isAuthenticated = useAppStore((state) => state.isAuthenticated);

    const { data: me } = useUserProfileData(isAuthenticated);
    const { data: person, isLoading, isError } = usePublicProfileData(id);

    const awaitingMe = isAuthenticated && !me;

    if (isLoading || awaitingMe) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background">
                <div
                    role="status"
                    aria-label="Loading profile"
                    className="size-8 animate-spin rounded-full border-2 border-border border-t-foreground"
                />
            </main>
        );
    }

    if (isError || !person) {
        return (
            <>
                <Navbar />
                <main className="mx-auto min-h-screen max-w-3xl bg-background px-6 py-16 sm:px-8">
                    <p className="font-serif text-2xl">This person isn't here.</p>
                    <p className="mt-2 max-w-prose text-sm text-muted-foreground">
                        The account may have been deleted, or the link may be wrong.
                    </p>
                    <Link
                        to="/feed"
                        className="mt-6 inline-block text-sm font-medium underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
                    >
                        Back to the feed
                    </Link>
                </main>
            </>
        );
    }

    const blogs = (person.userBlogs ?? []) as unknown as IBlog[];

    return (
        <UserProfile
            user={{
                ...person,
                profilePicture:
                    typeof person.profilePicture === 'object' && person.profilePicture !== null
                        ? person.profilePicture
                        : undefined,
            }}
            blogs={blogs}
            isCurrentUser={Boolean(me && me._id === person._id)}
            currentUserId={me?._id}
        />
    );
}