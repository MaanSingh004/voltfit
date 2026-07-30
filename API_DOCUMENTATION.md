# VoltFit API Documentation

## 1. Project API Overview

VoltFit is a full-stack fitness tracking web application built with Next.js. The backend uses **Next.js Server Actions** instead of separate REST API routes. Forms and interactive client components call server actions directly, and the actions validate input, check the logged-in user session, read or write data, and revalidate the correct pages.

The completed project uses a **PostgreSQL database** for authentication, profiles, meals, workouts, habits, weight check-ins, coach messages, and analytics data.

## 2. Backend Approach

| Area | Implementation |
| --- | --- |
| Backend pattern | Next.js Server Actions |
| Authentication | Custom email and password authentication |
| Session storage | Server-side sessions stored in PostgreSQL |
| Session cookie | `session_id`, HTTP-only, same-site, secure in production |
| Database | PostgreSQL |
| Validation | Central validation helpers in `lib/validation.js` |
| UI updates | `revalidatePath()` after data changes |

Server actions usually return one of these response styles:

```js
{ success: true }
```

```js
{ error: "User-friendly error message" }
```

Data-fetching actions return arrays, objects, or `null` depending on the data requested.

## 3. PostgreSQL Tables

| Table | Purpose |
| --- | --- |
| `users` | Stores account details, password hash, onboarding status, and daily targets |
| `sessions` | Stores active login sessions |
| `profiles` | Stores user body metrics, activity level, and selected fitness goal |
| `meals` | Stores meal, macro, calorie, and water log entries |
| `workouts` | Stores workout logs and estimated calories burned |
| `habits` | Stores daily habit checklist items |
| `chat_messages` | Stores user and AI coach messages |
| `weight_logs` | Stores weight check-ins over time |

All personal tracking tables are connected to the authenticated user through `user_id`.

## 4. Authentication Actions

### `register(formData)`

Creates a new user account and starts a session.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | string | Yes | Must not be empty, max 80 characters |
| `email` | string | Yes | Must be a valid email, max 254 characters |
| `password` | string | Yes | Minimum 8 characters, max 200 characters |

Authentication requirement: guest user.

PostgreSQL tables used: `users`, `sessions`.

Example request:

```js
{
  name: "Alex Carter",
  email: "alex@example.com",
  password: "strongpassword123"
}
```

Example response:

```js
{ success: true }
```

Possible errors:

```js
{ error: "Please enter your name." }
{ error: "Please enter a valid email address." }
{ error: "Password must be at least 8 characters." }
{ error: "An account with this email already exists." }
```

### `login(formData)`

Authenticates an existing user and creates a new session.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `email` | string | Yes | Must be a valid email |
| `password` | string | Yes | Must not be empty |

Authentication requirement: guest user.

PostgreSQL tables used: `users`, `sessions`.

Example response:

```js
{ success: true }
```

Possible errors:

```js
{ error: "Invalid email or password." }
```

Security behavior:

- New passwords are verified with Node.js `crypto.scrypt`.
- Older SHA-256 password hashes are still accepted.
- After a successful legacy login, the stored password hash is upgraded to the newer `scrypt` format.

### `logout()`

Deletes the active session and clears the session cookie.

Authentication requirement: logged-in user.

PostgreSQL tables used: `sessions`.

Example response:

```js
{ success: true }
```

### `getSessionUser()`

Reads the current session cookie and returns the logged-in user with profile details.

Authentication requirement: active session.

PostgreSQL tables used: `sessions`, `users`, `profiles`.

Example response:

```js
{
  id: "user-id",
  name: "Alex Carter",
  email: "alex@example.com",
  onboarding_completed: 1,
  calorie_target: 2400,
  water_target: 2500,
  sleep_target: 8,
  weight_target: 75,
  goal: "gain_weight",
  weight: 72.5
}
```

If no valid session exists, the action returns:

```js
null
```

## 5. Onboarding and Profile Action

### `completeOnboarding(formData)`

Stores the user's starting fitness profile, selected goal, and calculated daily targets.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `gender` | string | Yes | `male` or `female` |
| `age` | number | Yes | 13 to 100 |
| `height` | number | Yes | 100 to 250 cm |
| `weight` | number | Yes | 30 to 300 kg |
| `activity_level` | string | Yes | `sedentary`, `light`, `moderate`, or `active` |
| `goal` | string | Yes | `lose_weight`, `maintain`, or `gain_weight` |
| `weight_target` | number | No | 30 to 300 kg |

Authentication requirement: logged-in user.

PostgreSQL tables used: `profiles`, `users`.

Example response:

```js
{ success: true }
```

The action calculates calorie, water, and sleep targets, saves the profile, and marks onboarding as completed.

## 6. Meal and Nutrition Actions

### `addMeal(formData)`

Adds a food log entry.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `type` | string | Yes | `breakfast`, `lunch`, `dinner`, or `snack` |
| `name` | string | Yes | Max 120 characters |
| `calories` | number | Yes | 0 to 10000 |
| `protein` | number | Yes | 0 to 1000 g |
| `carbs` | number | Yes | 0 to 1500 g |
| `fat` | number | Yes | 0 to 1000 g |
| `date` | string | Yes | `YYYY-MM-DD` |

