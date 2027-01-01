# Organizer Service — Future Work Tracker

> **Workflow:** Pending tasks live under **Pending Tasks**. As each task is completed, check it off (`[x]`) and move it down to **Completed Tasks** at the bottom of this file.

---

## Pending Tasks

### 1. Entities & Database Schema
- [ ] Mask `accountNumber` in `BankAccountResponse` DTO (e.g., `******7890`) instead of returning raw account number.
- [ ] Add `fetch = FetchType.LAZY` on `BankAccount.organizer` and `OrganizerDocument.organizer`, and rename `Organizer` table explicitly (`@Table(name = "organizers")`).
- [ ] Add `updatedAt` (`@UpdateTimestamp`) on `BankAccount`, and add `@Version` on entities for optimistic locking (`Organizer`, `BankAccount`, `OrganizerDocument`).
- [ ] Add DB-level/service invariants if needed: prevent duplicate `(organizer_id, account_number, ifsc)` on `BankAccount` and add admin verification endpoint for `BankAccount` (`PATCH /bankaccount/{bankAccountId}/verification`).
- [ ] Consider adding `reviewedBy` (`UUID`) on `OrganizerDocument` (and/or `Organizer`) for admin verification audit trails, and consider `SUSPENDED` in `OrganizerStatus`.
- [ ] Separate database schema per microservice (e.g., `weekend_organizer` instead of sharing `weekend` with `identity`) and externalize DB credentials via environment variables.

### 2. Inter-Service Communication (Identity ↔ Organizer)
- [ ] Re-enable and align `Role.ORGANIZER` / `UserStatus.ACTIVE` verification in `OrganizerServiceImplementation` (`save` & `findByUserId`) once admin verification flow is finalized.
- [ ] Replace temporary `PATCH /user/*/promote-organizer` `permitAll()` with gateway/service-to-service auth.

### 3. Repositories, Services & Controllers
- [ ] **IMPORTANT — Real File Upload & Centralized Local Storage:** Wire real `MultipartFile` upload in `DocumentController` / `DocumentService` (and logo upload on `Organizer`) and remove the temporary frontend upload checkbox mock (`storageKey` placeholder):
  - Store all uploaded files outside `Frontend/public/` and `src/main/resources/` in one external root configured via `APP_UPLOAD_DIR` (e.g., `G:/IntelliJ_Idea/Weeknd/uploads`, added to `.gitignore`).
  - Organize into domain subfolders: `avatars/`, `organizers/logos/` (public), `organizers/kyc/` (**private** — serve only via authenticated owner/admin endpoint, never expose publicly), `venues/`, and `experiences/`.
  - Prefer one shared media upload endpoint (`POST /api/media/upload?type=...`) returning `{ storageKey, url }` so all services stay storage-agnostic and can migrate cleanly to S3/Cloudinary later.
  - Enforce UUID filenames (prevent path traversal/overwrites), strict MIME validation (`image/jpeg`, `image/png`, `image/webp`, plus `application/pdf` for KYC), `5MB` size caps, and store relative `storageKey` values in DB.
- [ ] Add optional `GET /document?status=...` filter using `findAllByVerificationStatus` for admin review queue, and clean up unused imports in `DocumentController`, `OrganizerController`, `BankAccountService`, `BankAccountRepository`, `BankAccountServiceImplementation`, `OrganizerDocument`.
- [ ] Return `Optional<Organizer>` from `OrganizerRepository.findByUserId(UUID userId)` and add `Pageable` support (`Page<...>`) for `findAll` endpoints.
- [ ] Add admin verification & reactivation endpoints for `Organizer` (`PATCH /organizer/{organizerId}/verification`, `PATCH /organizer/{organizerId}/status`).
- [ ] Use `org.springframework.transaction.annotation.Transactional(readOnly = true)` on read methods across services and handle re-activation rules for soft-deleted (`INACTIVE`) organizers.
- [ ] Wrap controller responses in `ResponseEntity<...>` with proper HTTP status codes (`201 Created`, `204 No Content`, `200 OK`) under versioned plural routes (`/api/v1/organizers`, `/api/v1/organizers/{organizerId}/bank-accounts`, `/api/v1/organizers/{organizerId}/documents`, `/PATCH .../{documentId}/review`).
- [ ] Add `spring-boot-starter-validation` to `pom.xml` (Bean Validation for IFSC regex `^[A-Z]{4}0[A-Z0-9]{6}$`, account number length, UPI format, non-blank names) and `@Valid` in controllers.

