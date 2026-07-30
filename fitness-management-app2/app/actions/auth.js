"use server";

import client from "@/lib/db";
import { cookies } from "next/headers";
import { webcrypto } from "crypto";

// Helper to hash password using Web Crypto API (SHA-256)
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await webcrypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function register(formData) {
  const name = formData.get("name")?.toString().trim();
  const email = formData.get("email")?.toString().trim().toLowerCase();
  const password = formData.get("password")?.toString();

  if (!name || !email || !password) {
    return { error: "All fields are required" };
  }

  try {
    // Check if user already exists
    const checkUser = await client.execute({
      sql: "SELECT id FROM users WHERE email = ?",
      args: [email],
    });

    if (checkUser.rows.length > 0) {
      return { error: "Email already registered" };
    }

    const userId = webcrypto.randomUUID();
    const hashedPassword = await hashPassword(password);

    // Insert user
    await client.execute({
      sql: "INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)",
      args: [userId, name, email, hashedPassword],
    });

    // Create session
    return await createSession(userId);
  } catch (error) {
    console.error("Registration error:", error);
    return { error: "An error occurred during registration" };
  }
}

export async function login(formData) {
  const email = formData.get("email")?.toString().trim().toLowerCase();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  try {
    const hashedPassword = await hashPassword(password);

    // Query user
    const res = await client.execute({
      sql: "SELECT * FROM users WHERE email = ? AND password_hash = ?",
      args: [email, hashedPassword],
    });

    if (res.rows.length === 0) {
      return { error: "Invalid email or password" };
    }

    const user = res.rows[0];
    return await createSession(user.id);
  } catch (error) {
    console.error("Login error:", error);
    return { error: "An error occurred during login" };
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
        sql: "DELETE FROM sessions WHERE id = ?",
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

    // Query session and user info
    const res = await client.execute({
      sql: `
        SELECT u.id, u.name, u.email, u.onboarding_completed, u.weight_target, u.calorie_target, u.water_target, u.sleep_target
        FROM sessions s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ? AND s.expires_at > ?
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
    };
  } catch (error) {
    console.error("Get session user error:", error);
    return null;
  }
}

// Internal helper to create session and cookie
async function createSession(userId) {
  const sessionId = webcrypto.randomUUID();
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days

  try {
    // Save session in db
    await client.execute({
      sql: "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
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
