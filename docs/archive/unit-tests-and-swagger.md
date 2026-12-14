# Notes on the unit tests and on Swagger, as the README described them

This file keeps, unchanged, two sections of the former README: the description of the unit tests of each service, then the Swagger documentation of each module. It is a record, not a description of the current backend, and it is not updated: the figures, the coverage and the decorators are those of the time they were written. The order of the lots is in [../history.md](../history.md) and the decisions are in [../adr/README.md](../adr/README.md).

Moved from `README.md`, lines 939 to 1251, as of commit `eefbd54` (2026-11-19). The only change is in the links: those to `docs/adr/` start with `../adr/`, so that they work from this folder.

---

### Unit Testing - AppController

The file `backend/src/app.controller.spec.ts` validates the core routing and response behavior of the `AppController`.

Structure:

- Uses Jest’s `describe()` and `it()` blocks to verify basic controller responses
- Ensures that the controller is properly instantiated and returns expected values
- No external dependencies or SDK calls are involved

Error coverage :

- The controller is tested for correct instantiation and response formatting
- No conditional logic or exception handling is present in the controller itself
- The tests confirm that the controller behaves predictably under normal conditions

Execution :

pnpm run test

Outcome:

3 unit tests passed successfully. The controller is correctly wired and responds as expected, confirming the integrity of the application’s entry point

Coverage :

Jest coverage confirms full execution of app.controller.ts (100% statements, branches, functions, and lines). The file is fully tested in isolation, and all exposed routes are validated for expected behavior.


### Unit Testing – AccountsService

A dedicated file backend/src/accounts/accounts.service.spec.ts covers the main logic of the AccountsService independently from the Hedera SDK and SQLite.

Structure:

- Segmented using Jest’s describe() blocks per method:

	createAccount(), getAccountInfo(), and transferHbar()
- SDK calls are fully mocked via jest.mock('@hashgraph/sdk'), including Hbar, PrivateKey, AccountCreateTransaction, etc.
- No network or database dependency is required to run the tests

Error coverage:

- createAccount() throws if receipt.accountId is null → explicitly tested
- getAccountInfo() throws if the Hedera SDK fails → simulated and captured

Execution:

pnpm run test

Outcome: 

6 unit tests passed successfully. The service behavior is reproducible and stable in isolation. Only errors explicitly handled in code are covered.

Coverage:

Jest coverage confirms full execution of `accounts.service.ts` (100% statements, branches, functions, and lines).  
The service file is fully tested in isolation.

However, the file `account.entity.ts` shows partial coverage:  
- 90.9% statements  
- 100% branches  
- 0% functions  
- 88.88% lines  

This is due to the `createdAt` property, which is decorated with a default timestamp via TypeORM:  

@Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
createdAt: Date;

This partial coverage is acknowledged and will be addressed in future iterations.

### Unit Testing – TokensService

A dedicated file backend/src/tokens/tokens.service.spec.ts covers the full business logic of the TokensService, including creation, association, and transfer functionalities.

Structure:

- Segmented using Jest’s describe() blocks per method: createToken(), associateToken(), and transferToken()
- SDK calls are fully mocked via jest.mock('@hashgraph/sdk'), including TokenCreateTransaction, TokenAssociateTransaction, TransferTransaction, PrivateKey, etc.
- No network or database dependency is required to run the tests

Error coverage:

- createToken() throws if receipt.tokenId is null → explicitly tested
- associateToken() handles SDK error code 194 (token already associated) → simulated and validated
- Transfer paths are tested with mock status responses

Execution:

pnpm run test

Outcome: 

5 unit tests passed successfully. The service behavior is reproducible and stable in isolation. Only errors explicitly handled in code are covered.
The HTS token transfer via the API is also stored locally in SQLite in the `token_transfers` table.

Coverage:

Jest reports near-full execution of tokens.service.ts: 100% statements, 100% branches, 100% functions, and 100% lines. All functional paths, conditional branches, and SDK responses are explicitly covered.

### Unit Testing – TopicsService

