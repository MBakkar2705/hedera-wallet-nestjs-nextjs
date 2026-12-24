import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateAccountDto } from './accounts/dto/create-account.dto';
import { TransferHbarDto } from './accounts/dto/transfer-hbar.dto';
import { CreateTokenDto } from './tokens/dto/create-token.dto';
import { TransferTokenDto } from './tokens/dto/transfer-token.dto';
import { CreateTopicDto } from './topics/dto/create-topic.dto/create-topic.dto';
import { SendMessageDto } from './topics/dto/send-message.dto/send-message.dto';

// The names of the properties that the validation of the DTO refuses.
async function refused(dto: new () => object, body: object) {
  const errors = await validate(plainToInstance(dto, body));
  return errors.map((error) => error.property);
}

const account = { fromAccountId: '0.0.1', fromPrivateKey: 'key' };
const hbar = { ...account, toAccountId: '0.0.2' };
const transfer = { ...hbar, tokenId: '0.0.3' };
const token = { name: 'Token', symbol: 'TKN', initialSupply: 1 };

describe('Upper bounds of the numbers', () => {
  it.each([
    {
      label: 'the initial balance of an account',
      dto: CreateAccountDto,
      body: {},
      field: 'initialBalance',
      max: 10,
      over: 10.00000001,
    },
    {
      label: 'the amount of an HBAR transfer',
      dto: TransferHbarDto,
      body: hbar,
      field: 'amount',
      max: 100,
      over: 100.00000001,
    },
    {
      label: 'the initial supply of a token',
      dto: CreateTokenDto,
      body: token,
      field: 'initialSupply',
      max: 1_000_000_000,
      over: 1_000_000_001,
    },
    {
      label: 'the amount of a token transfer',
      dto: TransferTokenDto,
      body: transfer,
      field: 'amount',
      max: 1_000_000_000,
      over: 1_000_000_001,
    },
  ])('$label is at most $max', async ({ dto, body, field, max, over }) => {
    expect(await refused(dto, { ...body, [field]: max })).toEqual([]);
    expect(await refused(dto, { ...body, [field]: over })).toEqual([field]);
  });
});

// The limits of the texts are in bytes: "é" takes two bytes in UTF-8.
describe('Upper bounds of the texts, in bytes', () => {
  it.each([
    {
      label: 'the name of a token',
      dto: CreateTokenDto,
      body: token,
      field: 'name',
      max: 100,
    },
    {
      label: 'the symbol of a token',
      dto: CreateTokenDto,
      body: token,
      field: 'symbol',
      max: 100,
    },
    {
      label: 'the memo of a topic',
      dto: CreateTopicDto,
      body: {},
      field: 'memo',
      max: 100,
    },
    {
      label: 'a message',
      dto: SendMessageDto,
      body: {},
      field: 'message',
      max: 1024,
    },
  ])('$label is at most $max bytes', async ({ dto, body, field, max }) => {
    const check = (value: string) => refused(dto, { ...body, [field]: value });

    expect(await check('a'.repeat(max))).toEqual([]);
    expect(await check('é'.repeat(max / 2))).toEqual([]);
    expect(await check('a'.repeat(max + 1))).toEqual([field]);
    expect(await check('é'.repeat(max / 2 + 1))).toEqual([field]);
  });
});
