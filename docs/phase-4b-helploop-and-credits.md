# Phase 4b: HelpLoop and community credits

1 credit = 1 minute of help. Credits are community points with no cash value.

## How credits move

| Event | Who | Wallet change | Ledger entry (idempotencyKey) |
| --- | --- | --- | --- |
| Sign up | System | New user +60 | `WELCOME_GRANT` (`welcome:<userId>`) |
| Post a help request | Creator | Creator −minutes (only if the balance is enough) | `HELP_HOLD` (`help:<id>:hold`) |
| Confirm help received | Creator | Helper +minutes | `HELP_RELEASE` (`help:<id>:release`) |
| Cancel (while OPEN or IN_PROGRESS) | Creator | Creator +minutes back | `HELP_REFUND` (`help:<id>:refund`) |

## Help request states

```
OPEN --(creator accepts an offer)--> IN_PROGRESS --(helper marks done)--> AWAITING_CONFIRMATION --(creator confirms)--> COMPLETED
OPEN / IN_PROGRESS --(creator cancels)--> CANCELLED
```

## Why credits can't be duplicated or go negative

1. **Transactions.** The status change and the wallet change are saved together, or not at all (`withTransaction`).
2. **Conditional updates.** `findOneAndUpdate({ _id, status: 'AWAITING_CONFIRMATION' }, ...)`: only the first
   click finds the request in that state. A second click finds nothing and gets 409.
3. **No negative balance.** `updateOne({ userId, balance: { $gte: amount } }, { $inc: { balance: -amount } })`
   matches nothing when the balance is too low, so the request is refused with 422.
4. **Unique ledger keys.** Even if a bug ran a payment twice, the unique `idempotencyKey` would reject the second entry.
5. **No balance-changing route.** `/api/wallet` is read-only. Only `wallet.service.js` changes balances.

## New API

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/help-requests` | Logged in (holds credits) |
| GET | `/api/help-requests?view=browse\|mine\|helping&category=&q=` | Logged in |
| GET | `/api/help-requests/:id` | Logged in (creator also sees all offers) |
| POST | `/api/help-requests/:id/offers` | Not the creator, once |
| PATCH | `/api/help-offers/:id/status` | Creator: ACCEPTED / REJECTED; helper: WITHDRAWN |
| POST | `/api/help-requests/:id/mark-done` | Chosen helper |
| POST | `/api/help-requests/:id/complete` | Creator (releases credits) |
| POST | `/api/help-requests/:id/cancel` | Creator (refunds credits) |
| GET | `/api/wallet` | Logged in: balance and credits held |
| GET | `/api/wallet/transactions?type=` | Logged in: own ledger |

## New pages

`/help` (Open requests, My requests, I'm helping), `/help/new`, `/help/:id` (different actions for
creator, helper and others), `/wallet` (balance, held credits, ledger). The dashboard lists open help requests.

## Tests (`tests/help.test.js`)

- 8: creating holds credits; accepting one offer rejects the others; not enough credits (422, nothing saved);
  no offer on your own request or twice; only the creator accepts.
- 9: mark done, confirm, helper +30 and ledger entries; cancel refunds once; no cancel after "done".
- 18: two confirmations at the same moment pay once; a later confirm does nothing.
