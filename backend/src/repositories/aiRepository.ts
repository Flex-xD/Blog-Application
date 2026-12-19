import axios from "axios";

/** The one outbound AI call: an OpenRouter chat completion. */

export interface OpenRouterResponse {
    choices?: Array<{
        message?: {
            content?: string;
        };
    }>;
}

export const requestChatCompletion = async ({
    systemPrompt,
    userPrompt,
    maxTokens,
    temperature,
    timeoutMs,
}: {
    systemPrompt: string;
    userPrompt: string;
    maxTokens?: number;
    temperature?: number;
    timeoutMs: number;
}): Promise<OpenRouterResponse> => {
    const { data } = await axios.post<OpenRouterResponse>(
        "https://openrouter.ai/api/v1/chat/completions",
        {
            model: "openai/gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt },
            ],
            ...(maxTokens !== undefined ? { max_tokens: maxTokens } : {}),
            ...(temperature !== undefined ? { temperature } : {}),
        },
        {
            headers: {
                Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json",
            },
            timeout: timeoutMs,
        }
    );

    return data;
};
