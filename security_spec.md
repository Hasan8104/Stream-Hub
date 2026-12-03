# StreamHub Firestore Security Specification

## 1. Data Invariants
1. A `UserChannel` document at `/users/{userId}` can only be created or modified by the authenticated user matching `{userId}` (`request.auth.uid == userId`), and never contains private PII such as email addresses.
2. A `Video` document at `/videos/{videoId}` must declare `authorId == request.auth.uid` on creation, start with `views == 0`, `likes == []`, `dislikes == []`, and have immutable `authorId` and `createdAt`.
3. Non-authors can never edit video metadata (`title`, `description`, `videoUrl`, `thumbnailUrl`, `visibility`, `category`); signed-in viewers may only update `likes`/`dislikes` or increment `views` by 1.
4. `Comment` documents at `/videos/{videoId}/comments/{commentId}` require an existing parent video (`exists(/databases/$(database)/documents/videos/$(videoId))`) and must bind `userId == request.auth.uid`.
5. `Subscription` documents at `/subscriptions/{subscriptionId}` must bind `subscriberId == request.auth.uid`, match deterministic ID `{subscriberId}_{channelId}`, and can only be listed/deleted by `subscriberId`.
6. User playlists (`/users/{userId}/playlists/{playlistId}`) and watch history (`/users/{userId}/history/{videoId}`) are strictly owner-only.

## 2. The Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Video Create**: `{ authorId: "other-uid", title: "Hijacked", ... }` -> `PERMISSION_DENIED`.
2. **Ghost / Shadow Field on Video Create**: `{ authorId: uid, isFeatured: true, ... }` -> `PERMISSION_DENIED`.
3. **Fake Initial Views on Video Create**: `{ authorId: uid, views: 999999, ... }` -> `PERMISSION_DENIED`.
4. **Client Timestamp Tampering**: `{ authorId: uid, createdAt: "2020-01-01T00:00:00Z" }` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Creating `/videos/${'a'.repeat(300)}` -> `PERMISSION_DENIED`.
6. **Unauthorized Video Edit by Non-Owner**: Updating `title` or `videoUrl` when `existing().authorId != uid` -> `PERMISSION_DENIED`.
7. **Unbounded Array / Type Poisoning**: Updating `likes` with > 500 elements or non-list -> `PERMISSION_DENIED`.
8. **View Count Manipulation**: Setting `views: existing().views + 500` in one update -> `PERMISSION_DENIED`.
9. **Orphaned Comment**: Creating a comment under `/videos/nonexistent/comments/c1` -> `PERMISSION_DENIED`.
10. **Comment Impersonation**: Creating comment with `userId: "someone-else"` -> `PERMISSION_DENIED`.
11. **Subscription Scraping**: Listing `/subscriptions` without `subscriberId == request.auth.uid` filter -> `PERMISSION_DENIED`.
12. **Private Video Scraping**: Listing `/videos` where `visibility == 'private'` as a different user -> `PERMISSION_DENIED`.
