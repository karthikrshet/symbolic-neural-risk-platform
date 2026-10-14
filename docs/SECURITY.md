# Security Policy & Cryptographic Architecture

## 1. Authentication & Password Security
- **Bcrypt Hashing**: User passwords are never stored in plaintext. Passwords are salted and hashed using `bcrypt` (12 rounds) adhering to industry best practices.
- **JWT Tokens**: Authenticated sessions issue signed JSON Web Tokens (HMAC-SHA256) with 24-hour expiration windows.
- **Header Injection**: Front-end requests transmit tokens via the standard `Authorization: Bearer <token>` header.

---

## 2. Authorization & Role-Based Access Control (RBAC)
The framework enforces role-based access control at the API level via FastAPI dependency injection:
- **`ADMIN`**: Full permissions to create/update rules, trigger live evaluations, inspect all user accounts, and review audit logs.
- **`ANALYST`**: Permissions to run comparative evaluations, review decision traces across all users, and test symbolic rules.
- **`USER`**: Restricted to creating personal risk assessments, calculating safe routes, viewing personal decision traces, and triggering emergency beacons.

---

## 3. SQL Injection & ORM Protection
- All relational database queries use **SQLAlchemy ORM** parameterized queries, preventing SQL injection vulnerabilities.
- User input is validated against strict Pydantic v2 schemas before reaching service or repository logic.

---

## 4. Cross-Origin Resource Sharing (CORS)
- CORS origins are explicitly restricted via environment configuration (`CORS_ORIGINS`).
- Wildcard `*` origins are avoided in production environments.

---

## 5. Audit Logging & Non-Repudiation
- Every major action (User registration, login, risk prediction execution, rule creation/modification, emergency beacon trigger) is automatically recorded in the immutable `audit_logs` table with timestamp, user ID, IP address, and payload parameters.

---

## 6. Secret Management
- Secrets are never hardcoded in version control.
- Configuration is loaded via `.env` files using `pydantic-settings`.
- `.env.example` is provided as a sanitized reference template.
