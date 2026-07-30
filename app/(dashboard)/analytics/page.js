import { redirect } from "next/navigation";
import { getSessionUser } from "@/app/actions/auth";
import client from "@/lib/db";
import AnalyticsClient from "./analytics-client";

export default async function AnalyticsPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  // Calculate past 7 days range
  const d = new Date();
  d.setDate(d.getDate() - 7);
  const startDate = d.toISOString().split("T")[0];
  let meals = [];
  let workouts = [];
  let habits = [];
  let weightLogs = [];

  try {
    // Query historical meals
    const mealsRes = await client.execute({
      sql: "SELECT * FROM meals WHERE user_id = $1 AND date >= $2 ORDER BY date ASC",
      args: [user.id, startDate],
    });

    // Query historical workouts
    const workoutsRes = await client.execute({
      sql: "SELECT * FROM workouts WHERE user_id = $1 AND date >= $2 ORDER BY date ASC",
      args: [user.id, startDate],
    });

    // Query historical habits
    const habitsRes = await client.execute({
      sql: "SELECT * FROM habits WHERE user_id = $1 AND date >= $2 ORDER BY date ASC",
      args: [user.id, startDate],
    });

    const weightRes = await client.execute({
      sql: "SELECT * FROM weight_logs WHERE user_id = $1 AND date >= $2 ORDER BY date ASC, created_at ASC",
      args: [user.id, startDate],
    });

    meals = mealsRes.rows.map((row) => ({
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

    workouts = workoutsRes.rows.map((row) => ({
      id: row.id?.toString(),
      user_id: row.user_id?.toString(),
      type: row.type?.toString(),
      duration_mins: Number(row.duration_mins),
      calories_burned: Number(row.calories_burned),
      intensity: row.intensity?.toString(),
      notes: row.notes?.toString() || "",
      date: row.date?.toString(),
    }));

    habits = habitsRes.rows.map((row) => ({
      id: row.id?.toString(),
      user_id: row.user_id?.toString(),
      name: row.name?.toString(),
      is_completed: Number(row.is_completed),
      date: row.date?.toString(),
    }));

    weightLogs = weightRes.rows.map((row) => ({
      id: row.id?.toString(),
      user_id: row.user_id?.toString(),
      weight: Number(row.weight),
      date: row.date?.toString(),
      created_at: row.created_at?.toString(),
    }));
  } catch (error) {
    console.error("Analytics fetch error:", error);
    return (
      <div className="p-8 text-center text-red-400">
        Failed to fetch logs. Please try again later.
      </div>
    );
  }

  return (
    <AnalyticsClient
      initialUser={user}
      mealHistory={meals}
      workoutHistory={workouts}
      habitHistory={habits}
      weightHistory={weightLogs}
    />
  );
}
