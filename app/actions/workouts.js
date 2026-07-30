"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { webcrypto } from "crypto";
import { revalidatePath } from "next/cache";
import { cleanText, isAllowed, isInRange, parseInteger, validateDateString } from "@/lib/validation";

const INTENSITIES = ["low", "medium", "high"];

// Helper to estimate calories burned
function estimateCalories(type, durationMins, intensity) {
  const t = type.toLowerCase();
  let baseRate = 6; // default calories/minute

  if (t.includes("run") || t.includes("cardio") || t.includes("hiit")) {
    baseRate = intensity === "high" ? 14 : intensity === "medium" ? 11 : 8;
  } else if (t.includes("lift") || t.includes("strength") || t.includes("weight")) {
    baseRate = intensity === "high" ? 8 : intensity === "medium" ? 6 : 4;
  } else if (t.includes("yoga") || t.includes("stretch") || t.includes("pilates")) {
    baseRate = intensity === "high" ? 5 : intensity === "medium" ? 3.5 : 2;
  } else if (t.includes("cycl") || t.includes("bike")) {
    baseRate = intensity === "high" ? 12 : intensity === "medium" ? 9 : 6;
  } else if (t.includes("swim")) {
    baseRate = intensity === "high" ? 13 : intensity === "medium" ? 10 : 7;
  } else {
    baseRate = intensity === "high" ? 10 : intensity === "medium" ? 7 : 5;
  }

  return Math.round(baseRate * durationMins);
}

export async function addWorkout(formData) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  const type = cleanText(formData.get("type"), 80);
  const durationMins = parseInteger(formData.get("duration_mins")?.toString() || "0");
  const intensity = formData.get("intensity")?.toString() || "medium"; // low, medium, high
  const notes = cleanText(formData.get("notes"), 500);
  const date = validateDateString(formData.get("date")?.toString());

  if (!type) return { error: "Workout type is required." };
  if (!isInRange(durationMins, 1, 1440)) return { error: "Workout duration must be between 1 and 1,440 minutes." };
  if (!isAllowed(intensity, INTENSITIES)) return { error: "Choose a valid intensity." };
  if (!date) return { error: "Choose a valid date." };

  const caloriesBurned = estimateCalories(type, durationMins, intensity);
  const workoutId = webcrypto.randomUUID();

  try {
    await client.execute({
      sql: `
        INSERT INTO workouts (id, user_id, type, duration_mins, calories_burned, intensity, notes, date)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
      args: [workoutId, user.id, type, durationMins, caloriesBurned, intensity, notes, date],
    });

    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/coach");
    return { success: true };
  } catch (error) {
    console.error("Add workout error:", error);
    return { error: "Failed to save workout log" };
  }
}

export async function getWorkouts(date) {
  const user = await getSessionUser();
  if (!user) return [];

  const targetDate = date || new Date().toISOString().split("T")[0];
  const safeDate = validateDateString(targetDate);
  if (!safeDate) return [];

  try {
    const res = await client.execute({
      sql: "SELECT * FROM workouts WHERE user_id = $1 AND date = $2 ORDER BY created_at DESC, id DESC",
      args: [user.id, safeDate],
    });
    return res.rows.map((row) => ({
      id: row.id?.toString(),
      user_id: row.user_id?.toString(),
      type: row.type?.toString(),
      duration_mins: Number(row.duration_mins),
      calories_burned: Number(row.calories_burned),
      intensity: row.intensity?.toString(),
      notes: row.notes?.toString() || "",
      date: row.date?.toString(),
    }));
  } catch (error) {
    console.error("Get workouts error:", error);
    return [];
  }
}

export async function deleteWorkout(id) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  try {
    await client.execute({
      sql: "DELETE FROM workouts WHERE id = $1 AND user_id = $2",
      args: [id, user.id],
    });

    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/coach");
    return { success: true };
  } catch (error) {
    console.error("Delete workout error:", error);
    return { error: "Failed to delete workout" };
  }
}