Authentication requirement: logged-in user.

PostgreSQL tables used: `meals`.

Example request:

```js
{
  type: "lunch",
  name: "Chicken Rice Bowl",
  calories: 620,
  protein: 42,
  carbs: 68,
  fat: 18,
  date: "2026-07-29"
}
```

Example response:

```js
{ success: true }
```

### `getMeals(date)`

Returns all meal entries for the authenticated user on a selected date.

Authentication requirement: logged-in user.

PostgreSQL tables used: `meals`.

Example response:

```js
[
  {
    id: "12",
    user_id: "user-id",
    type: "lunch",
    name: "Chicken Rice Bowl",
    calories: 620,
    protein: 42,
    carbs: 68,
    fat: 18,
    date: "2026-07-29"
  }
]
```

### `deleteMeal(id)`

Deletes a meal entry only if it belongs to the authenticated user.

Authentication requirement: logged-in user.

PostgreSQL tables used: `meals`.

Example response:

```js
{ success: true }
```

## 7. Water Tracking

Water is logged from the existing dashboard flow as a zero-calorie hydration entry and is also recorded in the dedicated `water_logs` PostgreSQL table.

### `addMeal(formData)` for water

| Field | Example |
| --- | --- |
| `type` | `snack` |
| `name` | `Water: 250ml` |
| `calories` | `0` |
| `protein` | `0` |
| `carbs` | `0` |
| `fat` | `0` |
| `date` | `2026-07-29` |

Rules:

- Water amount must be 1 to 5000 ml.
- Water entries must have zero calories and zero macros.

Authentication requirement: logged-in user.

PostgreSQL tables used: `meals`, `water_logs`.

## 8. Workout Actions

### `addWorkout(formData)`

Adds a workout log and estimates calories burned.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `type` | string | Yes | Max 80 characters |
| `duration_mins` | number | Yes | 1 to 1440 |
| `intensity` | string | Yes | `low`, `medium`, or `high` |
| `notes` | string | No | Max 500 characters |
| `date` | string | Yes | `YYYY-MM-DD` |

Authentication requirement: logged-in user.

PostgreSQL tables used: `workouts`.

Example request:

```js
{
  type: "Push Day",
  duration_mins: 55,
  intensity: "high",
  notes: "Bench press, shoulder press, triceps",
  date: "2026-07-29"
}
```

Example response:

```js
{ success: true }
```

### `getWorkouts(date)`

Returns workout logs for the authenticated user on a selected date.

Authentication requirement: logged-in user.

PostgreSQL tables used: `workouts`.

### `deleteWorkout(id)`

Deletes a workout only when the workout belongs to the authenticated user.

Authentication requirement: logged-in user.

PostgreSQL tables used: `workouts`.

## 9. Habit Tracking Actions

### `getHabits(date)`

Returns daily habits for the authenticated user. If no habits exist for the selected date, the app creates a default checklist.

Default habits:

| Habit |
| --- |
| Drink 2L Water |
| Complete a Workout |
| Log All Meals |
| Get 8h Sleep |
| Limit Processed Sugar |

Authentication requirement: logged-in user.

PostgreSQL tables used: `habits`.

### `toggleHabit(id, isCompleted)`

Updates the completion state of a habit.

| Field | Type | Required |
| --- | --- | --- |
| `id` | string/number | Yes |
| `isCompleted` | boolean | Yes |

Authentication requirement: logged-in user.

PostgreSQL tables used: `habits`.

### `addHabit(formData)`

Adds a custom habit.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | string | Yes | Max 80 characters |
| `date` | string | Yes | `YYYY-MM-DD` |

Authentication requirement: logged-in user.

PostgreSQL tables used: `habits`.

### `deleteHabit(id)`

Deletes a habit only when it belongs to the authenticated user.

Authentication requirement: logged-in user.

PostgreSQL tables used: `habits`.

## 10. Weight Check-In Actions

### `addWeightLog(formData)`

Adds or updates the user's weight for a selected date.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `weight` | number | Yes | 30 to 300 kg |
| `date` | string | Yes | `YYYY-MM-DD` |

Authentication requirement: logged-in user.

PostgreSQL tables used: `weight_logs`, `profiles`.

Example response:

```js
{ success: true }
```

Behavior:

- One weight check-in is stored per user per date.
- If a user logs weight again for the same date, the existing value is updated.
- The latest profile weight is also updated.

### `getLatestWeightLog()`

Returns the newest weight check-in for the authenticated user.

Authentication requirement: logged-in user.

PostgreSQL tables used: `weight_logs`.

### `getWeightLogs(days)`

Returns weight logs for a selected number of days.

| Field | Type | Rules |
| --- | --- | --- |
| `days` | number | 1 to 365, defaults to 30 |

Authentication requirement: logged-in user.

PostgreSQL tables used: `weight_logs`.

## 11. AI Coach and Chat Actions

### `getChatHistory()`

