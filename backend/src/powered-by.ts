import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';

// Express adds the header "X-Powered-By: Express" to every response.
// It tells the framework to whoever reads it and the application does not use it.
export function disablePoweredByHeader(app: INestApplication): void {
  (app as NestExpressApplication).disable('x-powered-by');
}
