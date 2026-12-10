/**
 * Dirty Dozen Security Rule Verification Matrix for BLUEMOON MUSIC
 * Documents all 12 adversarial payloads blocked by firestore.rules.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Self-promote to admin', path: '/users/u1', payload: { role: 'admin' }, expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified admin email spoof', path: '/songs/s1', auth: { email: 'blumoonckenterprises@gmail.com', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-activate premium plan', path: '/users/u1', payload: { subscriptionPlan: 'premium_yearly' }, expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Auto-verify payment record', path: '/payments/p1', payload: { status: 'verified' }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow ghost field injection', path: '/feedback/f1', payload: { isApproved: true }, expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'User collection PII scraping', path: '/users', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Cross-user playlist item injection', path: '/playlists/other/items/i1', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Backdated timestamp spoof', path: '/playlists/p1', payload: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Document ID poisoning (>128 chars)', path: `/playlists/${'a'.repeat(200)}`, expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Non-admin song catalog mutation', path: '/songs/s1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Read private playlist by non-owner', path: '/playlists/private1', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Reporter modifying takedown status', path: '/copyright_reports/r1', payload: { status: 'dismissed' }, expected: 'PERMISSION_DENIED' },
] as const;
