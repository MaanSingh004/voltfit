import { redirect } from "next/navigation";
import { getSessionUser } from "./actions/auth";

export default async function Home() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.onboarding_completed === 0) {
    redirect("/onboarding");
  }

  redirect("/dashboard");
}
