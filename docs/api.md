# API reference

The backend is a REST API on the Hedera testnet. It listens on `http://localhost:3000` by default (see [getting-started.md](getting-started.md#environment-variables)). Swagger is on `http://localhost:3000/api` (title "Hedera Wallet API by M.Bakkar", version 1.0): it is the interactive reference of every route. This page gives the overview, the errors and the requests that were run.

Since part 12d, every route but `GET /` asks for a token of Keycloak and a role (see [Sign-in and roles](#sign-in-and-roles)).

Testnet only. The operator account pays the fees of the transactions the backend sends. Since part 12f its key is in Vault, which signs for it.

## How to read this page

- The responses shown were observed on 2026-12-14, on the Hedera testnet, for requests like the examples. What is said about the limits was observed on 2026-12-24, with the Compose stack, where the text says so.
- **From the code** marks what was read in the code and not run.
- **Not tested** marks what was neither run nor observed.

## The 11 routes

| Route | Role | What it does | Success | Table written |
|---|---|---|---|---|
| `GET /` | none | Says that the backend is reachable. | 200 | none |
| `POST /accounts` | `writer` | Creates an account. | 201 | `accounts` |
| `GET /accounts/:accountId` | `reader` | Reads the balance, the tokens and the key of an account on Hedera. | 200 | none |
| `POST /accounts/transfer` | `writer` | Sends HBAR from one account to another. | 201 | none |
| `POST /tokens` | `writer` | Creates a token. | 201 | `tokens` |
| `GET /tokens` | `reader` | Lists the tokens created by this backend, newest first. | 200 | none |
| `POST /tokens/associate` | `writer` | Associates an account with a token. | 201 | `associations` |
| `POST /tokens/transfer` | `writer` | Sends tokens from one account to another. | 201 | `token_transfers` |
| `POST /topics` | `writer` | Creates a topic. | 201 | `topics` |
| `POST /topics/:topicId/messages` | `writer` | Sends a message to a topic. | 201 | `messages` |
| `GET /topics/:topicId/messages` | `reader` | Lists the messages of a topic stored by this backend. | 200 | none |

The column "Table written" is from the code. The tables are described in [data-model.md](data-model.md).

## Sign-in and roles

A request carries the access token in the header `Authorization: Bearer <token>`. How to get one by hand: [getting-started.md](getting-started.md#get-a-token-and-call-the-api).

- The backend checks the signature with the public keys of Keycloak, the algorithm (RS256 only), the issuer, the audience and the expiry. The roles are read from `realm_access.roles`.
- `writer` can also read.
- From the code, a route that has no rule is closed to everyone. An e2e test compares the rule of every route with a list.
- Swagger announces 401, 403 and 503 on the protected routes, and has a button "Authorize".

| Call | Without a token | `reader` | `writer` |
|---|---|---|---|
| `GET /` | 200 | | |
| `GET /tokens` | 401 | 200 | 200 |
| `POST /accounts/transfer` with `{}` | | 403 | 400 |

Observed on 2026-12-25 with Keycloak in Docker, and on 2026-12-26 with Keycloak from its archive on Windows. The 400 shows that the request passed the check of the access and was refused by the validation.

## Errors

An error has this shape. `message` is a text, or an array of texts when several rules are broken.

```json
{"message":"Hedera rejected the request: INVALID_SIGNATURE","error":"Bad Request","statusCode":400}
```

| Status | Cause | `message` |
|---|---|---|
| 400 | A field breaks a rule of the body or of the query string. | An array with one text per broken rule, for example `["initialSupply must not be less than 1"]`. |
| 400 | The body has a property that the route does not know. | `["property extra should not exist"]`, observed on `POST /topics`. |
| 400 | The body is not valid JSON. | The text of the JSON parser, for example `Expected property name or '}' at position 1 (line 1 column 2)`. |
| 400 | An ID is malformed. | `failed to parse entity id: abc`. The text comes from the Hedera SDK. |
| 400 | A private key cannot be read. | `The private key is not valid: use a DER key or 64 hexadecimal characters` |
| 400 | Hedera refuses the transaction. | `Hedera rejected the request: ` followed by the status of Hedera. |
| 401 | No token in the header. | `Sign in first.` |
| 401 | The token is not valid: wrong signature, issuer, audience or algorithm, or expired. | `The token is not valid.` |
| 403 | The account does not have the role that the route asks for. | `Your account is not allowed to do this.` |
| 503 | The keys of Keycloak cannot be read. | `The sign-in service cannot be reached.` |
| 503 | Vault does not sign for the operator. | `Vault is sealed or unavailable` (observed). From the code: `Vault cannot be reached`, `Vault refused the login` or `Vault refused to sign (status <n>)`. |
| 404 | Hedera does not know the account. | `Hedera does not know this account (INVALID_ACCOUNT_ID)` |
| 429 | Too many requests on the route in one minute (see [Limits](#limits)). | `Too many requests. Wait a minute and try again.` This body has no `error` field. |
| 500 | Any other error. | From the code: `Internal server error`. Not observed. |

The 404 was observed on `GET /accounts/:accountId`. From the code, the filter that maps these errors is global ([ADR 0014](adr/0014-global-filter-for-hedera-errors.md)), so another route can return it too.

Statuses of Hedera observed in a 400:

| Status of Hedera | Request |
|---|---|
| `INSUFFICIENT_ACCOUNT_BALANCE` | `POST /accounts/transfer` of 50 HBAR from an account that holds 1 HBAR. |
| `INVALID_SIGNATURE` | `POST /accounts/transfer` with a private key that is not the key of the account. |
| `TOKEN_ALREADY_ASSOCIATED_TO_ACCOUNT` | `POST /tokens/associate` a second time for the same account and token. |
| `TOKEN_NOT_ASSOCIATED_TO_ACCOUNT` | `POST /tokens/transfer` to an account that is not associated with the token. |
| `INVALID_TOPIC_ID` | `POST /topics/0.0.99999999/messages`. |

## Limits

The limits protect the balance of the operator account. They slow down an abuse and do not stop it: a signed-in `writer` can still spend within them.

### Requests per minute

| Routes | Limit |
|---|---|
| Every `POST`, and `GET /accounts/:accountId`: they make the operator pay. | 10 |
| `GET /tokens` and `GET /topics/:topicId/messages` | 60 |
| `GET /`, called by the health check of Compose. | none |

- The count is kept for each route and each client address. From the code, it is in the memory of the process, so a restart sets it back to zero.
- A request refused with a 400 counts too, and so does one refused with a 401 or a 403: the limit is applied before the check of the token (e2e test for the 401).
- Above the limit the answer is a 429 with the header `Retry-After`, in seconds. Observed on `POST /accounts/transfer`: ten answers 400, then a 429 with `Retry-After: 60`.

### Maximum values

The maximum of each field is in the tables below. A larger value gives a 400 and nothing is sent to Hedera. The lengths are counted in bytes of UTF-8, where a letter such as `é` takes two.

Observed from the accounts page with 11 HBAR: `initialBalance must not be greater than 10`.

## Examples with curl.exe

The examples below were run before part 12d, without a token. To run one now, add `-H "Authorization: Bearer $token"` to it, except on `GET /` (see [getting-started.md](getting-started.md#get-a-token-and-call-the-api)).

The examples use `curl.exe` in PowerShell. The body goes through standard input (`--data-binary "@-"`). With `-d` and escaped quotes (`\"`), the backend received a body that was not valid JSON.

A private key is a DER key or 64 hexadecimal characters. With 64 hexadecimal characters, the type of the key is read from the account on Hedera. The examples write `<private key>`: replace it with the key of your own testnet account.

## Accounts

### `POST /accounts`

Creates an account on the testnet.

| Field | Type | Rule |
|---|---|---|
| `initialBalance` | number | From 0 to 10. In HBAR. |

```powershell
'{"initialBalance":2}' | curl.exe -s -X POST http://localhost:3000/accounts -H "Content-Type: application/json" --data-binary "@-"
```

Response 201. The private key is returned once and not stored ([ADR 0022](adr/0022-private-key-returned-once-and-not-stored.md)). It is hidden below.

```json
{"accountId":"0.0.11866970","publicKey":"302a300506032b65700321006817150a6e4e017a6c4255a792278a223f335841695da4ac9304b61187e48a4b","privateKey":"<hidden>","initialBalance":2}
```

### `GET /accounts/:accountId`

Reads an account on Hedera.

```powershell
curl.exe -s http://localhost:3000/accounts/0.0.11866970
```

Response 200:

```json
{"accountId":"0.0.11866970","hbarBalance":"1 ℏ","tokenAssociations":["0.0.11866974"],"balance":{"hbar":"1","tinybars":"100000000"},"tokens":[{"tokenId":"0.0.11866974","symbol":"APD","balance":"10","decimals":0,"amount":"10"}],"key":{"type":"ED25519","publicKey":"6817150a6e4e017a6c4255a792278a223f335841695da4ac9304b61187e48a4b"}}
```

- `hbarBalance` and `tokenAssociations` are kept for compatibility. Prefer `balance` and `tokens`.
- In `tokens`, `balance` is in the smallest unit of the token. `decimals` and `amount` apply the decimals of the token, read from the mirror node ([ADR 0024](adr/0024-decimals-of-the-tokens-from-the-mirror-node.md)).
- `key.publicKey` is raw hexadecimal, not DER. It is not the same text as the `publicKey` returned by `POST /accounts`.
- From the code, `decimals` and `amount` are `null` when the decimals cannot be read, and `key` is `null` when the account does not have a single key. Not tested.
- Observed errors: a malformed ID gives 400, an unknown account gives 404.

### `POST /accounts/transfer`

Sends HBAR. The sender signs with `fromPrivateKey`.

| Field | Type | Rule |
|---|---|---|
| `fromAccountId` | string | The sender. |
| `fromPrivateKey` | string | The private key of the sender. |
| `toAccountId` | string | The receiver. |
| `amount` | number | From 1 to 100. In HBAR. |

```powershell
'{"fromAccountId":"0.0.11866970","fromPrivateKey":"<private key>","toAccountId":"0.0.11866973","amount":1}' | curl.exe -s -X POST http://localhost:3000/accounts/transfer -H "Content-Type: application/json" --data-binary "@-"
```

Response 201:

```json
{"status":"SUCCESS","transactionId":"0.0.6106565@1797240527.465390920","from":"0.0.11866970","to":"0.0.11866973","amount":"1 ℏ","value":1,"unit":"HBAR"}
```

- `amount` is kept for compatibility. Prefer `value` and `unit`.
- Seen in a PowerShell script that captured the output of `curl.exe`: `ℏ` was printed as `ÔäÅ`. A direct call printed `ℏ`.
- HBAR transfers are not stored in the database.

## Tokens

### `POST /tokens`

Creates a token.

| Field | Type | Rule |
|---|---|---|
| `name` | string | The name of the token. At most 100 bytes. |
| `symbol` | string | The symbol of the token. At most 100 bytes. |
| `initialSupply` | integer | From 1 to 1000000000. |

```powershell
'{"name":"ApiDoc","symbol":"APD","initialSupply":1000}' | curl.exe -s -X POST http://localhost:3000/tokens -H "Content-Type: application/json" --data-binary "@-"
```

Response 201:

```json
{"tokenId":"0.0.11866974","name":"ApiDoc","symbol":"APD","initialSupply":1000}
```

### `GET /tokens`

Lists the tokens saved by this backend, not all the tokens of Hedera ([ADR 0016](adr/0016-paginated-list-of-the-tokens.md)).

| Query | Type | Rule |
|---|---|---|
| `page` | integer | At least 1. The default is 1. |
| `limit` | integer | From 1 to 100. The default is 20. |

```powershell
curl.exe -s "http://localhost:3000/tokens?page=1&limit=2"
```

Response 200:

```json
{"items":[{"tokenId":"0.0.11866974","name":"ApiDoc","symbol":"APD","initialSupply":1000,"createdAt":"2026-12-14T09:28:57.000Z"},{"tokenId":"0.0.11504354","name":"Test7","symbol":"TST7","initialSupply":1000,"createdAt":"2026-11-17T19:15:33.000Z"}],"page":1,"limit":2,"total":3}
```

`total` counts the tokens of all the pages. Observed errors: `page=0`, `limit=101` and `limit=abc` give 400.

### `POST /tokens/associate`

Associates an account with a token. The account signs with `privateKey`.

| Field | Type | Rule |
|---|---|---|
| `accountId` | string | The account. |
| `privateKey` | string | The private key of the account. |
| `tokenId` | string | The token. |

```powershell
'{"accountId":"0.0.11866970","privateKey":"<private key>","tokenId":"0.0.11866974"}' | curl.exe -s -X POST http://localhost:3000/tokens/associate -H "Content-Type: application/json" --data-binary "@-"
```

Response 201:

```json
{"status":"SUCCESS","accountId":"0.0.11866970","tokenId":"0.0.11866974"}
```

### `POST /tokens/transfer`

Sends tokens. The sender is an account, which signs with `fromPrivateKey`, or the operator account, for which Vault signs. The receiver must be associated with the token.

| Field | Type | Rule |
|---|---|---|
| `fromAccountId` | string | The sender. Leave it out, with `fromPrivateKey`, to send from the operator account. |
| `fromPrivateKey` | string | The private key of the sender. Given or left out with `fromAccountId`: one alone is refused (400). |
| `toAccountId` | string | The receiver. |
| `tokenId` | string | The token. |
| `amount` | integer | From 1 to 1000000000. |

```powershell
'{"fromAccountId":"<sender>","fromPrivateKey":"<private key>","toAccountId":"0.0.11866970","tokenId":"0.0.11866974","amount":10}' | curl.exe -s -X POST http://localhost:3000/tokens/transfer -H "Content-Type: application/json" --data-binary "@-"
```

Response 201. In this run, made before part 12f, the sender was the operator account, with its key in `fromPrivateKey`.

```json
{"status":"SUCCESS","transactionId":"0.0.6106565@1797240537.187515349","from":"0.0.6106565","to":"0.0.11866970","tokenId":"0.0.11866974","amount":10}
```

From the code, `amount` is sent to Hedera as it is, so it is in the smallest unit of the token.

Without a sender, the tokens come from the operator account, which holds the tokens created through the API, and `from` in the response is that account:

```powershell
'{"toAccountId":"<receiver>","tokenId":"<token>","amount":1}' | curl.exe -s -X POST http://localhost:3000/tokens/transfer -H "Content-Type: application/json" --data-binary "@-"
```

A request without a sender was sent from the frontend and accepted (observed, 2027-01-01). This command was not run.

## Topics

### `POST /topics`

Creates a topic.

| Field | Type | Rule |
|---|---|---|
| `memo` | string | Optional. At most 100 bytes. |

```powershell
'{"memo":"api reference"}' | curl.exe -s -X POST http://localhost:3000/topics -H "Content-Type: application/json" --data-binary "@-"
```

Response 201:

```json
{"topicId":"0.0.11866979","memo":"api reference"}
```

A request without `memo` was not tested.

### `POST /topics/:topicId/messages`

Sends a message to a topic and stores a copy.

| Field | Type | Rule |
|---|---|---|
| `message` | string | The text of the message. At most 1024 bytes. |

```powershell
'{"message":"hello"}' | curl.exe -s -X POST http://localhost:3000/topics/0.0.11866979/messages -H "Content-Type: application/json" --data-binary "@-"
```

Response 201:

```json
{"topicId":"0.0.11866979","message":"hello","transactionId":"0.0.6106565@1797240549.879505381","createdAt":"2026-12-14T09:29:18.378Z"}
```

### `GET /topics/:topicId/messages`

Lists the messages that this backend stored for the topic. From the code, the list is oldest first and the route does not read Hedera.

```powershell
curl.exe -s http://localhost:3000/topics/0.0.11866979/messages
```

Response 200:

```json
[{"id":4,"topicId":"0.0.11866979","message":"hello","transactionId":"0.0.6106565@1797240549.879505381","createdAt":"2026-12-14T09:29:18.378Z"}]
```

A topic without a stored message gives `[]` with status 200. This was observed for `0.0.1`.

## The default route

### `GET /`

```powershell
curl.exe -s http://localhost:3000/
```

Response 200, a text: `Welcome to Hedera Wallet API by M. Bakkar!`

## Not tested

- A `POST /topics` request without `memo`.
- An account whose key is not a single key (`key` is `null` in the code).
- A token whose decimals cannot be read (`decimals` and `amount` are `null` in the code).
- The 500 response.
- A token of Keycloak that has a wrong issuer. Tests check this refusal with tokens that the tests make.
- Over HTTP, the maximum values other than the one of `initialBalance`. Unit tests check them on the DTOs.
- In the running stack, the limit of 10 on the routes other than `POST /accounts/transfer`, and the limit of 60. The e2e tests check them.
- Which client address the backend sees behind Docker or a proxy, so whether two clients share one count.
