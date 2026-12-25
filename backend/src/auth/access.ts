import { SetMetadata } from '@nestjs/common';

// Who may call a route. A writer may also read.
export type AccessRule = 'public' | 'reader' | 'writer';

export const ACCESS_RULE = 'accessRule';

export const Access = (rule: AccessRule) => SetMetadata(ACCESS_RULE, rule);
