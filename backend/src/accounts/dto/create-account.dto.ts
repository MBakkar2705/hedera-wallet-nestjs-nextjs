import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Max, Min } from 'class-validator';

export class CreateAccountDto {
  @ApiProperty({
    example: 10,
    description: 'Initial HBAR balance for the new account',
    minimum: 0,
    maximum: 10,
    type: Number,
  })
  @IsNumber()
  @Min(0)
  @Max(10)
  initialBalance!: number;
}
