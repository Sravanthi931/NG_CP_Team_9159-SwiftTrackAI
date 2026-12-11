# SwiftTrack AI — Panel Presentation Guide

Use this as a speaking guide, not as a script to read word for word. The project is a role-based courier booking and shipment-visibility web application.

## 1. Opening pitch (about 1 minute)

> Good morning. My project is SwiftTrack AI, a web application for courier booking and shipment visibility. It connects senders, receivers, and administrators in one workflow. A sender creates a booking and receives a tracking number. A receiver can view shipments addressed to the email on their account. An administrator publishes the shipment's status, current location, and delivery estimate. These updates are saved to the database, added to tracking history, and made visible to the sender and receiver. The application also provides a public tracking page and a multilingual, record-based support chatbot.
>
> I built it with Java 17 and Spring Boot, using Spring MVC, Spring Security, Thymeleaf, Spring Data JPA, and MySQL. The interface uses HTML, CSS, and vanilla JavaScript.

## 2. Problem and goal

Courier customers need a simple way to book a parcel and check its progress. The project gives each participant an appropriate view:

- **Sender:** creates and follows their own bookings.
- **Receiver:** follows parcels addressed to their registered email.
- **Administrator:** manages shipment status, manually entered location, delivery schedule, delay information, and remarks.
- **Public visitor:** checks a shipment using its tracking number.

The goal is shared, database-backed visibility—not GPS surveillance or automatic carrier scanning.

## 3. Technology stack

| Area | Technology | How it is used |
|---|---|---|
| Language/runtime | Java 17 | Application and business logic |
| Application framework | Spring Boot 3.3.5 | Application configuration and executable service |
| Web | Spring MVC / Spring Web | Server-rendered pages and REST endpoints |
| Templates/UI | Thymeleaf, HTML, CSS | Role-specific pages and forms |
| Browser behavior | Vanilla JavaScript | Live refresh, route display, form behavior, and chatbot UI |
| Authentication | Spring Security | Session login, role-based access, and CSRF protection |
| Validation | Jakarta Bean Validation | Validates booking and update inputs |
| Persistence | Spring Data JPA / Hibernate | Maps Java entities to database tables |
| Main database | MySQL | Stores users, parcels, history, and notifications |
| Test database | H2 | Used by automated tests |
| Build | Maven | Dependency management, tests, and executable JAR |
| Optional integrations | OpenRouteService, SMTP | Route checkpoints and password-reset email when configured |

There is no separate JavaScript framework. The chatbot is intent-based and responds from the signed-in user's SwiftTrack data; it is not a generative AI model.

## 4. How the application works

### Booking

1. A sender signs in and submits sender, receiver, route, parcel, delivery-speed, and payment details.
2. The server validates the data and confirms that the user is allowed to book.
3. The service assigns the sender account, generates a unique tracking number, normalizes the receiver email, and sets the initial status and location.
4. It calculates an estimated delivery date, time window, and price, then saves the parcel.
5. It records the initial booking event and creates notifications for linked participants.

The current estimate uses a simple project pricing rule: a base amount plus a weight component, adjusted by the selected delivery speed. It is an estimate, not a delivery guarantee.

### Receiver access

Receiver accounts see shipments whose receiver email matches the email on the account. A receiver should register with the same email the sender entered when booking. The application links an already-registered receiver during booking and can associate matching existing shipments when a receiver registers.

### Administrator update

An administrator can search for a shipment and publish a status, a manually entered current location, an optional estimated date/time window, a delay reason when delayed, and remarks. The location is not restricted to route-provider checkpoints.

When an update changes the shipment, the application saves the parcel changes, creates a tracking-history event, and notifies the linked sender and receiver. Sender and receiver dashboards refresh shipment data periodically; notifications refresh on a separate interval.

### Tracking and route display

The public tracking page shows the current saved status, location, estimate, and persisted event history. Route checkpoints can be generated from origin and destination city fields using OpenRouteService when configured. These checkpoints are for route visualization; they do not represent the parcel's live physical position. Location/status updates are manual.

### Support chatbot

The chatbot supports English, Telugu, and Hindi text responses. It detects common shipment intents such as status, location, estimate, history, notifications, and booking help, then uses authenticated application data where needed. Browser speech-recognition and speech-synthesis features are optional and depend on browser/device support.

## 5. Main architecture

```text
Browser (Thymeleaf pages + JavaScript)
                 |
                 v
       Spring MVC controllers
       /                  \
      v                    v
Web pages             REST API
       \                  /
        v                v
          SwiftTrackService
                 |
                 v
        Spring Data JPA
                 |
                 v
               MySQL
```

- **Controllers** handle web form submissions and API requests.
- **Services** enforce business rules and coordinate updates.
- **Repositories** read and write database records.
- **Entities** represent users, parcels, tracking events, and notifications.
- **DTOs** define validated request/response shapes for the API.

