# SwiftTrack AI

SwiftTrack AI is a Spring Boot courier booking and shipment visibility app. It uses server-rendered Thymeleaf pages, Spring Security sessions, Spring Data JPA, and MySQL. Shipment locations are published by administrators from six route checkpoints; this application does not provide GPS tracking.

## Roles and workflows

- **Admin:** `/admin/login` and `/admin`. Search shipments by tracking ID, sender/receiver name, or phone. Update status, a route-verified location checkpoint, estimated delivery date/time window, delay reason, and remarks. Each saved change is recorded in tracking history and notifies the sender and registered receiver.
- **Sender:** `/sender/login` and `/register`. A sender can book and view only their own shipments.
- **Receiver:** `/receiver/login` and `/receiver/register`. A receiver sees shipments whose receiver email matches the email on their account. Use the same email when booking and registering. Email matching is used for this demo; mailbox ownership is not verified.
- **Delivery agent:** Existing assigned-route view at `/agent` is retained as read-only. Only admins can publish shipment status, location, and estimate changes.

Sender and receiver dashboards poll for shipment changes every 5 seconds and notifications every 15 seconds. The public tracking page refreshes saved events every 5 seconds. Route checkpoints are generated from the origin/destination city fields using OpenRouteService and cached on the parcel; only city names (not street addresses) are sent to the provider. Tracking history contains only persisted events; no simulated location changes are generated.

## Technology

Java 17, Spring Boot 3.3, Spring MVC, Spring Security, Bean Validation, Spring Data JPA/Hibernate, MySQL 8, Thymeleaf, and vanilla JavaScript/CSS.

The existing `users`, `parcels`, `tracking_history`, and `notifications` tables are extended in place. Hibernate uses `spring.jpa.hibernate.ddl-auto=update`; new receiver, delivery-window, update, and six route-checkpoint fields are additive. Existing `CUSTOMER` accounts remain valid sender accounts, and existing shipment rows are preserved. Back up important data before upgrading the database.

On MySQL startup, legacy enum columns for account roles, parcel types/status, and tracking status are migrated to `VARCHAR(64)` while preserving their existing values. This allows newer role/status values to be saved without requiring manual schema edits.

## Local setup

1. Start MySQL 8. The default JDBC URL creates the `swifttrack` database if needed and enables public-key retrieval for MySQL 8 caching SHA-2 authentication.
2. Set database credentials in PowerShell if they differ from the defaults:

   ```powershell
   $env:DB_USER = "root"
   $env:DB_PASSWORD = "your-local-password"
   ```

   Run these commands and `mvn spring-boot:run` in the same PowerShell window. Environment variables do not carry over to a new terminal. Keep `DB_URL` pointing to the same `swifttrack` database where the accounts were registered.

3. Configure an admin account for a new database. The application does not contain a default admin password:

   ```powershell
   $env:SWIFTTRACK_ADMIN_EMAIL = "admin@example.com"
   $env:SWIFTTRACK_ADMIN_PASSWORD = "choose-a-strong-local-password"
   ```

   Set both values before the first run. The password is BCrypt-hashed before storage. Existing admin accounts are not reset by this bootstrap setting.

4. Configure an OpenRouteService API key to enable Indian route checkpoint generation and admin location selection:

   ```powershell
   $env:OPENROUTESERVICE_API_KEY = "your-openrouteservice-api-key"
   ```

   Keep the key in the environment; do not commit it. The app can start without this setting, but route checkpoints cannot be generated or selected until it is configured.

5. From the project root, run:

   ```powershell
   mvn spring-boot:run
   ```

6. Open `http://localhost:8081`. SwiftTrack uses port 8081 because Oracle Database XE may occupy port 8080 on this machine.

The app no longer inserts sample users or parcels into a new database. Set admin bootstrap credentials in the same PowerShell session used to launch the app. Database connection values remain environment-based; do not commit real credentials.

Password recovery uses a one-time email link that expires after 30 minutes. To enable it, set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, and `MAIL_FROM` in the same environment used to launch the app. Set `MAIL_SMTP_AUTH=true` if the mail server requires authentication, and set `APP_PUBLIC_BASE_URL` to the URL users open in their browser. The app starts without mail settings, but password-reset requests will report that email delivery is unavailable until an SMTP server is configured.

## REST endpoints

Authentication uses Spring Security’s session-based form login at `POST /login`. For API clients, `GET /api/auth/csrf` provides the CSRF token/header required for state-changing requests; `GET /api/auth/me` returns the current account. Sender and receiver registration endpoints are `POST /api/auth/sender/register` and `POST /api/auth/receiver/register`.

- `POST /api/shipments` — create a sender-owned booking
- `GET /api/shipments` and `GET /api/shipments/{id}` — list/view only shipments available to the authenticated role
- `GET /api/shipments/{id}/events` — authorized shipment history
- `GET /api/public/shipments/{trackingNumber}` and `/events` — public tracking by tracking number
- `GET /api/admin/shipments/{id}/checkpoints` — admin-only, route-verified location choices
- `PUT /api/admin/shipments/{id}` — admin-only status/location/schedule update
- `GET /api/notifications` and `/unread-count`; `POST /api/notifications/{id}/read`

The admin and booking pages use the same services as these APIs. Booking values are validated server-side; the server assigns the sender, tracking number, price, booking status, and initial estimate.

## Verification

Run tests with:

```powershell
mvn test
```

Focused tests cover booking-page rendering, receiver account linking by email, sender shipment isolation, estimated delivery values, admin update history, and notifications.

## Delivery estimates and tracking

The booking service calculates a delivery date from the selected service and creates a default estimated time window. Admins can update the date and time window. These values are estimates, not guarantees. OpenRouteService creates six ordered Indian road-route checkpoints from the shipment's city fields; the admin API rejects locations outside those saved checkpoints. Sender, receiver, and public tracking views distinguish completed, current, and upcoming stops. A tracking history record is retained for each location/status/schedule update. Updates are manual and database-backed; no GPS tracking is claimed.
