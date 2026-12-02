import assert from 'node:assert/strict';

/**
 * Dirty Dozen adversarial payload test definitions matching security_spec.md.
 * Run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`) when
 * an emulator instance is active.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Identity Spoofing on Create',
    path: 'users/victim_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'create',
    payload: { ownerId: 'victim_uid', slotId: 'slot_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Bypass',
    path: 'users/attacker_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: false },
    op: 'create',
    payload: { ownerId: 'attacker_uid', slotId: 'slot_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Orphaned Save Creation without parent /users/{uid}',
    path: 'users/no_parent_uid/saves/slot_1',
    auth: { uid: 'no_parent_uid', email_verified: true },
    op: 'create',
    payload: { ownerId: 'no_parent_uid', slotId: 'slot_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Ghost Field / Shadow Write',
    path: 'users/attacker_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'update',
    payload: { isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Owner Mutation on Update',
    path: 'users/attacker_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'update',
    payload: { ownerId: 'victim_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'CreatedAt Timestamp Tampering',
    path: 'users/attacker_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'create',
    payload: { createdAt: new Date('2020-01-01T00:00:00Z') },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning with invalid characters',
    path: 'users/attacker_uid/saves/slot$bad!',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'create',
    payload: { ownerId: 'attacker_uid', slotId: 'slot$bad!' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid Character Injection',
    path: 'users/attacker_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'create',
    payload: { character: 'admin_god', slotId: 'slot_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Backpack Overflow / Poisoned Drop Array',
    path: 'users/attacker_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'update',
    payload: { carriedDrops: ['InvalidItem'], maxCarry: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Upgrades Map Tampering',
    path: 'users/attacker_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'update',
    payload: { upgrades: { poderArcano: -99, godMode: 1 } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Cross-User Save Read',
    path: 'users/victim_uid/saves/slot_1',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'get',
    payload: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket User Collection Listing',
    path: 'users',
    auth: { uid: 'attacker_uid', email_verified: true },
    op: 'list',
    payload: null,
    expected: 'PERMISSION_DENIED',
  },
] as const;

assert.equal(DIRTY_DOZEN_CASES.length, 12);
