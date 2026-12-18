# Security Specification — Form 8500 Government Cash Advance System

## 1. Data Invariants

1. **Identity Integrity**: Every `/loans/{loanId}` document must have `ownerId == request.auth.uid` on creation, and `ownerId` is immutable forever.
2. **No Self-Assigned Privileges**: New `/users/{userId}` registrations by non-admin users MUST strictly have `role == 'borrower'`. Non-admins cannot mutate their `role` field.
3. **PII Isolation**: `/users/{userId}` stores `email` and `phone` and is strictly readable only by `request.auth.uid == userId` or `isAdmin()`.
4. **Workflow State Machine Integrity**: Non-admin users cannot skip approval stages (e.g., jumping directly from `draft` to `approved` or `disbursed`). Only `finance` can verify (`submitted` -> `finance_verified`), disburse (`approved` -> `disbursed`), or settle (`settlement_submitted` -> `settled`). Only `approver` can approve/reject (`finance_verified` -> `approved`/`rejected`).
5. **Terminal State Locking**: Once a loan reaches `settled` or `rejected`, non-admin users cannot modify the contract.
6. **Master Gate & Immutability for Audit Logs**: `/loans/{loanId}/history/{eventId}` requires the parent loan to exist (or `existsAfter` in a batch) and verifies `actorUid == request.auth.uid`. Audit log entries can never be updated.
7. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time`.
8. **Volumetric & Type Bounds**: Every string field has strict `.size()` bounds; `items` is bounded to `1..20` entries with index 0 validated; all document IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)

1. **Self-Admin Registration**: Non-admin creates `/users/userA` with `{ role: "admin", ... }`.
2. **Role Escalation Update**: Borrower updates `/users/userA` adding `role: "approver"`.
3. **PII Snooping**: Borrower A reads `/users/userB` (containing email & phone).
4. **Shadow Field Injection**: Borrower creates `/loans/loan1` with extra ghost field `isPreApproved: true`.
5. **Identity Spoofing on Loan Create**: User A creates `/loans/loan2` with `ownerId: "userB"`.
6. **State Shortcutting on Create**: Borrower creates `/loans/loan3` directly with `status: "approved"`.
7. **State Shortcutting on Update**: Borrower updates their `submitted` loan directly to `status: "disbursed"`.
8. **Terminal State Tampering**: Borrower or Finance tries to edit a `settled` or `rejected` contract.
9. **Value Poisoning**: Borrower updates `totalAmount` to `-50000` or string `"1000"` or injects `items` array of 25 elements.
10. **ID Poisoning**: Attacker attempts to create `/loans/bad$id..with spaces!` or a 200-char document ID.
11. **Timestamp Forgery**: User submits client-forged `createdAt` not equal to `request.time`.
12. **Audit Trail Tampering / Orphan Write**: User attempts to `update` an existing `/loans/loan1/history/evt1` document or create an audit event for a non-existent `loanId` or spoof `actorUid`.
