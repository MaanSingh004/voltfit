# VoltFit Workflow Documentation

## 1. Complete User Workflow

VoltFit is a fitness tracking website that helps users register, complete onboarding, log daily fitness data, review progress, and receive simple AI coach feedback. The application has a public landing page for guests and a protected dashboard for logged-in users.

Main workflow:

1. User visits the VoltFit landing page.
2. User registers or logs in.
3. New user completes onboarding.
4. User reaches the dashboard.
5. User logs meals, water, workouts, habits, and weight.
6. User reviews analytics.
7. User asks the AI coach for feedback.
8. User logs out when finished.

## 2. Route-by-Route Workflow

| Route | User type | Purpose |
| --- | --- | --- |
| `/` | Guest | Public VoltFit landing page |
| `/` | Logged-in user | Redirects to `/dashboard` |
| `/login` | Guest | User login form |
| `/register` | Guest | New account registration form |
| `/onboarding` | Logged-in new user | Collects profile, body metrics, activity level, and goal |
| `/dashboard` | Logged-in user | Main fitness command center |
| `/nutrition` | Logged-in user | Meal, macro, calorie, and water logging |
| `/workouts` | Logged-in user | Workout logging with custom sessions and templates |
| `/coach` | Logged-in user | AI coach chat |
| `/analytics` | Logged-in user | Progress charts and weekly summaries |

Protected routes check the active session before loading. If the user is not authenticated, the app redirects to `/login`.

## 3. Guest Workflow

The guest user starts at `/`.

Guest can:

- Read the VoltFit value proposition.
- Review sections for dashboard, workout logging, nutrition tracking, AI coach, and progress analytics.
- Click **Start Tracking** to go to `/register`.
- Click **Log In** to go to `/login`.

```mermaid
flowchart TD
  A[Guest visits /] --> B[VoltFit landing page]
  B --> C[Start Tracking CTA]
  B --> D[Log In CTA]
  C --> E[/register]
  D --> F[/login]
```

## 4. Registration Workflow

The registration page collects the user's name, email, and password.

Steps:

1. User opens `/register`.
2. User enters name, email, and password.
3. Client sends the form to the `register` server action.
4. Server validates the fields.
5. Server checks if the email already exists.
6. Password is hashed securely.
7. User account is created in PostgreSQL.
8. A session is created.
9. User is sent to the next correct page.

Validation:

| Field | Rule |
| --- | --- |
| Name | Required |
| Email | Valid email format |
| Password | Minimum 8 characters |

If the user has not completed onboarding, the app sends them to onboarding before the dashboard.

## 5. Login Workflow

Steps:

1. User opens `/login`.
2. User enters email and password.
3. Client sends the form to the `login` server action.
4. Server validates the email and password.
5. Server checks the stored password hash.
6. If login is correct, a session is created.
7. User is redirected based on their profile state.

Login outcomes:

| Condition | Result |
| --- | --- |
| Invalid credentials | Show friendly error |
| Valid account without onboarding | Redirect to `/onboarding` |
| Valid account with onboarding | Redirect to `/dashboard` |

## 6. Onboarding Workflow

Onboarding collects the minimum information needed to calculate starting fitness targets.

Step flow:

| Step | Inputs | Purpose |
| --- | --- | --- |
| 1 | Gender | Used for target calculation |
| 2 | Age, height, current weight | Builds body baseline |
| 3 | Activity level | Adjusts calorie target |
| 4 | Goal and optional target weight | Sets fitness direction |

Supported goals:

| Stored value | Display meaning |
| --- | --- |
| `lose_weight` | Lose Weight |
| `maintain` | Maintenance |
| `gain_weight` | Gain Muscle |

After onboarding:

1. Profile is saved in PostgreSQL.
2. Calorie, water, and sleep targets are calculated.
3. User onboarding status is marked complete.
4. User is redirected to `/dashboard`.

```mermaid
flowchart TD
  A[New logged-in user] --> B[/onboarding]
  B --> C[Profile baseline]
  C --> D[Body metrics]
  D --> E[Activity level]
  E --> F[Goal and target weight]
  F --> G[Server validation]
  G --> H[(PostgreSQL)]
  H --> I[/dashboard]
```

## 7. Dashboard Workflow

The dashboard is the main fitness view. It gives a compact summary of the user's current day.

Dashboard data:

