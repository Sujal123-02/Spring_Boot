# Venue Service — Future Work Tracker

> **Workflow:** Pending tasks live under **Pending Tasks**. As each task is completed, check it off (`[x]`) and move it down to **Completed Tasks** at the bottom of this file.

---

## Pending Tasks

### 1. Entities & Database Schema
- [ ] Add explicit `@Table(name = "...")` names (`venues`, `venue_images`, `venue_operating_hours`, `venue_resources`) and indexes (`city`, `organizer_id` on `Venue`).
- [ ] Add `createdAt`/`updatedAt` timestamps on child entities (`VenueResource`, `VenueAmenity`, `VenueOperatingHours`) and `reviewedAt` on `Venue` (plus `@Version` for optimistic locking across entities).
- [ ] Enforce DB/service invariants: at most one primary image per venue (`VenueImage`), valid `openingTime < closingTime` when `closed = false` (`VenueOperatingHours`), and capacity bounds check on `VenueResource.capacity` vs `Venue.totalCapacity`.
- [ ] Consider adding `INACTIVE` to `ResourceStatus` (or `VenueResource` soft-delete) once `Booking`/`Experience` references `resourceId`.
- [ ] Separate database schema per microservice (e.g., `weekend_venue` instead of sharing `weekend` with `identity`/`organizer`) and externalize DB credentials via environment variables.

### 2. Inter-Service Communication (`organizer-service` ↔ `venue-service`)
- [ ] Enforce `organizer.verificationStatus == VerificationStatus.VERIFIED` in `VenueServiceImplementation.checkValidOrganizer` once organizer verification flows are active, and use `InvalidOrganizerStateException` when an organizer is not verified.
- [ ] Rename `OrganizerOrganizerService` to `OrganizerClient` (or `OrganizerServiceClient`), add explicit `@PathVariable("organizerId")`, and handle `FeignException` (`503`) when `organizer-service` is unavailable.

### 3. Repositories, Services & Controllers
- [ ] **VenueResource:** Create DTOs (`CreateVenueResourceRequest`, `UpdateVenueResourceRequest`, `ChangeResourceStatusRequest`, `VenueResourceResponse`), `VenueResourceRepository`, `VenueResourceService`, `VenueResourceServiceImplementation`, and `VenueResourceController`.
- [ ] **VenueAmenity:** Create repository, DTOs, service, and controller (`/amenity`).
- [ ] **VenueImage:** Create repository, DTOs, service (single `isPrimary` image logic + `displayOrder`), and controller (`/image` + local/cloud `MultipartFile` upload).
- [ ] **Centralized Local Image Storage (Platform-wide):**
  - Store all runtime uploads outside `Frontend/public/` and `src/main/resources/` in one external root configured via `APP_UPLOAD_DIR` (e.g., `G:/IntelliJ_Idea/Weeknd/uploads`, gitignored).
  - Separate subfolders by type: `avatars/`, `organizers/logos/`, `organizers/kyc/` (private), `venues/`, and `experiences/`.
  - Build a shared upload/media endpoint (`POST /api/media/upload?type=...` and `GET /api/media/{folder}/{filename}` blocking `kyc` from public access) OR per-service `MultipartFile` + `WebMvcConfigurer` resource handlers.
  - Enforce UUID-renamed filenames (`UUID.randomUUID() + ext`), MIME (`image/jpeg`, `image/png`, `image/webp`) + size validation (`5MB`), and store relative `storageKey` (e.g., `venues/<uuid>.jpg`) in DB instead of hardcoded `localhost` URLs.
- [ ] **VenueOperatingHours:** Create repository, DTOs (bulk weekly schedule + single-day update), service (time range validation), and controller (`/operating-hours`).
- [ ] Polish `VenueServiceImplementation`: throw `VenueNotFoundException` (`404`) instead of `IllegalArgumentException` (`400`) when updating an `INACTIVE` venue, wire `VenueFullDetail` endpoint (`GET /venue/{venueId}/details`), reset `verificationStatus` when core venue details change, and expose filter endpoints (`city`, `venueType`, `verificationStatus`) with `Pageable` pagination.
- [ ] Wrap controller responses in `ResponseEntity<...>` with proper HTTP status codes (`201 Created`, `204 No Content`, `200 OK`) under versioned plural routes (`/api/v1/venues`, etc.).
- [ ] Add `spring-boot-starter-validation` to `pom.xml` (phone, email, pincode, lat/lng bounds, capacity `> 0`) and `@Valid` in controllers.

