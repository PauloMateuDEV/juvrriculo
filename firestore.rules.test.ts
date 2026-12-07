/**
 * Phase 0 Payload-First Security Test Suite for JUVrrículo Firestore Rules.
 * Documents and verifies the "Dirty Dozen" adversarial payloads against firestore.rules invariants.
 */

export interface SecurityTestCase {
  name: string;
  operation: "get" | "list" | "create" | "update" | "delete";
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: "PERMISSION_DENIED" | "ALLOW";
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    name: "1. Unauthenticated Job Write",
    operation: "create",
    path: "/job_requests/job_unauth",
    auth: null,
    payload: { id: 999, ownerUid: "x", company_name: "Evil", title: "Hack", description: "Test", status: "publicada" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "2. Self-Assigned Admin Role on User Create",
    operation: "create",
    path: "/users/attacker_uid",
    auth: { uid: "attacker_uid", email: "attacker@example.com", email_verified: true },
    payload: { uid: "attacker_uid", email: "attacker@example.com", name: "Attacker", role: "admin" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "3. Role Tampering on User Update",
    operation: "update",
    path: "/users/cand_uid",
    auth: { uid: "cand_uid", email: "cand@example.com", email_verified: true },
    payload: { role: "recruiter" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "4. Shadow Ghost Field Injection on Job",
    operation: "create",
    path: "/job_requests/job_shadow",
    auth: { uid: "rec_uid", email: "rec@example.com", email_verified: true },
    payload: { ownerUid: "rec_uid", company_name: "Loja", title: "Vaga", description: "Desc", status: "publicada", isVerified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "5. Cross-Tenant Candidate Profile PII Read",
    operation: "get",
    path: "/profiles/other_candidate_id",
    auth: { uid: "cand_uid", email: "cand@example.com", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "6. Cross-Tenant Job Hijack Update",
    operation: "update",
    path: "/job_requests/recruiter_b_job",
    auth: { uid: "rec_a_uid", email: "reca@example.com", email_verified: true },
    payload: { title: "Hijacked" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "7. Orphaned Application for Non-Existent Job",
    operation: "create",
    path: "/applications/app_orphan",
    auth: { uid: "cand_uid", email: "cand@example.com", email_verified: true },
    payload: { job_id: 999999, job_doc_id: "999999", ownerUid: "cand_uid", status: "Recebida" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "8. Candidate Self-Approving Application Status",
    operation: "update",
    path: "/applications/app_1",
    auth: { uid: "cand_uid", email: "cand@example.com", email_verified: true },
    payload: { status: "Selecionado para contato" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "9. ID Poisoning on Profile Path",
    operation: "create",
    path: "/profiles/invalid..id$%20" + "x".repeat(150),
    auth: { uid: "cand_uid", email: "cand@example.com", email_verified: true },
    payload: { ownerUid: "cand_uid", full_name: "Test", title: "Dev", email: "cand@example.com" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "10. Value Poisoning Oversized Title",
    operation: "create",
    path: "/job_requests/job_big",
    auth: { uid: "rec_uid", email: "rec@example.com", email_verified: true },
    payload: { ownerUid: "rec_uid", company_name: "Loja", title: "A".repeat(500), description: "Desc", status: "publicada" },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "11. Unverified Email Admin Spoof",
    operation: "get",
    path: "/system_heartbeats/hb_1",
    auth: { uid: "spoof_uid", email: "paulo.marteus@gmail.com", email_verified: false },
    expected: "PERMISSION_DENIED",
  },
  {
    name: "12. Terminal State Mutation on Deleted Job",
    operation: "update",
    path: "/job_requests/deleted_job_1",
    auth: { uid: "rec_uid", email: "rec@example.com", email_verified: true },
    payload: { status: "publicada" },
    expected: "PERMISSION_DENIED",
  },
];
