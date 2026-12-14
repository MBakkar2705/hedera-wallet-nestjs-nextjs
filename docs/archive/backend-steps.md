# The steps of the backend, as the README described them

This file keeps, unchanged, the section "Backend Progress Details" of the former README: how the backend was built, step by step, and what was observed at the time. It is a record, not a description of the current backend, and it is not updated: paths, code and figures have changed since. The order of the lots is in [../history.md](../history.md) and the decisions are in [../adr/README.md](../adr/README.md).

Moved from `README.md`, lines 101 to 694, as of commit `eefbd54` (2026-11-19). The only change is in the links: those to `docs/adr/` start with `../adr/`, so that they work from this folder.

---

## Backend Progress Details

The steps below describe the backend. They keep the paths they had when each step was done. Since the reorganization described in [ADR 0012](../adr/0012-backend-and-frontend-in-sibling-folders.md), `src/`, `test/` and the configuration files of the backend are in `backend/`, and the files `.env` and `hedera-wallet.db` are `backend/.env` and `backend/hedera-wallet.db`. The commands `pnpm run start` and `pnpm run test` still work from the repository root.

### Step 1 - Initialization of the NestJS project

Project initialization included scaffolding via pnpm and the NestJS CLI, generating the standard directory structure (src/,tsconfig.json,package.json, etc.). In src/main.ts, the listener call was modified from  

await app.listen(process.env.PORT ?? 3000);

to

await app.listen(3000, '0.0.0.0');

to force listening on all interfaces. The server was started with

pnpm run start

and the root endpoint was verified in Microsoft Edge at http://localhost:3000, returning Hello World!, confirming a working NestJS Baseline

---

### Step 2 - Structure folders

--- 
### Step 2.1 – Structuring the Accounts Module

We generated an accounts module, controller and service via the Nest CLI.  

A CreateAccountDto was created to type incoming payloads.  

In AccountsService, we implemented `createAccount`, leveraging @hashgraph/sdk to:

- generate a key pair,
- send an AccountCreateTransaction with the given initialBalance,
- retrieve the receipt and return { accountId, publicKey, privateKey, initialBalance }.  

The private key is returned once and is not stored (see [ADR 0022](../adr/0022-private-key-returned-once-and-not-stored.md)).  

We exposed this logic through a POST /accounts endpoint in AccountsController.  
Environment variables are loaded from .env using dotenv/config.  
A final curl test confirmed the JSON response with the four expected fields.

---

### Step 2.2 – Structuring the Tokens Module

We generated the tokens module, service, and controller via the Nest CLI:

- pnpm exec nest generate module tokens
- pnpm exec nest generate service tokens --no-spec
- pnpm exec nest generate controller tokens --no-spec

The src/tokens directory now contains tokens.module.ts, tokens.service.ts, and tokens.controller.ts, establishing the basic structure for future HTS token endpoints.

We added a CreateTokenDto to type POST /tokens requests, with name, symbol, and initialSupply, validated via class-validator.
The createToken() method in TokensService uses Hedera’s SDK to send a TokenCreateTransaction and return { tokenId, name, symbol, initialSupply }.
Validation and injection are wired into the controller via NestJS decorators.

---

### Step 2.3 – Structuring the Topics Module

We generated the topics module, service, and controller via the Nest CLI:

- pnpm exec nest generate module topics
- pnpm exec nest generate service topics --no-spec
- pnpm exec nest generate controller topics --no-spec

The src/topics directory now contains topics.module.ts, topics.service.ts, and topics.controller.ts, setting up the foundation for future HCS topic endpoints.

Two DTOs were created in src/topics/dto:

- CreateTopicDto: optional memo: string for topic creation
- SendMessageDto: required message: string for publishing content
	
---

### Step 3 Account Creation (POST /accounts)

This endpoint creates a new Hedera account with an initial HBAR balance.

Controller definition:

@Post()
create(@Body() { initialBalance }: CreateAccountDto) {
  return this.accountsService.createAccount(initialBalance);
}

Service logic:

- Uses the Hedera SDK to create an AccountCreateTransaction
- Specifies the initial balance and network parameters
- Signs the transaction with a generated private key
- Executes the transaction and retrieves the receipt

- Returns:

	- accountId
	- publicKey
	- privateKey
	- initialBalance

Required DTO fields:

- initialBalance: number (≥ 0)

Test command:

curl.exe -X POST http://localhost:3000/accounts -H "Content-Type: application/json" -d "{\"initialBalance\":10}"

