import { Skeleton } from '@/components/ui/skeleton';
import Navbar from '@/pages/NormalComponents/Navbar';

export const ProfileSkeleton = () => (
    <>
        <Navbar />

        <div className="max-w-6xl mx-auto px-4 py-6">
            <Skeleton className="h-36 w-36 rounded-full mb-6 mx-auto" />
            <Skeleton className="h-6 w-1/3 mb-2 mx-auto" />
            <Skeleton className="h-4 w-1/2 mx-auto" />

            <div className="space-y-4 mt-6">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
            </div>
        </div>
    </>
);

export default ProfileSkeleton;