| Area | Data source |
| --- | --- |
| Calories | Today's meal logs |
| Macros | Today's protein, carbs, and fat |
| Water | Today's water entries |
| Habits | Today's habit checklist |
| Workouts | Today's workout logs |
| Latest weight | Most recent weight check-in |
| Goal | User profile |

Workflow:

1. User opens `/dashboard`.
2. Server checks session.
3. Server fetches today's meals, workouts, habits, and latest weight.
4. Dashboard shows progress against targets.
5. User can move to logging pages from navigation.

If no data is logged yet, the dashboard shows clear empty states instead of fake progress.

## 8. Nutrition Logging Workflow

Nutrition logging supports manual meals and saved quick presets.

Manual meal workflow:

1. User opens `/nutrition`.
2. User selects a date.
3. User enters meal type, meal name, calories, protein, carbs, and fat.
4. Client sends the form to `addMeal`.
5. Server validates the input.
6. Meal is saved in PostgreSQL.
7. Nutrition and dashboard pages are refreshed.

Preset workflow:

1. User chooses a saved meal or common preset.
2. Preset fields are filled quickly.
3. User confirms the entry.
4. Meal is saved through the same nutrition action.

Recent logs are shown so the user can scan what they already ate.

## 9. Water and Habit Workflow

### Water

Water tracking is handled through the existing dashboard action flow and is recorded in PostgreSQL as hydration data.

Workflow:

1. User adds a water amount.
2. App validates the water amount.
3. Water is saved in PostgreSQL.
4. Dashboard and nutrition totals update.

Water validation:

| Field | Rule |
| --- | --- |
| Amount | 1 to 5000 ml |
| Calories and macros | Must be zero |

### Habits

Habit workflow:

1. User opens dashboard for a date.
2. App fetches daily habits.
3. If no habits exist, default habits are created.
4. User checks or unchecks habits.
5. Each change updates PostgreSQL for that user only.

Default habits:

| Habit |
| --- |
| Drink 2L Water |
| Complete a Workout |
| Log All Meals |
| Get 8h Sleep |
| Limit Processed Sugar |

## 10. Workout Logging Workflow

Workout logging supports templates and custom workout entries.

Template workflow:

1. User opens `/workouts`.
2. User chooses a template such as Push, Pull, Legs, Full Body, or Cardio.
3. Template fills the workout type and suggested details.
4. User adjusts duration, intensity, notes, and date if needed.
5. Workout is saved through `addWorkout`.

Custom workout workflow:

1. User enters workout type.
2. User enters duration and intensity.
3. User optionally adds notes.
4. Server estimates calories burned.
5. Workout is saved in PostgreSQL.

Workout validation:

| Field | Rule |
| --- | --- |
| Type | Required, max 80 characters |
| Duration | 1 to 1440 minutes |
| Intensity | Low, medium, or high |
| Notes | Optional, max 500 characters |
| Date | `YYYY-MM-DD` |

## 11. Weight Check-In Workflow

Weight check-ins allow users to track progress over time instead of relying only on the starting profile weight.

Workflow:

1. User enters current weight.
2. User selects a date.
3. Server validates weight and date.
4. Weight is saved in `weight_logs`.
5. If the same date already has a check-in, the value is updated.
6. User profile weight is updated to the latest value.
7. Dashboard, analytics, and coach context refresh.

Weight validation:

| Field | Rule |
| --- | --- |
| Weight | 30 to 300 kg |
| Date | `YYYY-MM-DD` |

## 12. AI Coach Workflow

The AI Coach gives plain-text fitness guidance based on the user's real logs.

Workflow:

1. User opens `/coach`.
2. App loads chat history from PostgreSQL.
3. If no history exists, a welcome coach message is created.
4. User sends a message.
5. Server validates message length and content.
6. User message is stored.
7. Server gathers coach context from recent user data.
8. Coach response is generated as plain text.
9. Coach response is stored and shown in the UI.

Coach context:

| Context | Source |
| --- | --- |
| Goal | `profiles` |
| Latest weight | `weight_logs` |
| Meals | `meals` |
| Workouts | `workouts` |
| Water | `water_logs` and hydration entries |
| Habits | `habits` |

The coach does not show raw markdown formatting to users.

## 13. Analytics Workflow

Analytics shows progress from real user logs.

Workflow:

