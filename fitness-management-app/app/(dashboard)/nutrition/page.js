import { redirect } from "next/navigation";
import { getSessionUser } from "@/app/actions/auth";
import { getMeals } from "@/app/actions/meals";
import NutritionClient from "./nutrition-client";

export default async function NutritionPage(props) {
  const searchParams = await props.searchParams;
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const date = searchParams?.date || todayStr;

  const meals = await getMeals(date);

  return <NutritionClient initialUser={user} initialMeals={meals} initialDate={date} />;
}
