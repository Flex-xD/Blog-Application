import { QUERY_KEYS } from '@/constants/queryKeys';
import { updateProfilePicture } from '@/api/social';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';

export const useUpdateProfilePicture = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (file: File) => {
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
        onError: (error: unknown) => {
            console.error('Profile picture upload error:', error);

            const message =
                axios.isAxiosError<{ msg?: string }>(error)
                    ? error.response?.data?.msg
                    : undefined;

            toast.error(message || 'Failed to update profile picture');
        },
    });
};
