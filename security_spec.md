# InstantGig Security Specification (Phase 0)

## 1. Data Invariants

1. **PII Isolation**: Private account metadata (`email`) in `/users/{userId}` can only be read or written by the authenticated owner (`request.auth.uid == userId`). Public `/profiles/{userId}` documents contain zero PII (`email`, `phone`, `address`).
2. **Account Type Integrity**: Users may select `employer` or `worker` as `accountType`, never any administrative role. `uid` and `userId` must strictly match `request.auth.uid`.
3. **Gig Ownership & Lifecycle**: A gig in `/gigs/{gigId}` can only be created by a verified signed-in user with `employerId == request.auth.uid` and initial `status == 'open'`. Once `status` reaches `'completed'` or `'cancelled'`, it is terminal and locked from further updates.
4. **Application Relational Integrity**: An application in `/applications/{applicationId}` cannot exist without an existing `open` gig in `/gigs/{gigId}`, and `employerId` must match the gig's `employerId`. Only the worker (`workerId`) can create it in `'applied'` state.
5. **Tiered Application Transitions**:
   - Only the gig's `employerId` can transition `status` through `applied -> under_review -> selected | rejected` and `selected -> completed`, or set `employerReviewed = true` once `completed`.
   - Once an application reaches `'rejected'`, it is terminal. Once `'completed'`, status cannot change; only `employerReviewed` / `workerReviewed` may flip from `false` to `true`.
   - Only the `workerId` can update `coverNote`/`proposedRate`/`availabilityNote` while `status == 'applied'`, or set `workerReviewed = true` when `status == 'completed'`.
6. **Verified Mutual Reviews**: A review in `/reviews/{reviewId}` can only be created when the referenced `/applications/{applicationId}` exists, has `status == 'completed'`, and the reviewer is one of the two transaction participants (`workerId` or `employerId`) reviewing the opposite party (`targetUserId`). Reviews are immutable.
7. **Server Timestamps**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing (Gig)**: Creating a gig with `employerId: "other-user-uid"` while authenticated as `"attacker-uid"`. -> `PERMISSION_DENIED`
2. **Shadow Field Injection (Profile)**: Creating a profile with an unexpected field `isVerified: true` or `isAdmin: true`. -> `PERMISSION_DENIED`
3. **PII Blanket Read (`/users`)**: Authenticated user `"user-b"` attempting `getDoc` on `/users/user-a` or `getDocs` on `/users`. -> `PERMISSION_DENIED`
4. **ID Poisoning**: Attempting `setDoc` on `/gigs/../../../bad$id` or a 1.5KB string document ID. -> `PERMISSION_DENIED`
5. **Orphaned Application**: Creating an application referencing a non-existent `gigId: "fake-gig-999"`. -> `PERMISSION_DENIED`
6. **Employer Hijack on Application**: Creating an application for a valid gig while setting `employerId` to the attacker's own UID to gain review control. -> `PERMISSION_DENIED`
7. **State Shortcutting (Worker Self-Select)**: Worker updating their own application `status` from `'applied'` to `'selected'` or `'completed'`. -> `PERMISSION_DENIED`
8. **Terminal State Mutation**: Employer attempting to change a `'rejected'` application back to `'selected'` or a `'completed'` gig back to `'open'`. -> `PERMISSION_DENIED`
9. **Value Poisoning**: Updating an application with `coverNote` of 50,000 characters or `budgetAmount: -500`. -> `PERMISSION_DENIED`
10. **Fake Review Injection**: Creating a review for a gig whose application status is still `'applied'` (not `'completed'`), or reviewing oneself (`reviewerId == targetUserId`). -> `PERMISSION_DENIED`
11. **Timestamp Forgery**: Creating a gig with a backdated client timestamp `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` instead of `serverTimestamp()`. -> `PERMISSION_DENIED`
12. **Unauthorized Application List Scrape**: Authenticated user querying `collection(db, 'applications')` without filtering by `workerId == uid` or `employerId == uid`. -> `PERMISSION_DENIED`
