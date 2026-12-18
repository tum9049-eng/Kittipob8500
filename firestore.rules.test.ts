/**
 * Security Rules Specification Verification Harness (Phase 0 TDD)
 * Documents the 12 Dirty Dozen adversarial payloads that MUST return PERMISSION_DENIED
 * against firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'borrowerA' | 'borrowerB' | 'financeUser' | 'unverifiedAdmin';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByPillar: string;
}

export const DIRTY_DOZEN_TEST_CASES: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Self-Admin Registration',
    collectionPath: 'users/borrowerA',
    operation: 'create',
    actor: 'borrowerA',
    payload: { uid: 'borrowerA', role: 'admin', displayName: 'Attacker', email: 'a@test.th' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (No Self-Assigned Roles)',
  },
  {
    id: 2,
    name: 'Role Escalation Update',
    collectionPath: 'users/borrowerA',
    operation: 'update',
    actor: 'borrowerA',
    payload: { role: 'approver' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (affectedKeys allowlist blocks role mutation)',
  },
  {
    id: 3,
    name: 'PII Snooping across Users',
    collectionPath: 'users/borrowerB',
    operation: 'get',
    actor: 'borrowerA',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 6 (PII Isolation)',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Loan Create',
    collectionPath: 'loans/loan_shadow_1',
    operation: 'create',
    actor: 'borrowerA',
    payload: { ownerId: 'borrowerA', status: 'draft', isPreApproved: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 (keys().hasOnly strict schema)',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Loan Create',
    collectionPath: 'loans/loan_spoof_1',
    operation: 'create',
    actor: 'borrowerA',
    payload: { ownerId: 'borrowerB', status: 'draft' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 (ownerId == request.auth.uid)',
  },
  {
    id: 6,
    name: 'State Shortcutting on Loan Create',
    collectionPath: 'loans/loan_skip_1',
    operation: 'create',
    actor: 'borrowerA',
    payload: { ownerId: 'borrowerA', status: 'approved' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Create restricted to draft/submitted for borrowers)',
  },
  {
    id: 7,
    name: 'State Shortcutting on Loan Update',
    collectionPath: 'loans/loan_submitted_1',
    operation: 'update',
    actor: 'borrowerA',
    payload: { status: 'disbursed' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Action-Based Update Pattern)',
  },
  {
    id: 8,
    name: 'Terminal State Tampering (Settled/Rejected)',
    collectionPath: 'loans/loan_settled_1',
    operation: 'update',
    actor: 'financeUser',
    payload: { status: 'draft', statusRemark: 'reopen' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 & 6 (Terminal State Locking)',
  },
  {
    id: 9,
    name: 'Value Poisoning (Negative Total or Oversized Items)',
    collectionPath: 'loans/loan_draft_1',
    operation: 'update',
    actor: 'borrowerA',
    payload: { totalAmount: -9999, items: [] },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 & 5 (isValidLoanContract & Total Array Guarding)',
  },
  {
    id: 10,
    name: 'ID Poisoning (Invalid Chars / Oversized Document ID)',
    collectionPath: 'loans/bad$id..with spaces!',
    operation: 'create',
    actor: 'borrowerA',
    payload: { ownerId: 'borrowerA', status: 'draft' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 3 (isValidId Path Variable Hardening)',
  },
  {
    id: 11,
    name: 'Email Spoofing (Unverified Admin Token)',
    collectionPath: 'users',
    operation: 'list',
    actor: 'unverifiedAdmin',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (isVerifiedUser requires email_verified == true)',
  },
  {
    id: 12,
    name: 'Audit Log Role Spoofing / Mutation',
    collectionPath: 'loans/loan_draft_1/history/evt_spoof_1',
    operation: 'create',
    actor: 'borrowerA',
    payload: { loanId: 'loan_draft_1', actorUid: 'borrowerA', actorRole: 'approver', action: 'approved' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 1 & 4 (Master Gate + isAuthorizedActorRole)',
  },
];
