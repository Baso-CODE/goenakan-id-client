import { apiUrl } from "@/app/utils/ApiUrl";

interface SubscribeNewsletterInput {
  email: string;
  consent: boolean;
  locale: "id" | "en";
}

interface NewsletterApiResponse {
  success: boolean;
  message: string;
  data?: {
    unsubscribeToken?: string;
  };
}

async function newsletterRequest(
  endpoint: string,
  body: object,
): Promise<NewsletterApiResponse> {
  if (!apiUrl) {
    throw new Error("API URL is not configured.");
  }

  const response = await fetch(
    `${apiUrl.replace(/\/+$/, "")}/newsletter/${endpoint}`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(body),

      cache: "no-store",

      signal: AbortSignal.timeout(45000),
    },
  );

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("RATE_LIMITED");
    }

    if (response.status === 400) {
      throw new Error("INVALID_REQUEST");
    }

    throw new Error("REQUEST_FAILED");
  }

  const result = (await response.json()) as NewsletterApiResponse;

  if (!result.success) {
    throw new Error("REQUEST_FAILED");
  }

  return result;
}

export function subscribeNewsletter(input: SubscribeNewsletterInput) {
  return newsletterRequest("subscribe", input);
}

export function confirmNewsletter(token: string) {
  return newsletterRequest("confirm", { token });
}

export function unsubscribeNewsletter(token: string) {
  return newsletterRequest("unsubscribe", { token });
}
