export { rateLimitMiddleware as middleware } from './backend/middleware/rate-limit';
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
