"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { webcrypto } from "crypto";
import { revalidatePath } from "next/cache";
import { cleanText, validateDateString } from "@/lib/validation";

const DEFAULT_HABITS = [
  "Drink 2L Water",
  "Complete a Workout",
  "Log All Meals",
  "Get 8h Sleep",
  "Limit Processed Sugar",
];

export async function getHabits(date) {
  const user = await getSessionUser();
  if (!user) return [];

  const targetDate = validateDateString(date);
  if (!targetDate) return [];

  try {
    // 1. Fetch habits for the date
    const res = await client.execute({
      sql: "SELECT * FROM habits WHERE user_id = $1 AND date = $2 ORDER BY name ASC",
      args: [user.id, targetDate],
    });

    // 2. If no habits exist for this day yet, populate default habits
    if (res.rows.length === 0) {
      const populatedHabits = [];

      for (const name of DEFAULT_HABITS) {
        const id = webcrypto.randomUUID();
        await client.execute({
          sql: "INSERT INTO habits (id, user_id, name, is_completed, date) VALUES ($1, $2, $3, 0, $4)",
          args: [id, user.id, name, targetDate],
        });
        populatedHabits.push({ id, user_id: user.id, name, is_completed: 0, date: targetDate });
      }

      return populatedHabits;
    }

    return res.rows.map((row) => ({
      id: row.id?.toString(),
      user_id: row.user_id?.toString(),
      name: row.name?.toString(),
      is_completed: Number(row.is_completed),
      date: row.date?.toString(),
    }));
  } catch (error) {
    console.error("Get habits error:", error);
    return [];
  }
}

export async function toggleHabit(id, isCompleted) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };
  if (!id) return { error: "Habit not found." };

  const status = isCompleted ? 1 : 0;

  try {
    await client.execute({
      sql: "UPDATE habits SET is_completed = $1 WHERE id = $2 AND user_id = $3",
      args: [status, id, user.id],
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Toggle habit error:", error);
    return { error: "Failed to update habit status" };
  }
}

export async function addHabit(formData) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  const name = cleanText(formData.get("name"), 80);
  const date = validateDateString(formData.get("date")?.toString());

  if (!name) return { error: "Habit name is required." };
  if (!date) return { error: "Choose a valid date." };

  const id = webcrypto.randomUUID();

  try {
    await client.execute({
      sql: "INSERT INTO habits (id, user_id, name, is_completed, date) VALUES ($1, $2, $3, 0, $4)",
      args: [id, user.id, name, date],
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Add habit error:", error);
    return { error: "Failed to add habit" };
  }
}

export async function deleteHabit(id) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };
  if (!id) return { error: "Habit not found." };

  try {
    await client.execute({
      sql: "DELETE FROM habits WHERE id = $1 AND user_id = $2",
      args: [id, user.id],
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Delete habit error:", error);
    return { error: "Failed to delete habit" };
  }
}