## 6. Main data records

- **User:** identity, email, password hash, and role.
- **Parcel:** sender/receiver details, tracking number, status, location, estimate, and delivery information.
- **TrackingHistory:** each saved shipment event, including status, location, description, timestamp, and updating admin when applicable.
- **Notification:** update message, recipient, read state, and creation time.

The core tables are `users`, `parcels`, `tracking_history`, and `notifications`. The application uses JPA relationships to associate a parcel with its sender and, where linked, its receiver.

## 7. Security and validation

- Spring Security protects pages and API routes according to the user's role.
- Passwords are stored using BCrypt hashing, not as plain text.
- State-changing browser requests use CSRF protection.
- Booking and admin update inputs are validated on the server; browser validation is not the only check.
- Shipment APIs return records according to the signed-in user's role and shipment association.
- Password reset uses a random, one-time token; only its hash is stored, and the token expires after 30 minutes.
- Admin credentials for a new database are supplied through environment variables; there is no hard-coded default admin password.

## 8. Useful API examples

- `POST /api/shipments` — create a sender-owned booking.
- `GET /api/shipments` — list shipments available to the signed-in user.
- `GET /api/shipments/{id}/events` — retrieve authorized shipment history.
- `GET /api/public/shipments/{trackingNumber}` — retrieve public tracking details.
- `GET /api/public/shipments/{trackingNumber}/events` — retrieve public tracking history.
- `PUT /api/admin/shipments/{id}` — publish an admin update.
- `GET /api/notifications` — retrieve the signed-in user's notifications.

The HTML booking and admin pages use the same service/business logic as the API.

## 9. Suggested live demo (about 4–6 minutes)

1. **Start on the home page.** Briefly explain the sender, receiver, and admin roles.
2. **Book one shipment as a sender.** Use a receiver email that you can sign in with. Point out the generated tracking number and the initial booking status.
3. **Show the sender dashboard.** Point out the shipment card, estimate, and tracking-history link.
4. **Show the receiver dashboard.** Sign in with the same receiver email and show the addressed shipment.
5. **Update the shipment as an admin.** Change the status and manually enter a location; publish the update.
6. **Return to sender and receiver views.** Show the updated status/location and notification. Updates refresh automatically; allow a few seconds if needed.
7. **Open tracking history.** Show that the event is saved rather than simulated.
8. **Optional: show the chatbot.** Ask for the shipment's status or location and explain that the response is based on the account's records.

**Demo preparation:** Start the database and application first. Have sender, receiver, and admin accounts ready. Confirm the receiver account uses the exact email entered for the shipment. Use one fresh test booking and avoid submitting the form more than once.

## 10. Likely panel questions

**Q: Does the application track parcels using GPS?**  
A: No. Locations and statuses are published manually by an administrator. The route visualization is separate from live GPS tracking.

**Q: What does “AI” mean in the project?**  
A: The support chatbot uses intent detection and multilingual response templates grounded in the signed-in user's shipment data. It does not use a trained generative model.

**Q: How does the receiver find their shipment?**  
A: The receiver account email is matched against the receiver email supplied at booking. The sender and receiver should use the same address.

**Q: How do you know an update was actually recorded?**  
A: The parcel is persisted, a tracking-history event is inserted, and participant notifications are created. The tracking page reads saved history from the database.

**Q: Why use Spring Boot and JPA?**  
A: Spring Boot provides an integrated web, security, validation, and persistence stack. JPA/Hibernate maps the application entities to relational records, while repositories keep routine data access consistent.

**Q: How do you prevent unauthorized shipment access?**  
A: Spring Security protects routes by role, and service-level ownership checks restrict shipment and event access to the sender, receiver, or assigned role as appropriate.

**Q: What are the current limitations?**  
A: Location updates are manual; OpenRouteService is optional and used for route checkpoints rather than live tracking. Receiver matching relies on email and does not verify mailbox ownership. Email password recovery requires SMTP configuration.

**Q: What would you improve next?**  
A: Add verified receiver email, audit/export tools, stronger operational monitoring, optional carrier/GPS integrations, and broader end-to-end testing.

## 11. Testing and run commands

The project has automated tests for security configuration, booking and registration flows, dashboards, tracking, password reset, route-client behavior, and shipment services. The latest full Maven package run completed with **25 tests passing**.

```powershell
mvn test
mvn spring-boot:run
```

The application runs locally at `http://localhost:8080` by default. MySQL credentials, admin bootstrap credentials, OpenRouteService credentials, and mail settings are provided through environment variables; do not put real secrets in source code or presentation slides.

## 12. Closing summary

> SwiftTrack AI brings courier booking, role-based shipment visibility, manual operations updates, saved tracking history, and notifications into one application. Its main strength is that sender, receiver, and admin actions share the same validated backend and persisted shipment record, so updates remain consistent across the workflow.
