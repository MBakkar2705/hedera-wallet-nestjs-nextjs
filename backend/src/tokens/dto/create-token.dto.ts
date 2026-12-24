import { IsByteLength, IsString, IsInt, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTokenDto {
  @ApiProperty({
    example: 'MyToken',
    description: 'Name of the token, at most 100 bytes in UTF-8',
  })
  @IsString()
  @IsByteLength(0, 100, { message: 'name must be at most 100 bytes in UTF-8' })
  name!: string;

  @ApiProperty({
    example: 'MTK',
    description: 'Symbol of the token, at most 100 bytes in UTF-8',
  })
  @IsString()
  @IsByteLength(0, 100, {
    message: 'symbol must be at most 100 bytes in UTF-8',
  })
  symbol!: string;

  @ApiProperty({
    example: 1000,
    description: 'Initial supply of the token',
    minimum: 1,
    maximum: 1_000_000_000,
  })
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  initialSupply!: number;
}