### 4. Global Exception Handling & Logging
- [ ] Add `@ExceptionHandler` methods in `GlobalExceptionHandler` for `FeignException` (`503`), `MethodArgumentNotValidException` (`400`), and `DataIntegrityViolationException` (`409`).
- [ ] Upgrade `GlobalExceptionHandler` from `ResponseEntity<String>` to a structured JSON `ErrorResponse` DTO (or Spring `ProblemDetail`) containing `timestamp`, `status`, `error`, `message`, `path`, and `fieldErrors`, and use `logger.warn` instead of `logger.error` for `400` client errors.
- [ ] Replace `spring.jpa.show-sql=true` with `logging.level.org.hibernate.SQL=DEBUG`, add SLF4J `Logger` (`info`/`debug`/`warn`) calls in `OrganizerServiceImplementation`, `BankAccountServiceImplementation`, and `DocumentServiceImplementation` (never logging full bank account numbers or sensitive PII), and add MDC `requestId` filter + file logging.

### 5. Security, Eureka & Testing
- [ ] Add `spring-boot-starter-security` + JWT validation filter so only authenticated users can create/manage their own `Organizer` profile (matching `userId` from JWT) and only `ADMIN` can approve/reject verification.
- [ ] Restrict Actuator endpoints (`management.endpoints.web.exposure.include`) before production (do not expose `beans`, `env`, `mappings` publicly).
- [ ] Toggle Eureka client gracefully if testing standalone without Eureka Server running.
- [ ] Write unit tests (JUnit 5 + Mockito) for services, `@WebMvcTest` for controllers/`GlobalExceptionHandler`, and `@DataJpaTest` for repositories.

---

## Completed Tasks

- [x] Add CORS configuration (`CorsConfig`) in `organizer-service` for `http://localhost:3000`.
- [x] Add synchronous role promotion from `USER` to `ORGANIZER` (`PATCH /user/{userId}/promote-organizer` via Feign `UserIdentityService`) on organizer creation.
- [x] Add `city`, `logoUrl`, `instagramHandle`, and `websiteUrl` attributes to `Organizer` entity & DTOs.
- [x] Fix MySQL reserved keyword in `BankAccount`: rename `primary` column to `isPrimary` (`is_primary`).
- [x] Change `BankAccount.accountNumber` from `Long` to `String` (`length = 20`) and standardize `verificationStatus` (`length = 30`) and `createdAt` (`nullable = false, updatable = false`).
- [x] Add `@Table(name = "bank_account")` and `@JoinColumn(name = "organizer_id", ...)` in `BankAccount`.
- [x] Add `@Table(name = "organizer_document")`, `@UniqueConstraint` on `storage_key`, and `@JoinColumn(name = "organizer_id", ...)` in `OrganizerDocument`.
- [x] Add `@EnableFeignClients` and validate `userId` against `identity-service` via OpenFeign (`UserIdentityService`).
- [x] Add `existsByUserId(UUID userId)` to `OrganizerRepository`.
- [x] Create DTOs for `Organizer` (`CreateOrganizerRequest`, `UpdateOrganizerRequest`, `OrganizerResponse`, `OrganizerFullDetail`), `BankAccount` (`CreateBankAccountRequest`, `UpdateBankAccountRequest`, `BankAccountResponse`), and `OrganizerDocument` (`CreateDocumentRequest`, `ReUploadDocumentRequest`, `ReviewDocumentRequest`, `DocumentResponse`).
- [x] Implement `OrganizerService`, `OrganizerServiceImplementation` (with `@Transactional`, `saveAndFlush`, soft-delete), and `OrganizerController`.
- [x] Implement `BankAccountRepository`, `BankAccountService`, `BankAccountServiceImplementation` (including primary account switching & duplicate checks), and `BankAccountController` (with `/primary` patch route).
- [x] Implement `DocumentRepository`, `DocumentService`, `DocumentServiceImplementation` (with `save`, `reUpload` status reset, `reviewDocument` with `reviewedAt`, `findByOrganizerId`), and `DocumentController`.
- [x] Create `GlobalExceptionHandler` (`@RestControllerAdvice`) and register custom exceptions (`OrganizerNotFoundException`, `DuplicateOrganizerException`, `UserNotFoundException`, `NotVerifiedUserException`, `BankAccountNotFoundException`, `DuplicateAccountNumberException`, `DuplicateUpiIdException`, `OrganizerDocumentNotFoundException`, `DuplicateDocumentException`, `IllegalStateException`).
