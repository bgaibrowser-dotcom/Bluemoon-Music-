# Security Specification — BLUEMOON MUSIC

## 1. Data Invariants
1. **PII Isolation**: User emails, account statuses, and subscription metadata live strictly in `/users/{userId}` and are readable only by `isOwner(userId)` or `isAdmin()`. No blanket `isSignedIn()` reads on `/users`.
2. **RBAC Privilege Escalation Lock**: Regular users cannot assign `role: 'admin'`, `status: 'suspended'`, or self-activate `subscriptionPlan: 'premium_*'` on `/users/{userId}` or `/payments/{paymentId}` or `/subscriptions/{subscriptionId}`.
3. **Admin Authorization**: Only verified `blumoonckenterprises@gmail.com` (`email_verified == true`) or members of `/admins/{uid}` may mutate catalog tables (`/songs`, `/artists`, `/albums`, `/genres`, `/languages`), `/advertisements`, `/copyright_licenses`, `/settings`, or resolve `/payments` and `/copyright_reports`.
4. **Master Gate on Subcollections**: `/playlists/{playlistId}/items/{itemId}` verifies parent `/playlists/{playlistId}` exists and `ownerId == request.auth.uid` (or `isAdmin()`).
5. **Temporal & Immutable Integrity**: `createdAt == request.time` on creation; `createdAt`, `uid`, `ownerId`, `userId` are immutable on update.
6. **Public vs Private List Enforcement**: Public queries on `/songs` require `resource.data.isActive == true` unless `isAdmin()`. Public queries on `/playlists` require `resource.data.isPublic == true || resource.data.ownerId == request.auth.uid || isAdmin()`.
7. **Input Bounds**: Every string field enforces `.size() <= MAX` and document IDs enforce `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, length `<= 128`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Promote to Admin**: `PUT /users/{uid}` with `{ role: "admin" }` by a standard user -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: Request with `email: "blumoonckenterprises@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
3. **Fake Premium Self-Activation**: `PATCH /users/{uid}` updating `subscriptionPlan: "premium_yearly"` -> `PERMISSION_DENIED`.
4. **Auto-Verify Payment**: `POST /payments/{id}` with `status: "verified"` by a standard user -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field Injection**: `POST /feedback/{id}` with extra `{ isApproved: true }` field -> `PERMISSION_DENIED`.
6. **PII Scraping**: `LIST /users` by a non-admin signed-in user -> `PERMISSION_DENIED`.
7. **Cross-User Playlist Hijack**: `POST /playlists/{otherPlaylistId}/items/{itemId}` by non-owner -> `PERMISSION_DENIED`.
8. **Backdated Timestamp Spoof**: `POST /playlists/{id}` with `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: `POST /playlists/<1500-char-id>` -> `PERMISSION_DENIED`.
10. **Unauthorized Catalog Tampering**: `POST /songs/{id}` by a regular user -> `PERMISSION_DENIED`.
11. **Public Read of Private Playlist**: `GET /playlists/{privateId}` by non-owner -> `PERMISSION_DENIED`.
12. **Copyright Report Tampering**: `PATCH /copyright_reports/{id}` changing `status: "dismissed"` by reporter -> `PERMISSION_DENIED`.
