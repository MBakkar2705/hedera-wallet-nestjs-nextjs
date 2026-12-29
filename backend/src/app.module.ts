import { Module, ValidationPipe } from '@nestjs/common';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createRemoteJWKSet } from 'jose';
import {
  getAuthAudience,
  getAuthIssuer,
  getAuthJwksUrl,
  getDatabasePath,
} from './config';
import { AuthGuard } from './auth/auth.guard';
import { TokenVerifier } from './auth/token-verifier';
import { rateLimitOptions } from './rate-limit';
import { AccountsModule } from './accounts/accounts.module';
import { TokensModule } from './tokens/tokens.module';
import { TopicsModule } from './topics/topics.module';
import { HederaModule } from './hedera/hedera.module';

@Module({
  imports: [
    HederaModule,
    ThrottlerModule.forRoot(rateLimitOptions),
    // forRootAsync: the path is read when the application starts, not when this file is imported.
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'sqlite',
        database: getDatabasePath(),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),
    AccountsModule,
    TokensModule,
    TopicsModule,
  ],

  controllers: [AppController],
  providers: [
    AppService,
    // Refuses with a 429 the client that sends too many requests. It runs before
    // the validation, so a refused body counts too.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Then refuses a caller that the rule of the route does not allow. It comes
    // after the limit, so a refused request counts too.
    { provide: APP_GUARD, useClass: AuthGuard },
    // The keys are fetched from Keycloak when the first token arrives, then kept.
    {
      provide: TokenVerifier,
      useFactory: () =>
        new TokenVerifier(
          createRemoteJWKSet(new URL(getAuthJwksUrl())),
          getAuthIssuer(),
          getAuthAudience(),
        ),
    },
    // Applies the class-validator decorators of the DTOs to every request body
    // and query. A property without a decorator is not ignored: the request
    // gets a 400.
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    },
  ],
})
export class AppModule {}