Sample response:

{
  "accountId": "0.0.6372035",
  "publicKey": "302a3005...c402c55",
  "privateKey": "302e020100300506032b657004220420...",
  "initialBalance": 10
}

Outcome:

A new Hedera account was successfully created with an initial balance of 10 HBAR.
The account credentials (ID + key pair) are returned. The account ID, the public key and the initial balance are saved locally in the SQLite database; the private key is returned once and never stored, so the caller must keep it (see [ADR 0022](../adr/0022-private-key-returned-once-and-not-stored.md)).

- Stored via the AccountEntity in hedera-wallet.db
- Inspected visually in the hedera-wallet.db on Visual Code : table accounts

---

### Step 4 – Account Info & Balance Retrieval (GET /accounts/:accountId)

This endpoint retrieves the current HBAR balance and the token associations of a Hedera account.

Controller definition:

@Get(':accountId')
getAccountInfo(@Param('accountId') accountId: string) {
  return this.accountsService.getAccountInfo(accountId);
}

Service logic:

- Uses the Hedera SDK to:

	- Build an AccountInfoQuery
	- Set accountId as the target
	- Execute the query on the testnet

- Parses and returns:

	- accountId
	- hbarBalance
	- tokenAssociations (list of token IDs, kept for compatibility)
	- balance (hbar and tinybars, two exact decimal strings)
	- tokens (tokenId, symbol and balance of each associated token)
	- key (the type and the raw public key of the account when it is a single key, otherwise null)
	
Test command:

curl.exe http://localhost:3000/accounts/0.0.10936687

Sample response:

{
  "accountId": "0.0.10936687",
  "hbarBalance": "1 ℏ",
  "tokenAssociations": []
}

Outcome:

The account information for 0.0.10936687 was successfully retrieved.
The HBAR balance reflects the latest state on the Hedera testnet
Since 2026-10-13 the response also contains `balance` and `tokens`; the fields `hbarBalance` and `tokenAssociations` are kept for compatibility, see [ADR 0015](../adr/0015-structured-amounts-and-token-balances.md). Sample response, observed with curl and with Swagger on an account that has 285 token associations (the account ID is replaced by an example, and the two lists are shortened to two entries):

{
  "accountId": "0.0.1234567",
  "hbarBalance": "933.15364179 ℏ",
  "tokenAssociations": ["0.0.10952325", "0.0.10951658"],
  "balance": { "hbar": "933.15364179", "tinybars": "93315364179" },
  "tokens": [
    { "tokenId": "0.0.10952325", "symbol": "TST2", "balance": "1000" },
    { "tokenId": "0.0.10951658", "symbol": "TST", "balance": "990" }
  ]
}

In the real answer, `tokens` and `tokenAssociations` both had 285 entries in the same order, and 285 is also the number of associations given by the public Hedera mirror node for this account. A token `balance` is in the smallest unit of the token. Since 2026-11-18 each token also carries `decimals` (the number of decimals of the token, read from the mirror node, `null` when it could not be read) and `amount` (the balance with the decimals applied, as an exact decimal string, `null` when the decimals are unknown), see [ADR 0024](../adr/0024-decimals-of-the-tokens-from-the-mirror-node.md). Observed by the author on the running backend (2026-11-18): `{ "tokenId": "0.0.11498627", "symbol": "DEC2", "balance": "150", "decimals": 2, "amount": "1.50" }` for a token created with 2 decimals, and `{ "tokenId": "0.0.11046969", "symbol": "TST6", "balance": "10", "decimals": 0, "amount": "10" }` for a token created by the backend. The page `/accounts` of the frontend lists the tokens with their symbol, ID and `amount`, and under it the balance in units and the decimals; the form of the transfer of tokens takes units and says what the amount typed is worth.

Since 2026-10-14 the response also contains `key`, the public key of the account, so that a client can check that a private key belongs to it (see [ADR 0019](../adr/0019-check-of-the-account-and-its-key-at-activation.md)): `{ "type": "ED25519", "publicKey": "<64 hexadecimal characters>" }` for a single Ed25519 key, the same with `"secp256k1"` and 66 characters for a single ECDSA key, and `null` when the key of the account is a list of keys, a threshold key or a contract key. Observed with curl: an Ed25519 account and an ECDSA account both answered with their key, and the key of the first one is the one the author noted when the account was created. The answer `null` was not observed on the network, only in a unit test.

