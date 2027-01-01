import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { TransferTokenDto } from './transfer-token.dto';

const transfer = { toAccountId: '0.0.2', tokenId: '0.0.3', amount: 1 };
const sender = { fromAccountId: '0.0.1', fromPrivateKey: 'key' };

// The names of the properties that the validation of the DTO refuses.
async function refused(body: object) {
  const errors = await validate(plainToInstance(TransferTokenDto, body));
  return errors.map((error) => error.property);
}

describe('TransferTokenDto, the sender', () => {
  it('is accepted with its private key', async () => {
    expect(await refused({ ...transfer, ...sender })).toEqual([]);
  });

  it('can be left out: the operator sends', async () => {
    expect(await refused(transfer)).toEqual([]);
  });

  it.each([
    { given: 'fromAccountId', missing: 'fromPrivateKey' },
    { given: 'fromPrivateKey', missing: 'fromAccountId' },
  ] as const)(
    'is refused with $given but no $missing',
    async ({ given, missing }) => {
      expect(await refused({ ...transfer, [given]: sender[given] })).toEqual([
        missing,
      ]);
    },
  );
});
