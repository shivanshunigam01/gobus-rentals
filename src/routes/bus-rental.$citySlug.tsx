import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old address; each city now has its own page at /{city}. */
export const Route = createFileRoute("/bus-rental/$citySlug")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/$seoSlug", params: { seoSlug: params.citySlug }, statusCode: 301, replace: true });
  },
});