An unknown account ID returns HTTP 404 (`{"message":"Hedera does not know this account (INVALID_ACCOUNT_ID)","error":"Not Found","statusCode":404}`) and a malformed ID such as `abc` returns HTTP 400 (`failed to parse entity id: abc`). Both were observed with curl, see [ADR 0014](../adr/0014-global-filter-for-hedera-errors.md). Before that change, both returned HTTP 500 with the message "Internal server error".

This retrieval does not create a new row in SQLite, but can be cross-checked against existing entries in hedera-wallet.db

---

### Step 5 HBAR Transfer (POST /accounts/transfer)

This endpoint transfers HBAR from one Hedera account to another.

Controller definition:

@Post('transfer')
transfer(@Body() dto: TransferHbarDto) {
  return this.accountsService.transferHbar(dto);
}

Service logic:

- Uses the Hedera SDK to create a TransferTransaction
- Debits the sender account (fromAccountId)
- Credits the recipient (toAccountId)
- Signs the transaction with the sender’s private key
- Executes the transaction and retrieves the receipt
- Returns:
	- status
	- transactionId
	- from
	- to
	- amount (formatted text, kept for compatibility)
	- value (the amount as a number)
	- unit ("HBAR")

Required DTO fields:

- fromAccountId: string
- fromPrivateKey: string (DER, or 64 hexadecimal characters; for 64 characters the backend reads the type of the account on Hedera first, see [ADR 0023](../adr/0023-private-key-read-with-the-type-of-the-account.md))
- toAccountId: string
- amount: number (≥ 1)

Test command:

curl.exe -X POST http://localhost:3000/accounts/transfer -H "Content-Type: application/json" -d "{\"fromAccountId\":\"0.0.10937780\",\"fromPrivateKey\":\"<private key>\",\"toAccountId\":\"0.0.10937901\",\"amount\":1}"

Sample response:

{
  "status": "SUCCESS",
  "transactionId": "0.0.10937780@1791480449.935752603",
  "from": "0.0.10937780",
  "to": "0.0.10937901",
  "amount": "1 ℏ"
}

Outcome:

1 HBAR was successfully transferred from account 0.0.10937780 to account 0.0.10937901. The values above are the ones displayed by the frontend transfer screen, and the balance of the recipient went from 1 to 2 HBAR.
The transaction was finalized on the Hedera testnet. HBAR transfers are not stored in the local database (there is no table for them; the token transfers are stored in the table `token_transfers`).

Since 2026-10-13 the response also contains `value` and `unit`, next to `amount`, see [ADR 0015](../adr/0015-structured-amounts-and-token-balances.md). Observed through Swagger on the running backend with a transfer of 1 HBAR (the account IDs and the transaction ID are replaced by examples): HTTP 201 (Swagger documented 200 before, and showed this 201 as undocumented; the documentation now says 201) and

{
  "status": "SUCCESS",
  "transactionId": "0.0.1234567@1791882710.348380748",
  "from": "0.0.1234567",
  "to": "0.0.7654321",
  "amount": "1 ℏ",
  "value": 1,
  "unit": "HBAR"
}

Invalid request: a body that fails the validation, for example `{}`, returns HTTP 400 with the list of the invalid fields (observed with curl on 2026-10-12: five messages, including "amount must not be less than 1"). Before, the same request returned HTTP 500. The validation is applied by a global ValidationPipe, see [ADR 0014](../adr/0014-global-filter-for-hedera-errors.md).

---

### Step 6 Token Creation (POST /tokens)

This endpoint creates a new fungible HTS token on the Hedera testnet.

Controller definition:

@Post()
create(@Body() dto: CreateTokenDto) {
  return this.tokensService.createToken(dto);
}

Service logic:

- Uses the Hedera SDK to create a TokenCreateTransaction
- Sets token metadata:
	- name, symbol, initialSupply, decimals, adminKey, etc.
- Signs the transaction with the operator key
- Executes the transaction and retrieves the receipt
- Returns:

	- tokenId
	- name
	- symbol
	- initialSupply

Required DTO fields:
- name: string
- symbol: string
- initialSupply: number (≥ 0)

Test command:

curl.exe -X POST http://localhost:3000/tokens -H "Content-Type: application/json" -d "{\"name\":\"MyToken\",\"symbol\":\"MTK\",\"initialSupply\":1000}"

Sample respnse:

{
  "tokenId": "0.0.6371281",
  "name": "MyToken",
  "symbol": "MTK",
  "initialSupply": 1000
}

Outcome:

