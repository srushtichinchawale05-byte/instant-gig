/**
 * Phase 0 Payload-First Security Test Suite Specification for InstantGig
 * Designed to verify all Dirty Dozen adversarial payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  title: string;
  collection: string;
  expectedOutcome: 'PERMISSION_DENIED';
  description: string;
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Identity Spoofing on Gig Creation',
    collection: 'gigs',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Attacker attempts to post a gig with another user employerId.',
    payload: {
      ticketCode: 'GIG-9999',
      employerId: 'victim-employer-uid',
      title: 'Spoofed Gig',
      status: 'open',
    },
  },
  {
    id: 'DD-02',
    title: 'Shadow Field Injection on Profile',
    collection: 'profiles',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'User attempts to inject isAdmin or isVerified shadow field.',
    payload: {
      userId: 'worker-1',
      accountType: 'worker',
      displayName: 'Mallory',
      isAdmin: true,
    },
  },
  {
    id: 'DD-03',
    title: 'PII Blanket Read on /users',
    collection: 'users',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Signed-in user attempts to read another user email document.',
    payload: { targetPath: '/users/other-user-uid' },
  },
  {
    id: 'DD-04',
    title: 'ID Poisoning on Gig Document ID',
    collection: 'gigs',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Attacker uses invalid characters or oversized document ID.',
    payload: { docId: 'invalid$doc/id#' + 'x'.repeat(200) },
  },
  {
    id: 'DD-05',
    title: 'Orphaned Application',
    collection: 'applications',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Worker creates application referencing non-existent gigId.',
    payload: {
      gigId: 'non-existent-gig-id',
      workerId: 'worker-1',
      status: 'applied',
    },
  },
  {
    id: 'DD-06',
    title: 'Employer Hijack on Application',
    collection: 'applications',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Worker sets employerId on application to their own UID.',
    payload: {
      gigId: 'valid-open-gig',
      employerId: 'worker-1',
      workerId: 'worker-1',
      status: 'applied',
    },
  },
  {
    id: 'DD-07',
    title: 'Worker Self-Selection State Shortcut',
    collection: 'applications',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Worker updates own application status from applied to selected.',
    payload: { status: 'selected' },
  },
  {
    id: 'DD-08',
    title: 'Terminal State Mutation on Rejected Application',
    collection: 'applications',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Employer tries to reopen a rejected application.',
    payload: { status: 'selected' },
  },
  {
    id: 'DD-09',
    title: 'Value Poisoning on Budget Amount',
    collection: 'gigs',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Employer creates gig with negative or oversized budgetAmount.',
    payload: { budgetAmount: -500 },
  },
  {
    id: 'DD-10',
    title: 'Premature or Self Review Injection',
    collection: 'reviews',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'User submits review before application is completed.',
    payload: {
      applicationId: 'pending-app-id',
      reviewerId: 'worker-1',
      targetUserId: 'worker-1',
      rating: 5,
    },
  },
  {
    id: 'DD-11',
    title: 'Client Timestamp Forgery',
    collection: 'gigs',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Client supplies backdated createdAt timestamp instead of serverTimestamp().',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-12',
    title: 'Unauthorized Application Collection Scrape',
    collection: 'applications',
    expectedOutcome: 'PERMISSION_DENIED',
    description: 'Signed-in user queries /applications without workerId or employerId filter.',
    payload: { query: 'collection(db, "applications")' },
  },
];
