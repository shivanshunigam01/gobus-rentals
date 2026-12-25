import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";

const messageOf = (error: unknown) => (error instanceof Error && error.message ? error.message : "Something went wrong. Please try again.");

/** Signed-out visitors and missing pages have their own screens, so they do not need a message. */
const isExpected = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 404);

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (typeof window === "undefined" || isExpected(error)) return;
      // One id, so several failed requests show a single message.
      toast.error(messageOf(error), { id: "load-error" });
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      // Screens with their own message keep it; every other failed save still tells the user.
      if (!mutation.options.onError) toast.error(messageOf(error));
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      retry: 1,
    },
  },
});
