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

  try {
    // Query historical meals
    const mealsRes = await client.execute({
      sql: "SELECT * FROM meals WHERE user_id = ? AND date >= ? ORDER BY date ASC",
      args: [user.id, startDate],
    });

    // Query historical workouts
    const workoutsRes = await client.execute({
      sql: "SELECT * FROM workouts WHERE user_id = ? AND date >= ? ORDER BY date ASC",
      args: [user.id, startDate],
    });

    // Query historical habits
    const habitsRes = await client.execute({
      sql: "SELECT * FROM habits WHERE user_id = ? AND date >= ? ORDER BY date ASC",
      args: [user.id, startDate],
    });

    return (
      <AnalyticsClient
        initialUser={user}
        mealHistory={mealsRes.rows}
        workoutHistory={workoutsRes.rows}
        habitHistory={habitsRes.rows}
      />
    );
  } catch (error) {
    console.error("Analytics fetch error:", error);
    return (
      <div className="p-8 text-center text-red-400">
        Failed to fetch logs. Please try again later.
      </div>
    );
  }
}
