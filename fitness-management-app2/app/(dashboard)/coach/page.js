import { redirect } from "next/navigation";
import { getSessionUser } from "@/app/actions/auth";
import { getChatHistory } from "@/app/actions/chat";
import CoachClient from "./coach-client";

export default async function CoachPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const history = await getChatHistory();

  return <CoachClient initialHistory={history} />;
}
