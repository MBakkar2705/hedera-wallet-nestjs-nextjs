import { minutes, ThrottlerModuleOptions } from '@nestjs/throttler';

// Every route, unless it says otherwise: 60 requests per minute, counted for
// each route and each client address.
export const rateLimitOptions: ThrottlerModuleOptions = {
  throttlers: [{ ttl: minutes(1), limit: 60 }],
  errorMessage: 'Too many requests. Wait a minute and try again.',
};

// For the routes that make the operator pay: 10 requests per minute.
export const PAID_ROUTE_LIMIT = { default: { ttl: minutes(1), limit: 10 } };
