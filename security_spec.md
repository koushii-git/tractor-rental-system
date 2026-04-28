# TractorBoss Security Specification

## Data Invariants
- A Tractor must belong to a valid Owner (User).
- A Customer must be registered with an Owner.
- A Rental must reference an existing Tractor and Customer.
- A Maintenance record must reference an existing Tractor.
- A Driver must be registered with an Owner.
- Users can only access data they own (where `ownerId == request.auth.uid`).

## The "Dirty Dozen" Payloads (Denial Tests)
1. **Identity Spoofing**: Create a Tractor with `ownerId` set to another user's UID.
2. **State Shortcutting**: Update a Rental status from `ongoing` to `completed` without providing an `endTime`.
3. **Ghost Field Injection**: Add a `isVerified: true` field to a User profile.
4. **ID Poisoning**: Request a document with a 1KB string as an ID.
5. **Unauthorized Read**: Authenticated user trying to list another user's Tractors.
6. **Immutable Field Change**: Try to update `createdAt` of any document.
7. **Orphaned Rental**: Create a Rental for a non-existent Tractor ID.
8. **Negative Hourly Rate**: Set a Tractor's `hourlyRate` to `-100`.
9. **Recursive Cost Attack**: Create a deeply nested collection structure (not supported by schema).
10. **PII Leak**: Unauthenticated user trying to get a Customer's mobile number.
11. **Malicious Status Change**: Change Rental status to a value not in enum (e.g., "refunded").
12. **Future Timestamp**: Set `startTime` of a Rental to a future date manually (not using server timestamp).

## Access Matrix
| Collection | Create | Read (List/Get) | Update | Delete |
|------------|--------|-----------------|--------|--------|
| users      | Owner  | Owner           | Owner  | Deny   |
| tractors   | Owner  | Owner           | Owner  | Owner  |
| customers  | Owner  | Owner           | Owner  | Owner  |
| rentals    | Owner  | Owner           | Owner  | Owner  |
| maintenance| Owner  | Owner           | Owner  | Owner  |
| drivers    | Owner  | Owner           | Owner  | Owner  |
