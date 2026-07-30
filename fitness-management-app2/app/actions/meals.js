"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { webcrypto } from "crypto";
import { revalidatePath } from "next/cache";

export async function addMeal(formData) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  const type = formData.get("type")?.toString(); // breakfast, lunch, dinner, snack
  const name = formData.get("name")?.toString().trim();
  const calories = parseInt(formData.get("calories")?.toString() || "0");
  const protein = parseFloat(formData.get("protein")?.toString() || "0");
  const carbs = parseFloat(formData.get("carbs")?.toString() || "0");
  const fat = parseFloat(formData.get("fat")?.toString() || "0");
  const date = formData.get("date")?.toString() || new Date().toISOString().split("T")[0]; // YYYY-MM-DD

  if (!type || !name || calories < 0 || protein < 0 || carbs < 0 || fat < 0) {
    return { error: "Meal type, name, and non-negative macro values are required" };
  }

  const mealId = webcrypto.randomUUID();

  try {
    await client.execute({
      sql: `
        INSERT INTO meals (id, user_id, type, name, calories, protein, carbs, fat, date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [mealId, user.id, type, name, calories, protein, carbs, fat, date],
    });

    revalidatePath("/nutrition");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Add meal error:", error);
    return { error: "Failed to save meal log" };
  }
}

export async function getMeals(date) {
  const user = await getSessionUser();
  if (!user) return [];

  const targetDate = date || new Date().toISOString().split("T")[0];

  try {
    const res = await client.execute({
      sql: "SELECT * FROM meals WHERE user_id = ? AND date = ? ORDER BY id DESC",
      args: [user.id, targetDate],
    });
    return res.rows.map((row) => ({
      id: row.id?.toString(),
      user_id: row.user_id?.toString(),
      type: row.type?.toString(),
      name: row.name?.toString(),
      calories: Number(row.calories),
      protein: Number(row.protein),
      carbs: Number(row.carbs),
      fat: Number(row.fat),
      date: row.date?.toString(),
    }));
  } catch (error) {
    console.error("Get meals error:", error);
    return [];
  }
}

export async function deleteMeal(id) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  try {
    await client.execute({
      sql: "DELETE FROM meals WHERE id = ? AND user_id = ?",
      args: [id, user.id],
    });

    revalidatePath("/nutrition");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Delete meal error:", error);
    return { error: "Failed to delete meal" };
  }
}