A dedicated file backend/src/topics/topics.service.spec.ts covers the main logic of the TopicsService, including topic creation, message publication and message retrieval, independently from the Hedera SDK and SQLite.

Structure:

- Segmented using Jest’s describe() blocks for each method: createTopic(), sendMessage() and getMessages()
- SDK calls are fully mocked via jest.mock('@hashgraph/sdk'), including TopicCreateTransaction, TopicMessageSubmitTransaction, TopicId.fromString(), and transactionId handling
- Repositories (topicRepo, messageRepo) are mocked via NestJS getRepositoryToken

Error coverage:

- createTopic() throws an error if receipt.topicId is null → explicitly tested and captured

- createTopic() handles conditional memo injection (branch line 30) → covered via dedicated test

- sendMessage() simulates message delivery and persistence with mocked receipt

- getMessages() returns an empty list if no message is found → tested with empty result

Execution:

pnpm run test

Outcome:

All 6 unit tests passed successfully. The TopicsService behaves deterministically and reproduces both success and error scenarios without external dependencies.

Coverage:

Jest reports full execution of topics.service.ts:
100% statements, 100% functions, 100% lines, and 100% branches.
All conditional paths, including memo injection and error handling, are explicitly covered. The service logic is stable, predictable, and thoroughly validated in isolation

### Unit Testing – HederaExceptionFilter

This suite starts a small Nest application whose routes only throw an error, and sends real HTTP requests to it. The Hedera error is a real `PrecheckStatusError` of the SDK. It checks that `INVALID_ACCOUNT_ID` gives 404, that `INSUFFICIENT_PAYER_BALANCE` and another Hedera status give 400, that a malformed ID gives 400, that an `HttpException` is unchanged and that an unexpected error stays a 500 without its message.

Execution:

pnpm run test

Outcome:

5 suites and 26 tests passed (reported by the author). See [ADR 0014](../adr/0014-global-filter-for-hedera-errors.md).

---

## Swagger Access

This step adds an interactive documentation layer to the backend API using Swagger.
All REST endpoints are now accessible via a browser-based interface at http://localhost:3000/api.

Integration:

- Installed required packages:

pnpm add @nestjs/swagger swagger-ui-express

- Configured main.ts:

import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

const app = await NestFactory.create(AppModule);

const config = new DocumentBuilder()
  .setTitle('Hedera Wallet API by M.Bakkar')
  .setDescription('Backend minimalist for Hedera wallet operations')
  .setVersion('1.0')
  .build();

const document = SwaggerModule.createDocument(app, config);

SwaggerModule.setup('api', app, document);

### Accounts Module Coverage:

The following endpoints — POST /accounts, GET /accounts/:accountId, and POST /accounts/transfer — are documented via Swagger with:

- @ApiTags('accounts') for logical grouping
- @ApiBody() and @ApiParam() decorators referencing:

	- CreateAccountDto (initialBalance)
	- TransferHbarDto (fromAccountId, fromPrivateKey, toAccountId, amount)
	- @ApiParam('accountId') for path variable in GET requests

- @ApiResponse() annotations aligned per route:

	- 201: success for account creation and HBAR transfer
	- 200: success for balance retrieval
	- 400: validation errors, a private key that cannot be read, or Hedera SDK exceptions (e.g. invalid accountId, insufficient HBAR)

- DTO fields annotated with @ApiProperty() for Swagger schema generation

- Integrated with class-validator for runtime payload validation (@IsString(), @IsInt(), @Min(0)). The global pipe also refuses a property that is not in the DTO, in a body or in a query, with HTTP 400 and `property <name> should not exist` (see the note of 2026-10-15 in [ADR 0014](../adr/0014-global-filter-for-hedera-errors.md))

All returned responses expose consistent fields:

- Creation: accountId, publicKey, privateKey (returned once, not stored), initialBalance
- Info retrieval: accountId, hbarBalance, tokenAssociations, balance, tokens, key
- HBAR transfer: status, transactionId, from, to, amount, value, unit

Outcome:

The Swagger interface presents a dedicated Accounts section accessible at:
http://localhost:3000/api