Returns the user's coach chat history. If the user has no messages, the app creates a welcome message from the AI coach.

Authentication requirement: logged-in user.

PostgreSQL tables used: `chat_messages`.

### `sendChatMessage(content)`

Stores the user's message, builds fitness context, generates a plain-text coach reply, and stores the reply.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `content` | string | Yes | Must not be empty, max 2000 characters |

Authentication requirement: logged-in user.

PostgreSQL tables used: `chat_messages`, `profiles`, `meals`, `workouts`, `habits`, `weight_logs`.

Coach context includes:

- Selected fitness goal
- Latest weight
- Today's meals
- Recent meals
- Today's workouts
- Recent workouts
- Today's water intake
- Habit completion

Example response:

```js
{
  success: true,
  reply: "You are currently focused on gaining muscle. Today, prioritize protein and a strong workout session."
}
```

## 12. Analytics Data Fetching

Analytics data is fetched on the server for the logged-in user and passed into the analytics UI.

| Data | Source table | Scope |
| --- | --- | --- |
| Calories and macros | `meals` | Last 7 days |
| Workouts and calories burned | `workouts` | Last 7 days |
| Habit consistency | `habits` | Last 7 days |
| Weight trend | `weight_logs` | Last 7 days |

Authentication requirement: logged-in user.

PostgreSQL tables used: `meals`, `workouts`, `habits`, `weight_logs`.

The analytics page uses only real user logs. If data is missing, the UI shows honest empty states instead of fake progress.

## 13. Validation Rules Summary

| Input area | Rules |
| --- | --- |
| Name | Required, max 80 characters |
| Email | Required, valid email format, max 254 characters |
| Password | Required, 8 to 200 characters |
| Gender | `male` or `female` |
| Age | 13 to 100 |
| Height | 100 to 250 cm |
| Weight | 30 to 300 kg |
| Activity level | `sedentary`, `light`, `moderate`, `active` |
| Goal | `lose_weight`, `maintain`, `gain_weight` |
| Meal type | `breakfast`, `lunch`, `dinner`, `snack` |
| Calories | 0 to 10000 |
| Protein | 0 to 1000 g |
| Carbs | 0 to 1500 g |
| Fat | 0 to 1000 g |
| Water | 1 to 5000 ml |
| Workout duration | 1 to 1440 minutes |
| Workout intensity | `low`, `medium`, `high` |
| Habit name | Required, max 80 characters |
| Chat message | Required, max 2000 characters |
| Date | Must use `YYYY-MM-DD` |

## 14. Error Handling

VoltFit actions return clear errors that can be shown directly in the UI.

Common error examples:

```js
{ error: "Please log in to continue." }
{ error: "Please enter a valid date." }
{ error: "Calories must be between 0 and 10000." }
{ error: "Workout duration must be between 1 and 1440 minutes." }
{ error: "Message is too long." }
{ error: "Failed to save meal. Please try again." }
```

The UI displays these messages in styled error states without exposing database or server details to the user.

## 15. Security Notes

- Passwords are hashed with `crypto.scrypt` and a unique salt.
- Legacy password hashes are upgraded after successful login.
- Session cookies are HTTP-only, same-site, and secure in production.
- Every protected action checks the current authenticated user.
- User-owned records are always read or changed through `user_id`.
- Delete and update operations include ownership checks.
- Inputs are validated before database writes.
- Chat responses are stored as plain text to avoid unsafe formatted output.
- PostgreSQL constraints help protect unique accounts, unique daily weight logs, and relational data ownership.

## 16. Action-to-Table Reference

| Action | Authentication | PostgreSQL tables |
| --- | --- | --- |
| `register` | Guest | `users`, `sessions` |
| `login` | Guest | `users`, `sessions` |
| `logout` | Logged-in user | `sessions` |
| `getSessionUser` | Active session | `sessions`, `users`, `profiles` |
| `completeOnboarding` | Logged-in user | `profiles`, `users` |
| `addMeal` | Logged-in user | `meals`, `water_logs` for water entries |
| `getMeals` | Logged-in user | `meals` |
| `deleteMeal` | Logged-in user | `meals` |
| `addWorkout` | Logged-in user | `workouts` |
| `getWorkouts` | Logged-in user | `workouts` |
| `deleteWorkout` | Logged-in user | `workouts` |
| `getHabits` | Logged-in user | `habits` |
| `toggleHabit` | Logged-in user | `habits` |
| `addHabit` | Logged-in user | `habits` |
| `deleteHabit` | Logged-in user | `habits` |
| `addWeightLog` | Logged-in user | `weight_logs`, `profiles` |
| `getLatestWeightLog` | Logged-in user | `weight_logs` |
| `getWeightLogs` | Logged-in user | `weight_logs` |
| `getChatHistory` | Logged-in user | `chat_messages` |
| `sendChatMessage` | Logged-in user | `chat_messages`, `profiles`, `meals`, `workouts`, `habits`, `weight_logs` |
| Analytics server fetch | Logged-in user | `meals`, `workouts`, `habits`, `weight_logs` |
