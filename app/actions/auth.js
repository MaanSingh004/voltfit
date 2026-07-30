"use server";

import client from "@/lib/db";
import { cookies } from "next/headers";
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { cleanText, isValidEmail } from "@/lib/validation";

const scrypt = promisify(scryptCallback);
const PASSWORD_MIN_LENGTH = 8;
const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_PREFIX = "scrypt";

function legacySha256Hash(password) {
  return createHash("sha256").update(password).digest("hex");
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, SCRYPT_KEY_LENGTH);
  return `${SCRYPT_PREFIX}$${salt}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  if (!storedHash) return { valid: false, needsUpgrade: false };

  if (storedHash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const [, salt, key] = storedHash.split("$");
    if (!salt || !key) return { valid: false, needsUpgrade: false };

    const storedKey = Buffer.from(key, "hex");
    const derivedKey = await scrypt(password, salt, storedKey.length);
    const valid = storedKey.length === derivedKey.length && timingSafeEqual(storedKey, derivedKey);
    return { valid, needsUpgrade: false };
  }

  const legacyHash = legacySha256Hash(password);
  const valid = storedHash.length === legacyHash.length && timingSafeEqual(Buffer.from(storedHash), Buffer.from(legacyHash));
  return { valid, needsUpgrade: valid };
}

function validateAuthFields({ name, email, password, requireName }) {
  if (requireName && !name) return "Name is required.";
  if (requireName && name.length > 80) return "Name must be 80 characters or less.";
  if (!email) return "Email is required.";
  if (!isValidEmail(email)) return "Enter a valid email address.";
  if (!password) return "Password is required.";
  if (password.length < PASSWORD_MIN_LENGTH) return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  if (password.length > 200) return "Password is too long.";
  return null;
}

export async function register(formData) {
  const name = cleanText(formData.get("name"), 80);
  const email = cleanText(formData.get("email"), 254).toLowerCase();
  const password = formData.get("password")?.toString();

  const validationError = validateAuthFields({ name, email, password, requireName: true });
  if (validationError) return { error: validationError };

  try {
    // Check if user already exists
    const checkUser = await client.execute({
      sql: "SELECT id FROM users WHERE email = $1",
      args: [email],
    });

    if (checkUser.rows.length > 0) {
      return { error: "Email already registered" };
    }

    const userId = randomUUID();
    const hashedPassword = await hashPassword(password);

    // Insert user
    await client.execute({
      sql: "INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)",
      args: [userId, name, email, hashedPassword],
    });

    // Create session
    return await createSession(userId);
  } catch (error) {
    console.error("Registration error:", error);
    return { error: "We could not create your account. Please try again." };
  }
}

export async function login(formData) {
  const email = cleanText(formData.get("email"), 254).toLowerCase();
  const password = formData.get("password")?.toString();

  const validationError = validateAuthFields({ email, password, requireName: false });
  if (validationError) return { error: validationError };

  try {
    const res = await client.execute({
      sql: "SELECT * FROM users WHERE email = $1",
      args: [email],
    });

    if (res.rows.length === 0) {
      return { error: "Invalid email or password" };
    }

    const user = res.rows[0];
    const verification = await verifyPassword(password, user.password_hash?.toString());
    if (!verification.valid) {
      return { error: "Invalid email or password" };
    }

    if (verification.needsUpgrade) {
      const upgradedHash = await hashPassword(password);
      await client.execute({
        sql: "UPDATE users SET password_hash = $1 WHERE id = $2",
        args: [upgradedHash, user.id],
      });
    }

    return await createSession(user.id);
  } catch (error) {
    console.error("Login error:", error);
    return { error: "We could not sign you in. Please try again." };
  }
}

export async function logout() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session_id");

    if (sessionCookie) {
      const sessionId = sessionCookie.value;
      // Delete session from DB
      await client.execute({
        sql: "DELETE FROM sessions WHERE id = $1",
        args: [sessionId],
      });
      // Delete cookie
      cookieStore.delete("session_id");
    }
    return { success: true };
  } catch (error) {
    console.error("Logout error:", error);
    return { error: "Failed to log out" };
  }
}

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session_id");

    if (!sessionCookie) return null;

    const sessionId = sessionCookie.value;
    const now = Date.now();

    // Query session, user targets, and profile details needed across the app.
    const res = await client.execute({
      sql: `
        SELECT
          u.id,
          u.name,
          u.email,
          u.onboarding_completed,
          u.weight_target,
          u.calorie_target,
          u.water_target,
          u.sleep_target,
          p.goal,
          p.weight
        FROM sessions s
        JOIN users u ON s.user_id = u.id
        LEFT JOIN profiles p ON p.user_id = u.id
        WHERE s.id = $1 AND s.expires_at > $2
      `,
      args: [sessionId, now],
    });

    if (res.rows.length === 0) {
      return null;
    }

    const row = res.rows[0];
    return {
      id: row.id?.toString(),
      name: row.name?.toString(),
      email: row.email?.toString(),
      onboarding_completed: Number(row.onboarding_completed),
      weight_target: row.weight_target !== null && row.weight_target !== undefined ? Number(row.weight_target) : null,
      calorie_target: row.calorie_target !== null && row.calorie_target !== undefined ? Number(row.calorie_target) : null,
      water_target: row.water_target !== null && row.water_target !== undefined ? Number(row.water_target) : null,
      sleep_target: row.sleep_target !== null && row.sleep_target !== undefined ? Number(row.sleep_target) : null,
      goal: row.goal?.toString() || null,
      weight: row.weight !== null && row.weight !== undefined ? Number(row.weight) : null,
    };
  } catch (error) {
    console.error("Get session user error:", error);
    return null;
  }
}

// Internal helper to create session and cookie
async function createSession(userId) {
  const sessionId = randomUUID();
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days

  try {
    // Save session in db
    await client.execute({
      sql: "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)",
      args: [sessionId, userId, expiresAt],
    });

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set("session_id", sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: new Date(expiresAt),
      path: "/",
    });

    return { success: true };
  } catch (error) {
    console.error("Failed to create session:", error);
    return { error: "Failed to create session" };
  }
}