A new HTS token MTK was successfully created on the Hedera testnet.
Its assigned token ID is 0.0.6371281 and the initial supply is allocated to the treasury account.
It´s stored in the SQLite database via TokenEntity and inspectable in VS Code in table tokens

List of the tokens created here (GET /tokens): since 2026-10-13 the table `tokens` can be read. `GET /tokens` returns the tokens saved by this backend (not all the tokens of Hedera), newest first, one page at a time. The query parameters are `page` (a whole number from 1, default 1) and `limit` (a whole number from 1 to 100, default 20). See [ADR 0016](../adr/0016-paginated-list-of-the-tokens.md).

Test command:

curl.exe "http://localhost:3000/tokens?page=1&limit=2"

Sample response (observed on 2026-10-13, when the local database held 2 tokens):

{
  "items": [
    { "tokenId": "0.0.10952325", "name": "TestToken2", "symbol": "TST2", "initialSupply": 1000, "createdAt": "2026-10-09T09:23:32.000Z" },
    { "tokenId": "0.0.10951658", "name": "TestToken", "symbol": "TST", "initialSupply": 1000, "createdAt": "2026-10-09T08:28:50.000Z" }
  ],
  "page": 1,
  "limit": 2,
  "total": 2
}

Outcome:

With `limit=1`, page 1 returned TST2, page 2 returned TST and page 3 returned an empty list, with `total` 2 (observed with curl). `limit=500`, `page=0` and `page=abc` returned HTTP 400 with the validation messages. The page `/tokens` of the frontend lists the tokens 10 per page, with Previous and Next, and the list is updated by itself after a token is created (observed with 2 then 3 tokens; the buttons were not tried with more than one page).

---

### Step 7 Token association 

This endpoint allows a Hedera account to associate itself with a specific HTS token.
Association is required before the account can receive or hold the token.

Controller definition:

@Post('associate')
associate(@Body() dto: AssociateTokenDto) {
  return this.tokensService.associateToken(dto);
}

Service logic:

- Uses the Hedera SDK to create a TokenAssociateTransaction
- Sets the target accountId and tokenId
- Signs the transaction with the private key of the target account
- Executes the transaction and retrieves the receipt
- Returns:

	- status
	- accountId
	- tokenId

Required DTO fields:

- accountId: string
- privateKey: string (DER, or 64 hexadecimal characters, read with the type of the account as above)
- tokenId: string

Test command:

curl.exe -X POST http://localhost:3000/tokens/associate -H "Content-Type: application/json" -d "{\"accountId\":\"0.0.6372035\",\"privateKey\":\"302e020100300506032b657004220420...\",\"tokenId\":\"0.0.6371281\"}"

Sample response:

{
  "status": "SUCCESS",
  "accountId": "0.0.6372035",
  "tokenId": "0.0.6371281"
}

Outcome:

The token 0.0.6371281 was successfully associated with account 0.0.6372035.
The account is now eligible to receive and hold this token.

---

### Step 8 Transfer HTS Tokens (POST /tokens/transfer)

This endpoint transfers a specified amount of a fungible HTS token from one account to another.

Controller definition:

@Post('transfer')
transfer(@Body() dto: TransferTokenDto) {
  return this.tokensService.transferToken(dto);
}

Service logic:

- Uses the Hedera SDK to create a TransferTransaction
- Debits the sender account and credits the recipient
- Signs the transaction with the sender’s private key
- Executes the transaction and retrieves the receipt
- Returns:

	- status
	- transactionId
	- from
	- to
	- tokenId
	- amount

Required DTO fields:

- fromAccountId: string
- fromPrivateKey: string (DER, or 64 hexadecimal characters, read with the type of the account as above)
- toAccountId: string
- tokenId: string
- amount: number (≥ 1)

Test command:

curl.exe -X POST http://localhost:3000/tokens/transfer -H "Content-Type: application/json" -d "{\"fromAccountId\":\"0.0.6106565\",\"fromPrivateKey\":\"302e020100300506032b657004220420...\",\"toAccountId\":\"0.0.6372035\",\"tokenId\":\"0.0.6371281\",\"amount\":100}"

Sample response:

{
  "status": "SUCCESS",
  "transactionId": "0.0.6106565@1752834587.930207316",
  "from": "0.0.6106565",
  "to": "0.0.6372035",
  "tokenId": "0.0.6371281",
  "amount": 100
}

Outcome:

