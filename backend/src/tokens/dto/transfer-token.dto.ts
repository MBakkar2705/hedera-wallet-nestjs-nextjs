import { IsString, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// The sender and its key come together, or are both left out.
function hasSender(dto: TransferTokenDto) {
  return dto.fromAccountId !== undefined || dto.fromPrivateKey !== undefined;
}

export class TransferTokenDto {
  @ApiPropertyOptional({
    example: '0.0.1234',
    description:
      'Sender Hedera Account ID. Leave it out, with fromPrivateKey, to send from the operator',
  })
  @ValidateIf(hasSender)
  @IsString()
  fromAccountId?: string;

  @ApiPropertyOptional({
    example: '302e020100300506032b657004220420...',
    description:
      'Sender private key: DER, or 64 hexadecimal characters (the key type is then read from the account on Hedera). Leave it out, with fromAccountId, to send from the operator',
  })
  @ValidateIf(hasSender)
  @IsString()
  fromPrivateKey?: string;

  @ApiProperty({
    example: '0.0.5678',
    description: 'Recipient Hedera Account ID',
  })
  @IsString()
  toAccountId!: string;

  @ApiProperty({ example: '0.0.9999', description: 'Token ID to transfer' })
  @IsString()
  tokenId!: string;

  @ApiProperty({
    example: 100,
    description: 'Amount of tokens to transfer',
    minimum: 1,
    maximum: 1_000_000_000,
  })
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  amount!: number;
}
