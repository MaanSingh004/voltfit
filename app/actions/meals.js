"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { webcrypto } from "crypto";
import { revalidatePath } from "next/cache";
import { cleanText, isAllowed, isInRange, parseFiniteNumber, parseInteger, validateDateString } from "@/lib/validation";

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];

export async function addMeal(formData) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  const type = formData.get("type")?.toString();
  const name = cleanText(formData.get("name"), 120);
  const calories = parseInteger(formData.get("calories")?.toString() || "0");
  const protein = parseFiniteNumber(formData.get("protein")?.toString() || "0");
  const carbs = parseFiniteNumber(formData.get("carbs")?.toString() || "0");
  const fat = parseFiniteNumber(formData.get("fat")?.toString() || "0");
  const date = validateDateString(formData.get("date")?.toString());

  if (!isAllowed(type, MEAL_TYPES)) return { error: "Choose a valid meal type." };
  if (!name) return { error: "Meal name is required." };
  if (!isInRange(calories, 0, 10000)) return { error: "Calories must be between 0 and 10,000." };
  if (!isInRange(protein, 0, 1000)) return { error: "Protein must be between 0 and 1,000g." };
  if (!isInRange(carbs, 0, 1500)) return { error: "Carbs must be between 0 and 1,500g." };
  if (!isInRange(fat, 0, 1000)) return { error: "Fat must be between 0 and 1,000g." };
  if (!date) return { error: "Choose a valid date." };
  if (name.startsWith("Water:")) {
    const waterMl = parseInteger(name.replace("Water:", "").replace("ml", "").trim());
    if (!isInRange(waterMl, 1, 5000)) return { error: "Water logs must be between 1 and 5,000 ml." };
    if (calories !== 0 || protein !== 0 || carbs !== 0 || fat !== 0) {
      return { error: "Water logs must not include calories or macros." };
    }
  }

  const mealId = webcrypto.randomUUID();

  try {
    await client.execute({
      sql: `
        INSERT INTO meals (id, user_id, type, name, calories, protein, carbs, fat, date)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      args: [mealId, user.id, type, name, calories, protein, carbs, fat, date],
    });

    if (name.startsWith("Water:")) {
      const waterLogId = webcrypto.randomUUID();
      const waterMl = parseInteger(name.replace("Water:", "").replace("ml", "").trim());
      await client.execute({
        sql: `
          INSERT INTO water_logs (id, user_id, amount_ml, date)
          VALUES ($1, $2, $3, $4)
        `,
        args: [waterLogId, user.id, waterMl, date],
      });
    }

    revalidatePath("/nutrition");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/coach");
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
  const safeDate = validateDateString(targetDate);
  if (!safeDate) return [];

  try {
    const res = await client.execute({
      sql: "SELECT * FROM meals WHERE user_id = $1 AND date = $2 ORDER BY created_at DESC, id DESC",
      args: [user.id, safeDate],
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
      sql: "DELETE FROM meals WHERE id = $1 AND user_id = $2",
      args: [id, user.id],
    });

    revalidatePath("/nutrition");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/coach");
    return { success: true };
  } catch (error) {
    console.error("Delete meal error:", error);
    return { error: "Failed to delete meal" };
  }
}
