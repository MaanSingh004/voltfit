import { redirect } from "next/navigation";
import { getSessionUser } from "@/app/actions/auth";
import Navigation from "./nav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  // If onboarding is not completed, enforce redirecting to the onboarding page
  if (user.onboarding_completed === 0) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-100 font-sans">
      {/* Sidebar Nav (Desktop) / Bottom Nav (Mobile) */}
      <Navigation user={user} />

      {/* Main Content Area */}
      <main className="flex-1 pb-20 md:pb-0 overflow-y-auto min-h-screen">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
