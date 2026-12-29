import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { errors } from 'jose';
import { ACCESS_RULE, AccessRule } from './access';
import { Caller, TokenVerifier } from './token-verifier';

// What jose says when the token itself is wrong. Any other failure means that
// the signing keys could not be read.
const TOKEN_ERRORS = new Set([
  'ERR_JOSE_ALG_NOT_ALLOWED',
  'ERR_JOSE_NOT_SUPPORTED',
  'ERR_JWKS_NO_MATCHING_KEY',
  'ERR_JWS_INVALID',
  'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
  'ERR_JWT_CLAIM_VALIDATION_FAILED',
  'ERR_JWT_EXPIRED',
  'ERR_JWT_INVALID',
]);

// Lets a request through only if the rule of its route allows the caller. A
// route without a rule is closed to everyone.
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: TokenVerifier,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rule = this.reflector.get<AccessRule | undefined>(
      ACCESS_RULE,
      context.getHandler(),
    );
    if (rule === 'public') {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ headers: { authorization?: string } }>();
    const caller = await this.identify(request.headers.authorization);
    if (!isAllowed(caller, rule)) {
      throw new ForbiddenException('Your account is not allowed to do this.');
    }
    return true;
  }

  private async identify(authorization?: string): Promise<Caller> {
    const token = /^Bearer (\S+)$/i.exec(authorization ?? '')?.[1];
    if (!token) {
      throw new UnauthorizedException('Sign in first.');
    }

    try {
      return await this.verifier.verify(token);
    } catch (error) {
      if (error instanceof errors.JOSEError && TOKEN_ERRORS.has(error.code)) {
        throw new UnauthorizedException('The token is not valid.');
      }
      throw new ServiceUnavailableException(
        'The sign-in service cannot be reached.',
      );
    }
  }
}

function isAllowed(caller: Caller, rule: AccessRule | undefined): boolean {
  if (rule === 'writer') {
    return caller.roles.includes('writer');
  }
  if (rule === 'reader') {
    return caller.roles.includes('reader') || caller.roles.includes('writer');
  }
  return false;
}
