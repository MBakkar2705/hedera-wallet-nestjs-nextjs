import { applyDecorators, SetMetadata } from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiServiceUnavailableResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

// Who may call a route. A writer may also read.
export type AccessRule = 'public' | 'reader' | 'writer';

export const ACCESS_RULE = 'accessRule';

// What the guard may answer on a protected route, announced in Swagger.
const REFUSALS = [
  ApiUnauthorizedResponse({
    description: 'No token, or a token that is not valid',
  }),
  ApiForbiddenResponse({
    description: 'The account does not have the needed role',
  }),
  ApiServiceUnavailableResponse({
    description: 'The sign-in service cannot be reached',
  }),
];

export const Access = (rule: AccessRule) =>
  applyDecorators(
    SetMetadata(ACCESS_RULE, rule),
    ...(rule === 'public' ? [] : REFUSALS),
  );
