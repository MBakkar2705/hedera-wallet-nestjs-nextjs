import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Access } from './auth/access';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // No rate limit: Compose calls this route to check the health of the backend.
  @SkipThrottle()
  @Access('public')
  @Get()
  @ApiOperation({
    summary: 'Default API route – verifies backend is reachable',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns a basic confirmation string',
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
