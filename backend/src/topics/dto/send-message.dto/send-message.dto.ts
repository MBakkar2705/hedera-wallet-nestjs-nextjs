import { IsByteLength, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty({
    description:
      'Message content to publish to topic, at most 1024 bytes in UTF-8',
  })
  @IsString()
  @IsByteLength(0, 1024, {
    message: 'message must be at most 1024 bytes in UTF-8',
  })
  message!: string;
}
