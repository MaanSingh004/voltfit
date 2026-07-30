import { redirect } from "next/navigation";
import { getSessionUser } from "@/app/actions/auth";
import { getWorkouts } from "@/app/actions/workouts";
import { getMeals } from "@/app/actions/meals";
import { getHabits } from "@/app/actions/habits";
import { getLatestWeightLog } from "@/app/actions/weight";
import DashboardClient from "./dashboard-client";

export default async function DashboardPage(props) {
  // Await props.searchParams in Next.js 15+ to ensure compatibility
  const searchParams = await props.searchParams;
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  // Get current local date in YYYY-MM-DD
  const todayStr = new Date().toISOString().split("T")[0];
  const date = searchParams?.date || todayStr;

  // Fetch today's data for user
  const meals = await getMeals(date);
  const workouts = await getWorkouts(date);
  const habits = await getHabits(date);
  const latestWeightLog = await getLatestWeightLog();

  return (
    <DashboardClient
      initialUser={user}
      initialMeals={meals}
      initialWorkouts={workouts}
      initialHabits={habits}
      latestWeightLog={latestWeightLog}
      initialDate={date}
    />
  );
}
