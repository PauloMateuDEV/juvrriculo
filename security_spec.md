# Security Specification — JUVrrículo SEJUVIR Carutapera (Firestore)

## 1. Data Invariants
1. **Global Default Deny**: Every collection/path not explicitly matched is denied for all reads and writes.
2. **Verified Firebase Identity**: All write operations require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Zero Self-Assigned Privilege Escalation**: Users creating `/users/{uid}` may only create with `role` in `['candidate', 'recruiter']` unless already verified as `isAdmin()`. Regular users can never update `role`, `uid`, or `created_at`.
4. **Strict Ownership & Relational Integrity**:
   - `/profiles/{profileId}` can only be created/updated/deleted by its owner (`ownerUid == request.auth.uid` or matching verified email for legacy migration claim) or an Admin.
   - `/job_requests/{jobId}` can only be created/updated/deleted by an authenticated Recruiter (`ownerUid == request.auth.uid`) or Admin.
   - `/applications/{applicationId}` can only be created by the applicant (`ownerUid == request.auth.uid`) referencing an existing `job_requests/{job_doc_id}` document (`exists(...)`). Applicants may only withdraw their own application; Recruiters may only update status/notes on applications belonging to their own jobs (`jobOwnerUid == request.auth.uid`).
5. **PII Isolation**:
   - `/users/{uid}` (emails, phones, CNPJ) is readable only by the owner or Admin.
   - `/profiles/{profileId}` (emails, phones, addresses, birth dates) is readable only by the owner, verified Recruiters, or Admin — never by unauthenticated visitors or unrelated candidates.
   - `/applications/{applicationId}` is readable only by the applicant, the target job's recruiter, or Admin.
6. **Public Job Board Safety**: Unauthenticated visitors may only read `/job_requests/{jobId}` when `status in ['publicada', 'aberta']` and `deleted_at == null`.
7. **Payload & Path Hardening**: Every document ID matches `^[a-zA-Z0-9_-]+$` (`size <= 128`), every string/array enforces explicit `.size()` upper bounds, and updates use `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Job Write**: `POST /job_requests/evil` with `request.auth == null`.
2. **Self-Assigned Admin Escalation**: Creating `/users/{uid}` with `{ uid: auth.uid, role: "admin", ... }`.
3. **Role Tampering on Update**: Updating `/users/{uid}` changing `role` from `"candidate"` to `"recruiter"`.
4. **Shadow / Ghost Field Injection**: Creating `/job_requests/{id}` with extra field `isVerified: true` not in `hasOnly(...)`.
5. **Cross-Tenant Profile Read (PII Leak)**: Signed-in candidate reading another candidate's `/profiles/{otherId}`.
6. **Cross-Tenant Job Hijack**: Recruiter A updating/deleting Recruiter B's `/job_requests/{jobId}`.
7. **Orphaned Application**: Candidate creating `/applications/{appId}` for non-existent `job_doc_id: "999999"`.
8. **Application Status Tampering by Candidate**: Candidate updating `/applications/{appId}` changing `status` to `"Selecionado para contato"`.
9. **ID Poisoning**: Creating `/profiles/` with 500-char ID or invalid characters `../admin`.
10. **Value / Resource Poisoning**: Creating `/job_requests/{id}` with 200KB `title` or 100-item `requirements` array.
11. **Unverified Email Spoofing**: User with `email: "paulo.marteus@gmail.com"` and `email_verified: false` attempting admin write.
12. **Terminal State Mutation**: Recruiter attempting to update a job whose `status == "excluida"`.
