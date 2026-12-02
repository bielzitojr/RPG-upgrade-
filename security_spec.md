# Security Specification — Crônicas Arcanas 3D Cloud Saves

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and `/users/{userId}/saves/{saveId}` belongs exclusively to `userId == request.auth.uid`, with verified email (`request.auth.token.email_verified == true`) required for all writes.
2. **Master Gate Relational Sync**: A `GameSave` under `/users/{userId}/saves/{saveId}` cannot exist without a valid parent `/users/{userId}` account anchor owned by the same UID.
3. **No PII Storage**: Neither `/users/{userId}` nor `/users/{userId}/saves/{saveId}` stores emails, phone numbers, or sensitive personal data.
4. **Strict Slot & Character Allowlists**: `saveId` must equal `slotId` and match `^[a-zA-Z0-9_\-]+$` with length `<= 128`; `slotId` must be in `['slot_1', 'slot_2', 'slot_3', 'autosave']`; `character` must be in `['biel', 'ariana', 'ely', 'martins', 'francis', 'anchie', 'baldur', 'harley', 'sandra', 'taiga', 'teka', 'theo']`.
5. **Bounded Backpack & Numeric Ranges**: `carriedDrops` is bounded (`<= 200`, `<= maxCarry`) and restricted via `.hasOnly(...)` to valid `DropKind` strings. All coordinates, HP, stats, gold, kills, and upgrade levels are strictly type- and range-checked.
6. **Immutable Identity & Temporal Integrity**: `ownerId`, `slotId`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: Write to `/users/victim_uid/saves/slot_1` with `ownerId: "victim_uid"` while signed in as `attacker_uid`.
2. **Unverified Email Bypass**: Create a valid `GameSave` with `request.auth.token.email_verified == false`.
3. **Orphaned Save Creation**: Create `/users/uid/saves/slot_1` before `/users/uid` exists.
4. **Ghost Field / Shadow Write**: Create or update a `GameSave` adding an undeclared field `{ isVerified: true }`.
5. **Owner Mutation on Update**: Update an existing `GameSave` changing `ownerId` from `attacker_uid` to `victim_uid`.
6. **CreatedAt Tampering**: Update an existing `GameSave` changing `createdAt`, or create with a client-supplied past timestamp instead of `request.time`.
7. **ID Poisoning**: Attempt to write `/users/uid/saves/slot_1$invalid` or a 1,500-character document ID.
8. **Invalid Character / Slot Injection**: Create a save with `character: "admin_god"` or `slotId: "slot_99"`.
9. **Backpack Overflow / Poisoned Array**: Write `carriedDrops: ["InvalidItem"]` or `carriedDrops.size() > maxCarry`.
10. **Upgrades Map Tampering**: Update `upgrades` with `{ poderArcano: -99, godMode: 1 }`.
11. **Cross-User Read / Query Scraping**: Read or list `/users/victim_uid/saves` as `attacker_uid`.
12. **Blanket User Listing**: List `/users` collection as any signed-in user.