The token 0.0.6371281 was successfully transferred from account 0.0.6106565 to account 0.0.6372035.
The transaction was accepted and finalized on the Hedera testnet.

The transfer is executed on-chain via Hedera’s testnet, and simultaneously persisted in SQLite via TokenTransferEntity.
Each transaction stores: fromAccountId, toAccountId, tokenId, amount, transactionId, and createdAt.
Verification performed manually in VS Code confirms the row’s presence

---

### Step 9 Topic Creation (POST /topics)

This endpoint creates a new HCS topic on the Hedera testnet, optionally setting a memo, and persists its ID and memo in SQLite.

Controller definition :

@Post()
create(@Body() dto: CreateTopicDto) {
  return this.topicsService.createTopic(dto);
}

Service logic

- Build a TopicCreateTransaction via Hedera SDK
- If provided, set the memo from the DTO
- Execute the transaction and retrieve the receipt
- Extract the topicId
- Save a new TopicEntity (with topicId and memo) in SQLite
- Return { topicId, memo }

Required DTO fields

- memo?: string

Test command:

curl.exe -X POST http://localhost:3000/topics \
  -H "Content-Type: application/json" \
  -d '{"memo":"Project updates"}'

Sample response:

{
  "topicId": "0.0.6381812",
  "memo": "Project updates"
}

Outcome:

A new HCS topic is created on Hedera testnet and persisted in the `topics` table which is viewable in VS Code’s SQLite Viewer.

---

### Step 10 - Topic Message Publication (POST /topics/:topicId/messages)

This endpoint sends a message to an existing Hedera Consensus Service (HCS) topic and stores a copy in the local SQLite database.

Controller definition:

@Post(':topicId/messages')
sendMessage(@Param('topicId') topicId: string, @Body() dto: SendMessageDto) {
  return this.topicsService.sendMessage(topicId, dto);
}

Service logic:

- Validates the provided topicId
- Constructs a TopicMessageSubmitTransaction using Hedera SDK
- Submits the transaction to the testnet and retrieves the transactionId	
- Persists the message locally in MessageEntity via messageRepo.save
	- Stored fields: topicId, message, transactionId, createdAt

- Returns:

	- topicId
	- message
	- transactionId
	- createdAt

Required DTO fields

- message: string

Test command:

curl.exe -X POST http://localhost:3000/topics/0.0.6381812/messages -H "Content-Type: application/json" -d "{\"message\":\"message test\"}"

Sample response:

{
  "topicId": "0.0.6381812",
  "message": "message test",
  "transactionId": "0.0.6106565@1752946959.548320564",
  "createdAt": "2025-07-19T17:42:47.446Z"
}

Outcome: 

A message was successfully sent to Hedera topic 0.0.6381812, and a copy was stored in the `messages` table of the SQLite database (hedera-wallet.db), confirming persistence.

---

### Step 11 – Topic Message Retrieval (GET /topics/:topicId/messages)

This endpoint retrieves all messages previously submitted to a given Hedera Consensus Service (HCS) topic and stored in the local SQLite database.

Controller definition:

@Get(':topicId/messages')
getMessages(@Param('topicId') topicId: string): Promise<MessageEntity[]> {
  return this.topicsService.getMessages(topicId);
}

Service logic:

- Validates the provided topicId

- Queries the local SQLite database via messageRepo.find({ where: { topicId } })

- Returns an empty list (HTTP 200) when no message is stored for the topicId. The messages are read from the local database only, so a topic ID that is unknown or malformed gives an empty list too

- Returns an array of persisted MessageEntity objects

Returned fields per message:

- id

- topicId

- message

- transactionId

- createdAt

Test command:

curl.exe -X GET http://localhost:3000/topics/0.0.6850099/messages -H "accept: */*"

Sample response :

[
  {
    "id": 6,
    "topicId": "0.0.6850099",
    "message": "string",
    "transactionId": "0.0.6106565@1757930120.351338335",
    "createdAt": "2025-09-15T09:55:28.119Z"
  }
]

Outcome:

Messages previously submitted to Hedera topic 0.0.6850099 were successfully retrieved from the `messages` table in the SQLite database (hedera-wallet.db). This confirms both persistence and retrievability via public API.

Empty result: for a topic ID with no stored message (for example 0.0.9999999), the endpoint returns HTTP 200 with `[]`. This was observed with curl on 2026-10-12, and on the /topics page of the frontend, which shows "0 messages" and a short text. Before this change, the same request returned HTTP 500 with the message "Internal server error", and the page showed an error.