This section enables:

- Form-based interaction for creating accounts and sending HBAR
- Path-based queries for checking balance and status
- Runtime validation via DTO schemas and class-validator rules
- Backed by SQLite persistence in AccountEntity (HBAR transfers are not stored)

### Tokens Module Coverage:

The following endpoints — POST /tokens, GET /tokens, POST /tokens/associate, and POST /tokens/transfer — are documented via Swagger with:

- @ApiTags('tokens') for logical grouping
- @ApiBody() decorators referencing:	
	
	- CreateTokenDto (name, symbol, initialSupply)
	- AssociateTokenDto (accountId, privateKey, tokenId)
	- TransferTokenDto (fromAccountId, toAccountId, tokenId, amount)
	- ListTokensQueryDto (page, limit), for GET /tokens

- @ApiResponse() annotations aligned per route:

	- 201: success for creation, association, and transfer
	- 200: success for the list of tokens
	- 400: validation errors or Hedera SDK exceptions (e.g. insufficient token balance, invalid signatures)

- DTO fields annotated with @ApiProperty() for Swagger schema generation
- Integrated with class-validator for runtime payload validation (@IsString(), @IsInt(), @Min(1))

All returned responses expose consistent fields:

- Creation: tokenId, name, symbol, initialSupply
- Association: status, accountId, tokenId
- Transfer: status, transactionId, from, to, tokenId, amount
- List: items (tokenId, name, symbol, initialSupply, createdAt), page, limit, total

Outcome:

The Swagger interface provides a structured Tokens section accessible at:
http://localhost:3000/api

This section enables:


- Form-based testing for each token operation
- Runtime validation via DTO + validator annotations
- Schema traceability for all token actions
- Backed by SQLite persistence in TokenEntity and AssociationEntity (for creation and association)

### App Module Coverage:

The root route — GET / — exposed by AppController serves as a lightweight health check for the backend. It confirms that the NestJS server is running and responsive.

- Documented via Swagger with:

	- @ApiTags('app') for section visibility
	- @ApiOperation({ summary: 'Default API route – verifies backend is reachable' })
	- @ApiResponse({ status: 200, description: 'Returns confirmation string from backend' })

- Returns a static string: "Welcome to Hedera Wallet API by M. Bakkar"
- Does not interact with Hedera SDK or SQLite
- Useful for early-stage testing, container checks, or API monitoring

Outcome:

The Swagger interface includes a minimal "App" section for connectivity validation.
This route ensures that the backend is accessible before engaging with Hedera 

### Topics Module Coverage:

The following endpoints — POST /topics, POST /topics/:topicId/messages and GET /topics/:topicId/messages — are documented via Swagger with:

- @ApiTags('topics') for logical grouping
- @ApiBody() and @ApiParam() decorators referencing:

	- CreateTopicDto (optional memo field)
	- SendMessageDto (required message field)
	- @ApiParam('topicId') for dynamic path

- @ApiResponse() annotations aligned per route:

	- 200: success for message retrieval
  - 201: success for topic creation and message submission
	- 400: validation errors or SDK exceptions (e.g. invalid topicId)

- DTOs annotated with @ApiProperty() for Swagger schema generation
- Combined with class-validator decorators (@IsString(), @IsOptional()) for payload enforcement, applied by a global ValidationPipe (see the note of 2026-10-12 in [ADR 0014](../adr/0014-global-filter-for-hedera-errors.md))

All returned responses expose consistent fields:

- Topic creation: topicId, memo
- Message submission: topicId, message, transactionId, createdAt
- Message retrieval: array of MessageDto objects with topicId, message, createdAt

Outcome:

The Swagger interface provides a dedicated Topics section accessible at:
http://localhost:3000/api

This section enables:

- Form-based creation of HCS topics with optional metadata
- Submission of string messages to active topics via typed payloads
- Retrieval of topic messages via structured GET requests with optional limit
- Persistence confirmed locally via TopicEntity and MessageEntity
(visible in SQLite and verifiable during development)
