import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Protect only application routes and API routes. Do NOT protect sign-in/sign-up pages
// otherwise the middleware will redirect those pages to sign-in and cause a redirect loop.
const isProtectedRoute = createRouteMatcher(["/", "/api/(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
