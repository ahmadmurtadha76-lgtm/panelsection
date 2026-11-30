# Security Specification & Eight Pillars Verification

## 1. Data Invariants
- `/pricelists/current` holds panel (`DOL`, `SD`, `VSD`), `SENSOR`, and `INV` (`abb`, `cue`) pricing maps with `updatedByUid == request.auth.uid` and `updatedAt == request.time`.
- `/app_settings/config` holds `sales` (bounded array <= 100), `adm` (64-char hex SHA-256), `sheetUrl` (<= 500 chars), `sheetToken` (<= 200 chars), `updatedByUid == request.auth.uid`, and `updatedAt == request.time`.
- `/admins/{userId}` holds verified admin records (`email`, `createdAt == request.time`).
- Only verified Admins (`request.auth != null && request.auth.token.email_verified == true` and either bootstrapped admin `AhmadMurtadha76@gmail.com` or `exists(/databases/$(database)/documents/admins/$(request.auth.uid))`) may write to `/pricelists/{docId}` or `/app_settings/{docId}`.
- Collection `list` queries are denied (`allow list: if false`) on all collections; only explicit document `get` on hardened singleton IDs (`current`, `config`) or owner/admin UID docs is permitted.
- Client-supplied timestamps, shadow keys, oversized strings/arrays, and non-matching `updatedByUid` values are rejected.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/pricelists/current`.
2. Non-admin authenticated user writing `/pricelists/current`.
3. Verified email spoof where `request.auth.token.email_verified == false`.
4. Shadow field injection (`extraAdminFlag: true`) on `/pricelists/current`.
5. Forged `updatedByUid` pointing to a different UID on `/pricelists/current`.
6. Client-backdated `updatedAt` (not equal to `request.time`) on `/pricelists/current`.
7. Oversized `docId` (> 128 chars) or invalid characters on `/pricelists/{docId}`.
8. Writing a non-singleton document `/pricelists/arbitraryId` instead of `current`.
9. Collection `list` scrape on `/pricelists` or `/app_settings` or `/admins`.
10. Self-promotion write by non-admin user to `/admins/{theirUid}`.
11. Unbounded `sales` list (> 100 entries) or invalid `adm` hash length (`!= 64`) on `/app_settings/config`.
12. `sheetUrl` > 500 chars or `sheetToken` > 200 chars DoS payload on `/app_settings/config`.
