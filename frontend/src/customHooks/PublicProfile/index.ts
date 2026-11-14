import { USER_ENDPOINTS } from '@/constants/constants';
import { QUERY_KEYS } from '@/constants/queryKeys';
import apiClient from '@/utility/axiosClient';
import type { IUser } from '@/types';
import { useQuery } from '@tanstack/react-query';
import type { AxiosError } from 'axios';

interface PublicProfileResponse {
    data: IUser;
}

export const usePublicProfileData = (userId?: string) =>
    useQuery<IUser, AxiosError>({
        queryKey: QUERY_KEYS.PROFILE.BY_ID(userId ?? ''),
        enabled: Boolean(userId),
        queryFn: async (): Promise<IUser> => {
            const { data } = await apiClient.get<PublicProfileResponse>(
                USER_ENDPOINTS.BY_ID(userId as string)
            );
            return data.data;
        },
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });