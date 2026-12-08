import { useQuery } from "@tanstack/react-query";
import { getTrendingTopics } from "@/api/social";
import type { TrendingTopic } from "@/api/social";
import { QUERY_KEYS } from "@/constants/queryKeys";
import type { AxiosError } from "axios";

export type { TrendingTopic };

interface TrendingTopicsData {
    data: TrendingTopic[];
}

const useTrendingTopics = () => {
    return useQuery<TrendingTopicsData, AxiosError>({
        queryKey: QUERY_KEYS.SOCIAL.TRENDING, // you can define a key like this
        queryFn: async (): Promise<TrendingTopicsData> => {
            const response = await getTrendingTopics();

            const topicsWithId = response.data.map((topic, index) => ({
                ...topic,
                id: topic.name + index,
            }));

            return { data: topicsWithId };
        },
        staleTime: 5 * 60 * 1000, 
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });
};

export default useTrendingTopics;
