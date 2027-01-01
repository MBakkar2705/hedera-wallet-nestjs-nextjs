import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  Client,
  AccountId,
  TokenCreateTransaction,
  TokenAssociateTransaction,
  TransferTransaction,
  TokenId,
} from '@hashgraph/sdk';

import { CreateTokenDto } from './dto/create-token.dto';
import { AssociateTokenDto } from './dto/associate-token.dto';
import { TransferTokenDto } from './dto/transfer-token.dto';
import { ListTokensQueryDto } from './dto/list-tokens-query.dto';
import { readPrivateKey } from '../hedera/read-private-key';

import { TokenEntity } from './entities/token.entity';
import { AssociationEntity } from './entities/association.entity';
import { TokenTransferEntity } from './entities/token-transfer.entity';

@Injectable()
export class TokensService {
  constructor(
    // The shared client is closed by HederaModule, not here.
    @Inject('HEDERA_CLIENT') private readonly client: Client,

    @InjectRepository(TokenEntity)
    private readonly tokenRepo: Repository<TokenEntity>,

    @InjectRepository(AssociationEntity)
    private readonly associationRepo: Repository<AssociationEntity>,

    @InjectRepository(TokenTransferEntity)
    private readonly tokenTransferRepo: Repository<TokenTransferEntity>,
  ) {}

  async createToken(dto: CreateTokenDto) {
    const { name, symbol, initialSupply } = dto;

    const operatorAccountId = this.client.operatorAccountId;
    const operatorPublicKey = this.client.operatorPublicKey;

    if (!operatorAccountId || !operatorPublicKey) {
      throw new Error('Operator credentials not properly initialized');
    }

    const transaction = new TokenCreateTransaction()
      .setTokenName(name)
      .setTokenSymbol(symbol)
      .setInitialSupply(initialSupply)
      .setDecimals(0)
      .setTreasuryAccountId(operatorAccountId)
      .setAdminKey(operatorPublicKey);

    const txResponse = await transaction.execute(this.client);
    const receipt = await txResponse.getReceipt(this.client);

    if (!receipt.tokenId) {
      throw new Error('Token creation failed: tokenId missing in receipt');
    }

    const tokenId = receipt.tokenId.toString();

    await this.tokenRepo.save({ tokenId, name, symbol, initialSupply });

    return { tokenId, name, symbol, initialSupply };
  }

  async listTokens({ page, limit }: ListTokensQueryDto) {
    // Newest first. The id breaks the tie between tokens saved in the same second.
    const [tokens, total] = await this.tokenRepo.findAndCount({
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items: tokens.map(
        ({ tokenId, name, symbol, initialSupply, createdAt }) => ({
          tokenId,
          name,
          symbol,
          initialSupply,
          createdAt,
        }),
      ),
      page,
      limit,
      total,
    };
  }

  async associateToken(dto: AssociateTokenDto) {
    const { accountId, privateKey, tokenId } = dto;

    const transaction = new TokenAssociateTransaction()
      .setAccountId(AccountId.fromString(accountId))
      .setTokenIds([TokenId.fromString(tokenId)]);

    const key = await readPrivateKey(this.client, accountId, privateKey);
    const signedTx = await transaction.freezeWith(this.client).sign(key);

    const txResponse = await signedTx.execute(this.client);
    const receipt = await txResponse.getReceipt(this.client);

    if (receipt.status.toString() !== 'SUCCESS') {
      throw new Error(`Association failed: ${receipt.status.toString()}`);
    }

    await this.associationRepo.save({
      accountId,
      tokenId,
      status: 'ASSOCIATED',
    });

    return { status: receipt.status.toString(), accountId, tokenId };
  }

  async transferToken(dto: TransferTokenDto) {
    const { fromPrivateKey, toAccountId, tokenId, amount } = dto;

    // Without a sender, the operator sends: its key stays in Vault.
    const fromAccountId =
      dto.fromAccountId ?? this.client.operatorAccountId?.toString();
    if (fromAccountId === undefined) {
      throw new Error('Operator credentials not properly initialized');
    }

    const transaction = new TransferTransaction()
      .addTokenTransfer(
        TokenId.fromString(tokenId),
        AccountId.fromString(fromAccountId),
        -amount,
      )
      .addTokenTransfer(
        TokenId.fromString(tokenId),
        AccountId.fromString(toAccountId),
        amount,
      );

    // execute() signs with the operator. Another sender also signs with its
    // own key.
    if (fromPrivateKey !== undefined) {
      const key = await readPrivateKey(
        this.client,
        fromAccountId,
        fromPrivateKey,
      );
      await transaction.freezeWith(this.client).sign(key);
    }

    const txResponse = await transaction.execute(this.client);
    const receipt = await txResponse.getReceipt(this.client);

    if (receipt.status.toString() !== 'SUCCESS') {
      throw new Error(`Token transfer failed: ${receipt.status.toString()}`);
    }

    await this.tokenTransferRepo.save({
      fromAccountId,
      toAccountId,
      tokenId,
      amount,
      transactionId: txResponse.transactionId.toString(),
    });

    return {
      status: receipt.status.toString(),
      transactionId: txResponse.transactionId.toString(),
      from: fromAccountId,
      to: toAccountId,
      tokenId,
      amount,
    };
  }
}
