# SizzlBrick Account & Online League Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict PII Isolation**: Email addresses live ONLY in `/users/{userId}`, which allows `read` exclusively to `isOwner(userId)`. Public studio profiles (`/sizzlbrick_profiles/{userId}`) and league teams NEVER store `email` or tokens.
2. **Global Handle Uniqueness**: Every public `@username` reserves a matching lowercase document in `/usernames/{username}`. Claims cannot overwrite an existing owner, and only the owner UID can delete their own old claim when renaming.
3. **Zero Plain-Text Passwords**: Passwords never appear in Firestore documents, rules, or client storage; Firebase Auth handles credential storage and account linking.
4. **UID Prefix & Owner Binding on Cloud Saves & Memberships**: `/studio_saves/{saveId}` and `/user_leagues/{entryId}` validate `{uid}__{slug}` format, bind `uid == request.auth.uid`, keep `uid` immutable, and enforce payload bounds.
5. **Private League Gatekeeping**: Private leagues (`visibility == 'PRIVATE'`) cannot be listed in queries. Joining a private league's `/teams/{teamId}` requires `joinInviteCode` matching the parent league's `inviteCode` (resolved via `/league_invites/{code}`, where `allow list: if false`).
6. **Head-to-Head Tamper Resistance & Terminal Locking**: On `/online_leagues/{leagueId}/matchups/{matchupId}`, once `status == 'FINAL'`, all updates are permanently blocked. While `'PENDING'`, a home player cannot overwrite an away human player's score (and vice versa); CPU auto-simulation during week rollover is restricted to the league commissioner or the human facing a CPU opponent.
7. **Master Gate on Subcollections**: Every read/write inside `/online_leagues/{leagueId}/teams` and `/online_leagues/{leagueId}/matchups` checks parent `/online_leagues/{leagueId}` via `get()`/`exists()`.
8. **Scoped Social Graph (`/sizzlbrick_friends`)**: Friend/Rival edges require `edgeId == uid + '__' + targetUid` and strictly restrict `list`/`read`/`write` to the edge owner (`uid == request.auth.uid`).
9. **Cross-Game School Locker (`/sizzlbrick_schools` & `/school_codes`)**: School cards only accept owner writes (`ownerUid == request.auth.uid`). Private schools can only be read by their owner; public schools or valid 6-char `/school_codes/{code}` lookups (with `allow list: if false`) allow safe cross-game import (e.g. from The Yard 26 into March Madness '26).
10. **Anti-Self-Vote Enforcement (`/online_leagues/{leagueId}/votes`)**: Vote IDs follow `{matchupId}__{voterUid}` so each account casts at most one vote per matchup. Rules verify the parent matchup document via `get()` and reject any vote targeting a human band owned by `request.auth.uid`.
11. **Per-User Recruiting Bids (`/online_leagues/{leagueId}/recruit_bids`)**: Bid IDs follow `{recruitId}__{bidderUid}`, preventing players from overwriting or deleting another band's scholarship bid.
12. **Safety Isolation (`/sizzlbrick_blocks` & `/sizzlbrick_reports`)**: Block lists are strictly owner-only (`uid == request.auth.uid`). Reports are write-only dropboxes (`allow read, list, update, delete: if false`) bound to `reporterUid == request.auth.uid`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **PII Leak Attempt**: Signed-in user B tries `get(/users/userA)` -> DENIED (`isOwner(userId)`).
2. **Identity Spoofing on Profile Create**: User B tries `create(/sizzlbrick_profiles/userB)` with `{ uid: "userA", ... }` -> DENIED (`incoming().uid == request.auth.uid`).
3. **Username Hijack**: User B tries to overwrite `/usernames/sosadagr8` already owned by User A -> DENIED (`!exists(...)`).
4. **Ghost Field Injection**: User A includes `{ isAdmin: true }` in `/online_leagues/{id}` or `/sizzlbrick_profiles/{uid}` -> DENIED (`hasOnly(...)`).
5. **Private League Scraping**: User C queries `list /online_leagues` without filtering `visibility == 'PUBLIC'` -> DENIED.
6. **Private League Unauthorized Join**: User C tries to `create(/online_leagues/priv1/teams/userC)` without the valid `joinInviteCode` -> DENIED.
7. **Score Spoofing Against Human Opponent**: Home player attempts to overwrite `awayScore` or `awaySubmitted` when `awayIsCpu == false` -> DENIED.
8. **Post-Final Matchup Tampering**: Player attempts to update a matchup after `status == 'FINAL'` -> DENIED (Terminal State Locking).
9. **Unauthorized Season Rollover**: Non-commissioner tries to mutate `currentWeek`, `totalWeeks`, or `status` on `/online_leagues/{leagueId}` -> DENIED.
10. **Friend / Block List Scraping**: User B queries `/sizzlbrick_friends` or `/sizzlbrick_blocks` where `uid == userA` -> DENIED (`resource.data.uid == request.auth.uid`).
11. **Self-Vote & Double-Vote Attack**: Home player creates `/online_leagues/{id}/votes/{matchupId}__{homeUid}` with `choice: 'HOME'` -> DENIED via `get()` matchup check.
12. **Blanket Scraping & Report Reading**: Querying `list /users`, `list /usernames`, `list /league_invites`, `list /school_codes`, or reading `/sizzlbrick_reports` -> DENIED.
13. **Cross-Owner School Overwrite**: User B tries to update or delete User A's `/sizzlbrick_schools/{userA__yard1}` -> DENIED (`ownerUid == request.auth.uid`).
14. **Recruiting Bid Sabotage**: User B tries to modify `/online_leagues/{id}/recruit_bids/{recruitId}__{userA}` -> DENIED (`bidderUid == request.auth.uid`).