### 4. Global Exception Handling & Logging
- [ ] Add `@ExceptionHandler` methods in `GlobalExceptionHandler` for child entity exceptions (`VenueResourceNotFoundException`, `DuplicateVenueResourceException`, etc.), `FeignException` (`503`), `IllegalStateException` (`400`), `MethodArgumentNotValidException` (`400`), and `DataIntegrityViolationException` (`409`).
- [ ] Upgrade `GlobalExceptionHandler` from `ResponseEntity<String>` to a structured JSON `ErrorResponse` DTO (or `ProblemDetail`), and use `logger.warn` instead of `logger.error` for `400` client errors.
- [ ] Replace `spring.jpa.show-sql=true` with `logging.level.org.hibernate.SQL=DEBUG`, add SLF4J `Logger` (`info`/`debug`/`warn`) calls across all service implementations, MDC `requestId` correlation filter, and rolling file logging.

### 5. Security, Actuator & Testing
- [ ] Add `spring-boot-starter-security` + JWT validation filter so organizers can only manage their own venues/resources and only `ADMIN` can verify/suspend venues.
- [ ] Restrict Actuator endpoints (`management.endpoints.web.exposure.include`) before production.
- [ ] Write unit tests (JUnit 5 + Mockito), `@WebMvcTest` controller tests, and `@DataJpaTest` repository tests.

### 6. Frontend Integration & E2E Testing Reminder
- [ ] **Test Venue CRUDs in Host Profile (`HostProfile.jsx` → `Venues` tab):** Create, Edit, Pause/Activate, Delete, `amenities` persistence (`venue_amenities`), `VenueImage` placeholder upload + `Set as cover image` (`PATCH /venue-image/{imageId}/primary`), Mapbox pin picker (`latitude`/`longitude`), and immediate field validation error messages.
- [ ] **Test Venue Selection in Experience Creation (`CreateExperiencePage.jsx` → Step 2):** Verify saved venues load in Step 2, `+ Add Venue` quick modal saves and auto-selects a new venue, and `experienceApi.create` receives the real `organizerId` and `venueId`.

---

## Completed Tasks

- [x] Create base `venue-service` project (`pom.xml` with JPA, Web, MySQL, Lombok, Actuator, Eureka client, OpenFeign) and configure port `9003` in `application.properties`.
- [x] Fix `application.properties` logging package (`logging.level.com.springrest.venue=debug`).
- [x] Create core domain enums (`VenueType`, `VenueStatus`, `ResourceType`, `ResourceStatus`, `VerificationStatus`, `OrganizerStatus`).
- [x] Create entities (`Venue`, `VenueAmenity`, `VenueImage`, `VenueOperatingHours`, `VenueResource`), add `name = "venue_id"` in `@JoinColumn` and `@NoArgsConstructor` across all child entities, and rename `VenueImage.primary` to `isPrimary`.
- [x] Fix `Venue.organizerId` (`@Column(name = "organizer_id", nullable = false, updatable = false)`) and add `rejectedReason` on `Venue`.
- [x] Add `@EnableFeignClients` to `VenueApplication` and validate `organizerId` against `organizer-service` via `OrganizerOrganizerService` (handling `FeignException.NotFound`).
- [x] Complete `Venue` DTOs (`CreateVenueRequest`, `UpdateVenueRequest`, `ReviewVenueRequest`, `RequestChangeVenueStatus`, `VenueFullDetail`, `VenueResponse`, `OrganizerDto`), `VenueRepository`, `VenueService`, `VenueServiceImplementation`, and `VenueController`.
- [x] Create custom exceptions (`VenueNotFoundException`, `DuplicateVenueException`, `OrganizerNotFoundException`, `InvalidOrganizerStateException`) and `GlobalExceptionHandler`.