1. User opens `/analytics`.
2. Server checks the session.
3. Server fetches the last 7 days of meals, workouts, habits, and weight logs.
4. UI calculates progress summaries and charts.
5. Empty states are shown when the user has not logged enough data.

Analytics sections:

| Section | Data shown |
| --- | --- |
| Calories | Daily calorie totals |
| Workouts | Training count and calories burned |
| Weight trend | Check-in movement over time |
| Water | Hydration totals |
| Consistency | Habit completion |

## 14. Logout Workflow

Steps:

1. User chooses logout from the account/sidebar area.
2. Client calls `logout`.
3. Server deletes the active session from PostgreSQL.
4. Server clears the session cookie.
5. User is redirected to `/login`.

## 15. Full System Data Flow

```mermaid
flowchart LR
  A[User Interface] --> B[Next.js Page or Client Component]
  B --> C[Server Action]
  C --> D[Input Validation]
  D --> E[Session Check]
  E --> F[(PostgreSQL Database)]
  F --> G[Action Response]
  G --> H[Page Revalidation]
  H --> I[Updated VoltFit UI]
```

Example meal logging flow:

```mermaid
sequenceDiagram
  participant User
  participant UI as Nutrition UI
  participant Action as addMeal Server Action
  participant DB as PostgreSQL

  User->>UI: Enters meal details
  UI->>Action: Sends form data
  Action->>Action: Validates fields
  Action->>Action: Confirms session user
  Action->>DB: Inserts meal for user_id
  DB-->>Action: Save confirmed
  Action-->>UI: Returns success
  UI->>UI: Refreshes nutrition totals
```

Example protected route flow:

```mermaid
flowchart TD
  A[User opens protected route] --> B{Valid session?}
  B -- No --> C[Redirect to /login]
  B -- Yes --> D{Onboarding completed?}
  D -- No --> E[Redirect to /onboarding]
  D -- Yes --> F[Load requested page]
```

## 16. Validation and Error Workflow

Validation happens before data is written to PostgreSQL.

Error workflow:

1. User submits a form.
2. Server action cleans and validates the input.
3. If input is invalid, the action returns a friendly error.
4. UI shows the error in the form.
5. User fixes the input and submits again.

Example errors:

| Area | Example error |
| --- | --- |
| Auth | Invalid email or password |
| Onboarding | Please enter a valid weight |
| Nutrition | Calories must be between 0 and 10000 |
| Workout | Workout duration must be between 1 and 1440 minutes |
| Weight | Weight must be between 30 and 300 kg |
| Chat | Message is too long |

## 17. Admin and Developer Workflow

VoltFit does not include a separate admin panel. Developer workflow focuses on setup, testing, and deployment readiness.

Developer workflow:

1. Install project dependencies.
2. Configure production environment.
3. Verify PostgreSQL database access.
4. Run lint checks.
5. Run production build.
6. Start the production server.
7. Test the full user flow before deployment.

Recommended checks:

| Check | Purpose |
| --- | --- |
| Lint | Finds code style and quality problems |
| Build | Confirms production compilation |
| Register and login | Confirms authentication |
| Onboarding | Confirms profile creation |
| Dashboard logs | Confirms user tracking data |
| Analytics | Confirms real progress summaries |
| Logout and login again | Confirms session behavior |

## 18. Final Demo Workflow

Use this workflow for a project presentation:

1. Open `/` and introduce VoltFit as a dark, premium fitness tracker.
2. Click **Start Tracking**.
3. Register a new user.
4. Complete onboarding with body metrics, activity level, and goal.
5. Show the dashboard and explain calories, macros, water, habits, workouts, and weight.
6. Add a meal preset, then add a manual meal.
7. Add a water entry.
8. Add a workout from a template.
9. Add a custom workout.
10. Toggle daily habits.
11. Add a weight check-in.
12. Open the AI Coach and ask for today's progress feedback.
13. Open analytics and show real user progress charts.
14. Log out.
15. Log in again to confirm the saved account and data.

## 19. Completed System Summary

VoltFit is presented as a complete deploy-ready fitness tracking project with:

- Public landing page
- Registration and login
- Secure sessions
- Onboarding and profile setup
- Fitness dashboard
- Nutrition and water tracking
- Workout logging
- Habit tracking
- Weight history
- AI coach
- Analytics
- PostgreSQL database
- Validation and user-safe error handling
