"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { webcrypto } from "crypto";
import { revalidatePath } from "next/cache";
import { isInRange, parseFiniteNumber, validateDateString } from "@/lib/validation";

function mapWeightLog(row) {
  return {
    id: row.id?.toString(),
    user_id: row.user_id?.toString(),
    weight: Number(row.weight),
    date: row.date?.toString(),
    created_at: row.created_at?.toString(),
  };
}

export async function addWeightLog(formData) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  const weight = parseFiniteNumber(formData.get("weight")?.toString() || "0");
  const date = validateDateString(formData.get("date")?.toString());

  if (!isInRange(weight, 30, 300)) return { error: "Weight must be between 30 and 300 kg." };
  if (!date) return { error: "Choose a valid date." };

  const weightId = webcrypto.randomUUID();

  try {
    await client.execute({
      sql: `
        INSERT INTO weight_logs (id, user_id, weight, date)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT(user_id, date)
        DO UPDATE SET weight = EXCLUDED.weight, created_at = NOW()
      `,
      args: [weightId, user.id, weight, date],
    });

    await client.execute({
      sql: "UPDATE profiles SET weight = $1, updated_at = NOW() WHERE user_id = $2",
      args: [weight, user.id],
    });

    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/coach");
    return { success: true };
  } catch (error) {
    console.error("Add weight log error:", error);
    return { error: "Failed to save weight check-in." };
  }
}

export async function getLatestWeightLog() {
  const user = await getSessionUser();
  if (!user) return null;

  try {
    const res = await client.execute({
      sql: `
        SELECT * FROM weight_logs
        WHERE user_id = $1
        ORDER BY date DESC, created_at DESC
        LIMIT 1
      `,
      args: [user.id],
    });

    return res.rows[0] ? mapWeightLog(res.rows[0]) : null;
  } catch (error) {
    console.error("Get latest weight log error:", error);
    return null;
  }
}

export async function getWeightLogs(days = 30) {
  const user = await getSessionUser();
  if (!user) return [];
  const safeDays = Number.isInteger(days) && days > 0 && days <= 365 ? days : 30;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - safeDays);
  const startDateStr = startDate.toISOString().split("T")[0];

  try {
    const res = await client.execute({
      sql: `
        SELECT * FROM weight_logs
        WHERE user_id = $1 AND date >= $2
        ORDER BY date ASC, created_at ASC
      `,
      args: [user.id, startDateStr],
    });

    return res.rows.map(mapWeightLog);
  } catch (error) {
    console.error("Get weight logs error:", error);
    return [];
  }
}
