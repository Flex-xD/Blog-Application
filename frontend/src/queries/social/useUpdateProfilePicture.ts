import { QUERY_KEYS } from '@/constants/queryKeys';
import { updateProfilePicture } from '@/api/social';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useUpdateProfilePicture = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (file: File) => {
            console.log('Sending file to backend:', file.name, file.size, file.type);

            const response = await updateProfilePicture(file);
            return response;
        },
        onSuccess: (data) => {
            if (data.success && data.data.profilePicture) {
                toast.success(data.msg);
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PROFILE.ME });
            } else {
                console.error('No profile picture data in response:', data);
                toast.error('Profile picture upload failed: No image data returned');
            }
        },
        onError: (error: any) => {
            console.error('Profile picture upload error:', error);
            toast.error(error.response?.data?.msg || 'Failed to update profile picture');
        },
    });
};
