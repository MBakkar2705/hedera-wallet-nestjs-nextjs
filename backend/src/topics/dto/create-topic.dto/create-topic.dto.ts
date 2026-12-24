import { IsByteLength, IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTopicDto {
  @ApiPropertyOptional({
    description:
      'Optional memo attached to the topic, at most 100 bytes in UTF-8',
  })
  @IsOptional()
  @IsString()
  @IsByteLength(0, 100, { message: 'memo must be at most 100 bytes in UTF-8' })
  memo?: string;
}
