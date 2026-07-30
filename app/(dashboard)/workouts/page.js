import { redirect } from "next/navigation";
import { getSessionUser } from "@/app/actions/auth";
import { getWorkouts } from "@/app/actions/workouts";
import WorkoutsClient from "./workouts-client";

export default async function WorkoutsPage(props) {
  const searchParams = await props.searchParams;
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const date = searchParams?.date || todayStr;

  const workouts = await getWorkouts(date);

  return <WorkoutsClient initialWorkouts={workouts} initialDate={date} />;
}
