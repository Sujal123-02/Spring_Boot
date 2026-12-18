# Identity Service — Future Work Tracker

> **Workflow:** Pending tasks live under **Pending Tasks**. As each task is completed, check it off (`[x]`) and move it down to **Completed Tasks** at the bottom of this file.

---

## Pending Tasks

### 1. Security & Authentication (Spring Security + JWT)
- [ ] Add `spring-boot-starter-security` to `pom.xml` and configure a `SecurityFilterChain` (stateless session policy, permit auth endpoints, protect user endpoints).
- [ ] Implement JWT authentication: token generation, signature verification, expiration handling, claims extraction (`userId`, `role`), and a `OncePerRequestFilter` to populate `SecurityContextHolder`.
- [ ] Add authentication endpoints (`/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/refresh`, `/api/v1/auth/change-password`, and OTP verification if matching frontend `AuthPage`).
- [ ] Enforce role-based and ownership authorization (`@PreAuthorize` / route rules for `USER`, `ORGANIZER`, `ADMIN` so users can only read/update their own profile unless `ADMIN`).
- [ ] Externalize JWT secret, token TTL, and MySQL credentials in `application.properties` using environment variables.

### 2. Controller & API Improvements
- [ ] Wrap all `UserController` responses in `ResponseEntity<...>` with proper HTTP status codes (`201 Created` + `Location` header on `POST`, `204 No Content` on `DELETE`, `200 OK` on `GET`/`PUT`).
- [ ] Update base route to RESTful plural + versioned path (`/api/v1/users` instead of `/user`).
- [ ] Add `spring-boot-starter-validation` to `pom.xml`, add Bean Validation annotations (`@NotBlank`, `@Email`, `@Size`, `@Pattern`) on `CreateUserRequest` / `UpdateUserRequest`, and add `@Valid` on controller `@RequestBody` parameters.
- [ ] Add pagination (`Pageable` / `Page<UserResponse>`) to `GET` all users instead of returning an unbounded `List<UserResponse>`.
- [ ] Add endpoints for lookup by email/mobile, account status updates (`PATCH /api/v1/users/{userId}/status`), and role updates (`PATCH /api/v1/users/{userId}/role`).

### 3. DAO & Service Layer Refinements
- [ ] Change `UserDao.findUserByMobileNumber` to return `Optional<User>` and add `Optional<User> findByEmail(String email)`.
- [ ] Remove redundant `boolean existsById(UUID userId)` declaration from `UserDao` (already inherited from `JpaRepository`) and clean up unused imports (`User` in `UserController` & `UserService`, `UUID` in `UpdateUserRequest`).
- [ ] Switch `@Transactional` in `UserServiceImplementation` from `jakarta.transaction.Transactional` to `org.springframework.transaction.annotation.Transactional`, and mark read methods with `@Transactional(readOnly = true)`.
- [ ] Handle re-registration with an existing email/mobile after soft-delete (`DEACTIVATED` status), which currently throws `409 Conflict` at both `UserDao` and MySQL `UNIQUE` constraint levels (decide between anonymizing/scrubbing PII on `deleteById`, reactivating after OTP/email verification, or MySQL nullable/generated active columns—while keeping `409` for `BLOCKED`/`SUSPENDED` users).
- [ ] Extract entity-to-DTO mapping into a dedicated mapper class (or MapStruct) instead of `UserToUserResponse` inside `UserServiceImplementation`.

### 4. Global Exception Handling & Logging
- [ ] Fix `application.properties` logging config:
  - Change `logging.level.com.springrest.chocolate=debug` to `logging.level.com.springrest.identity=debug`.
  - Append `- %msg%n` to `logging.pattern.console` (currently missing message text and newline).
  - Replace `spring.jpa.show-sql=true` with `logging.level.org.hibernate.SQL=DEBUG` so SQL logs go through SLF4J/Logback.
- [ ] Upgrade `GlobalExceptionHandler` from `ResponseEntity<String>` to a structured JSON `ErrorResponse` DTO (or Spring `ProblemDetail`) containing `timestamp`, `status`, `error`, `message`, `path`, and `fieldErrors`.
- [ ] Add `@ExceptionHandler` methods for `MethodArgumentNotValidException` (400 field errors) and `DataIntegrityViolationException` (409 fallback for unique constraint race conditions), and pass the exception object to `logger.error("...", ex)` in the 500 handler so stack traces are logged.
- [ ] Add actual `logger.info` / `logger.debug` / `logger.warn` calls in `UserServiceImplementation` (currently `logger` is declared but unused) without logging passwords or sensitive PII.
- [ ] Add a `OncePerRequestFilter` for MDC `requestId` correlation IDs and request/response duration logging, plus rolling file logging (`logback-spring.xml` or `logging.file.name`).

### 5. Entity & Testing
- [ ] Add `@Version` to `User` entity for optimistic locking and rename constraint `uk_user_mobileNumber` to `uk_users_mobile_number` for consistency.
- [ ] Add unit tests for `UserServiceImplementation` (JUnit 5 + Mockito).
- [ ] Add `@WebMvcTest` tests for `UserController` + `GlobalExceptionHandler` and `@DataJpaTest` tests for `UserDao`.

---

## Completed Tasks

<!-- Move completed items here with [x] as you finish them -->
