# Data model

The backend keeps a local copy of what it did on Hedera, in a SQLite database ([ADR 0002](adr/0002-sqlite-and-typeorm-for-persistence.md)). It stores the accounts, tokens, topics and messages it creates, the token associations and the token transfers. HBAR transfers are not stored.

## The database file

- The path is read from `DATABASE_PATH` (see [environment variables](getting-started.md#environment-variables)). The default is `hedera-wallet.db`, relative to the folder where the backend starts. With `pnpm run start`, the file is `backend/hedera-wallet.db`.
- At startup, TypeORM creates the tables that are missing (`synchronize: true`). It does not rename an existing table.
- The files `*.db` are ignored by Git (`.gitignore`) and by Docker (`.dockerignore`).
- A file created before 2026-10-15 has the old table names (`topic_entity`, `message_entity` and `token_transfer_entity`). It also holds the private keys of the accounts created until then. Rename or delete such a file before starting the backend: a new one is created ([ADR 0021](adr/0021-explicit-table-names-and-a-new-database.md), [ADR 0022](adr/0022-private-key-returned-once-and-not-stored.md)).

## The six tables

```mermaid
erDiagram
    accounts {
        integer id PK
        varchar accountId
        varchar publicKey
        integer initialBalance
        datetime createdAt
    }
    associations {
        integer id PK
        varchar accountId
        varchar tokenId
        varchar status
        datetime createdAt
    }
    tokens {
        integer id PK
        varchar tokenId
        varchar name
        varchar symbol
        integer initialSupply
        datetime createdAt
    }
    token_transfers {
        integer id PK
        varchar fromAccountId
        varchar toAccountId
        varchar tokenId
        integer amount
        varchar transactionId
        datetime createdAt
    }
    topics {
        integer id PK
        varchar topicId
        varchar memo "can be empty"
        datetime createdAt
    }
    messages {
        integer id PK
        varchar topicId
        varchar message
        varchar transactionId
        datetime createdAt
    }
```

The tables have no foreign keys. They share Hedera IDs, stored as text: `accountId`, `tokenId` and `topicId`.

The column types were read in `sqlite_master` of `backend/hedera-wallet.db` on 2026-12-14.

Every table has two columns that the lists below leave out:

- `id`: an integer, the primary key, numbered by SQLite.
- `createdAt`: the date and time of the insert, set by SQLite.

Every column is required, except `topics.memo`.

### accounts

| Column | Type | Content |
|---|---|---|
| `accountId` | varchar | The account ID on Hedera. |
| `publicKey` | varchar | The public key of the account. The private key is never stored. |
| `initialBalance` | integer | The initial balance in HBAR. The default is 0. |

### associations

| Column | Type | Content |
|---|---|---|
| `accountId` | varchar | The account that was associated with the token. |
| `tokenId` | varchar | The token. |
| `status` | varchar | The code writes `ASSOCIATED`. |

### tokens

| Column | Type | Content |
|---|---|---|
| `tokenId` | varchar | The token ID on Hedera. |
| `name` | varchar | The name given at creation. |
| `symbol` | varchar | The symbol given at creation. |
| `initialSupply` | integer | The initial supply given at creation. |

### token_transfers

| Column | Type | Content |
|---|---|---|
| `fromAccountId` | varchar | The sender. |
| `toAccountId` | varchar | The receiver. |
| `tokenId` | varchar | The token. |
| `amount` | integer | The amount of the transfer. |
| `transactionId` | varchar | The transaction ID on Hedera. |

### topics

| Column | Type | Content |
|---|---|---|
| `topicId` | varchar | The topic ID on Hedera. |
| `memo` | varchar | The memo given at creation. It can be empty. |

### messages

| Column | Type | Content |
|---|---|---|
| `topicId` | varchar | The topic that received the message. |
| `message` | varchar | The text of the message. |
| `transactionId` | varchar | The transaction ID on Hedera. |

## Routes and tables

From the code:

| Table | Written by | Read by |
|---|---|---|
| `accounts` | `POST /accounts` | no route |
| `associations` | `POST /tokens/associate` | no route |
| `tokens` | `POST /tokens` | `GET /tokens` |
| `token_transfers` | `POST /tokens/transfer` | no route |
| `topics` | `POST /topics` | no route |
| `messages` | `POST /topics/:topicId/messages` | `GET /topics/:topicId/messages` |

## What is not stored

- The HBAR transfers (`POST /accounts/transfer`).
- The private key of a created account. The response of `POST /accounts` returns it once ([ADR 0022](adr/0022-private-key-returned-once-and-not-stored.md)).
- The balances. `GET /accounts/:accountId` reads them on Hedera.

## Look at the data in VS Code

1. Install the SQLite Viewer extension.
2. Right-click `backend/hedera-wallet.db` in the file explorer.
3. Choose "Open with SQLite Viewer".
4. Pick a table to see its rows.
