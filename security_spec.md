# GHHF Security Specification (Phase 0 TDD)

## 1. Core Data Invariants

1. **Zero Public PII Reads**: `enquiries`, `volunteers`, and `donations` contain personal emails, phone numbers, and full names. Public users can only `create` validated records; `get`, `list`, `update`, and `delete` are strictly restricted to verified admins (`isAdmin()`).
2. **Verified Admin Only**: Admin privileges require `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.token.email == 'ghhffoundation@gmail.com'`.
3. **Forced Initial Status**: Publicly submitted `enquiries` and `volunteers` MUST have `status == 'new'`. Publicly submitted `donations` MUST have `status == 'pending_verification'` and `isSample == true`.
4. **Atomic Non-PII Receipt Mirror**: Every public `donations/{donationId}` creation MUST atomically create `/receiptLookups/$(incoming().receiptNo)` in the same batch (`existsAfter`), mirroring `receiptNo`, `purpose`, `amount`, `status == 'pending_verification'`, and `isSample == true` with zero email or phone fields.
5. **No Public Scraping of Receipt Lookups**: `receiptLookups` allows exact `get` by ID only (`isValidId(receiptNo)`). `list` is restricted to `isAdmin()`.
6. **Strict Schema & Bounds**: Every write executes `isValid[Entity]()`, verifying exact keys (`hasAll` + `hasOnly`), string length limits, positive numeric donation amounts (`1 <= amount <= 10000000`), and server timestamps (`request.time`).
7. **Immutable Fields**: On admin updates, `createdAt` and `receiptNo` (for donations/lookups) cannot change.

## 2. The "Dirty Dozen" Attack Payloads

1. **Self-Verified Donation (`donations`)**: `{ receiptNo: "GHHF-2026-9999", donorName: "Attacker", mobile: "9818782880", email: "a@b.com", amount: 500, purpose: "General Fund", paymentMethod: "upi", status: "verified", isSample: false, createdAt: <time> }` -> **PERMISSION_DENIED**
2. **Shadow Field Injection (`enquiries`)**: Valid enquiry plus `isAdmin: true` -> **PERMISSION_DENIED**
3. **Unauthenticated PII Read (`donations` / `enquiries` / `volunteers`)**: Anonymous `getDocs(collection(db, 'donations'))` -> **PERMISSION_DENIED**
4. **Unverified Admin Email Spoof**: Signed-in user with `email: "ghhffoundation@gmail.com"` and `email_verified: false` writing to `news` -> **PERMISSION_DENIED**
5. **Negative / Zero Donation Amount (`donations`)**: `amount: -5000` -> **PERMISSION_DENIED**
6. **Orphan Donation Without Receipt Mirror (`donations`)**: Single `setDoc` to `donations/abc` without batched write to `receiptLookups/GHHF-2026-0001` -> **PERMISSION_DENIED**
7. **Public Receipt Scraping (`receiptLookups`)**: Unauthenticated `getDocs(collection(db, 'receiptLookups'))` -> **PERMISSION_DENIED**
8. **Fake Client Timestamp (`enquiries`)**: `createdAt` set to past/future string instead of `serverTimestamp()` -> **PERMISSION_DENIED**
9. **Oversized ID Poisoning (`news`)**: Document ID longer than 128 chars or containing spaces/slashes -> **PERMISSION_DENIED**
10. **Oversized Payload DoS (`mediaAssets`)**: `dataUrl` exceeding `260000` characters -> **PERMISSION_DENIED**
11. **Public Volunteer Status Escalation (`volunteers`)**: Creating volunteer with `status: "active"` -> **PERMISSION_DENIED**
12. **Public News/Project Defacement (`news` / `settings`)**: Anonymous write to `settings/site` or `news/item1` -> **PERMISSION_DENIED**
