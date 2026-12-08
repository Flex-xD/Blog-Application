import { QUERY_KEYS } from '@/constants/queryKeys';
import { getPublicProfile } from '@/api/social';
import type { IUser } from '@/types';
import { useQuery } from '@tanstack/react-query';
import type { AxiosError } from 'axios';

export const usePublicProfileData = (userId?: string) =>
    useQuery<IUser, AxiosError>({
        queryKey: QUERY_KEYS.PROFILE.BY_ID(userId ?? ''),
        enabled: Boolean(userId),
        queryFn: async (): Promise<IUser> => {
            return getPublicProfile(userId as string);
        },
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });
