import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "./actions/auth";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Dumbbell,
  Flame,
  LineChart,
  Lock,
  Play,
  ShieldCheck,
  Utensils,
  Zap,
} from "lucide-react";

export const dynamic = "force-dynamic";

const features = [
  {
    title: "Smart dashboard",
    description: "See calories, macros, hydration, habits, workouts, and weigh-ins in one compact command center.",
    icon: Activity,
  },
  {
    title: "Workout logging",
    description: "Log custom sessions or use fast training templates for push, pull, legs, cardio, and full body days.",
    icon: Dumbbell,
  },
  {
    title: "Nutrition tracking",
    description: "Track meals, macros, and quick presets so food logging stays fast enough to use every day.",
    icon: Utensils,
  },
  {
    title: "AI coach",
    description: "Get plain-language feedback using your goal, weight, meals, workouts, water, and consistency logs.",
    icon: Bot,
  },
  {
    title: "Progress analytics",
    description: "Review real trends for calories, training, water, habits, and weight without fake sample progress.",
    icon: LineChart,
  },
];

const steps = [
  "Create your VoltFit profile",
  "Set your goal and baseline stats",
  "Log training, meals, water, and habits",
  "Review progress and adjust with coach feedback",
];

function FeatureCard({ feature }) {
  const Icon = feature.icon;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 shadow-lg shadow-black/10 transition-all hover:border-yellow-500/30 hover:bg-zinc-900">
      <div className="mb-4 inline-flex rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-2.5 text-yellow-400">
        <Icon size={20} />
      </div>
      <h3 className="text-base font-bold text-white">{feature.title}</h3>
      <p className="mt-2 text-sm leading-6 text-zinc-400">{feature.description}</p>
    </div>
  );
}

function DashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl rounded-[1.75rem] border border-zinc-800 bg-zinc-950/80 p-4 shadow-2xl shadow-yellow-500/10">
      <div className="absolute -inset-1 rounded-[2rem] bg-yellow-500/10 blur-2xl" />
      <div className="relative rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-400">VoltFit Command</p>
            <h2 className="mt-1 text-lg font-extrabold text-white">Muscle Gain</h2>
          </div>
          <div className="rounded-full border border-yellow-500/20 bg-yellow-500/10 px-3 py-1 text-[11px] font-bold text-yellow-300">
            Live Plan
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {[
            ["Net", "1,840", "3209 kcal target", Flame],
            ["Protein", "128g", "201g goal", Utensils],
            ["Training", "52m", "Push Day", Dumbbell],
            ["Weight", "78 kg", "latest check-in", BarChart3],
          ].map(([label, value, detail, Icon]) => (
            <div key={label} className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-1.5 text-yellow-400">
                  <Icon size={13} />
                </span>
                {label}
              </div>
              <p className="mt-4 text-2xl font-black tracking-tight text-white">{value}</p>
              <p className="mt-1 text-[11px] text-zinc-500">{detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-zinc-800 bg-black/20 p-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-300">Weekly consistency</span>
            <span className="font-bold text-yellow-400">82%</span>
          </div>
          <div className="grid grid-cols-7 items-end gap-2">
            {[48, 72, 64, 86, 70, 92, 82].map((height, index) => (
              <div key={index} className="flex h-24 items-end rounded-full bg-zinc-800/80 p-1">
                <div
                  className="w-full rounded-full bg-gradient-to-t from-amber-600 to-yellow-400"
                  style={{ height: `${height}%` }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function Home() {
  const user = await getSessionUser();

  if (user?.onboarding_completed === 0) {
    redirect("/onboarding");
  }

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <section className="relative border-b border-zinc-900">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(234,179,8,0.16),transparent_32%),radial-gradient(circle_at_80%_10%,rgba(168,85,247,0.12),transparent_28%),linear-gradient(180deg,rgba(24,24,27,0.18),rgba(9,9,11,1))]" />
        <div className="relative mx-auto max-w-7xl px-5 py-5 sm:px-8">
          <nav className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-2.5 text-yellow-400">
                <Activity size={22} />
              </div>
              <span className="text-xl font-black tracking-tight text-white">VoltFit</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-xl border border-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 transition-all hover:border-yellow-500/40 hover:text-white"
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="hidden rounded-xl bg-yellow-500 px-4 py-2 text-sm font-bold text-black transition-all hover:bg-yellow-400 sm:inline-flex"
              >
                Start Tracking
              </Link>
            </div>
          </nav>

          <div className="grid items-center gap-10 py-12 sm:py-16 lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[1fr_0.9fr] lg:gap-12 lg:py-20">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-yellow-500/20 bg-yellow-500/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-yellow-300">
                <Zap size={14} />
                Premium gym-tech tracking
              </div>
              <h1 className="max-w-4xl text-4xl font-black leading-[1.02] tracking-tight text-white sm:text-6xl sm:leading-[0.95] lg:text-7xl">
                VoltFit turns daily fitness logs into a clear training plan.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
                Track workouts, nutrition, hydration, habits, weight, and progress in one dark, focused dashboard built for people who actually train.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 px-6 py-3 text-sm font-black text-black shadow-xl shadow-yellow-500/10 transition-all hover:from-yellow-400 hover:to-amber-500 active:scale-[0.98]"
                >
                  Start Tracking
                  <ArrowRight size={17} />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-6 py-3 text-sm font-bold text-zinc-200 transition-all hover:border-yellow-500/40 hover:bg-zinc-900 hover:text-white"
                >
                  <Play size={16} />
                  Log In
                </Link>
              </div>
              <div className="mt-8 grid gap-3 text-sm text-zinc-400 sm:grid-cols-3">
                {["No fake progress", "Goal-aware targets", "Mobile-first logging"].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-yellow-400" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <DashboardPreview />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">Built for the full fitness loop</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Everything you need to keep training, eating, and adjusting.
          </h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {features.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>
      </section>

      <section className="border-y border-zinc-900 bg-zinc-900/30">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.8fr_1fr] lg:items-center lg:py-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">How it works</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Set your goal once. Let your daily logs sharpen the signal.
            </h2>
            <p className="mt-4 text-sm leading-6 text-zinc-400">
              VoltFit keeps the workflow simple: baseline, log, review, adjust. The dashboard stays compact so it works between sets, after meals, and at the end of the day.
            </p>
          </div>

          <div className="grid gap-3">
            {steps.map((step, index) => (
              <div key={step} className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-500 text-sm font-black text-black">
                  {index + 1}
                </div>
                <p className="text-sm font-semibold text-zinc-200">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="relative overflow-hidden rounded-[2rem] border border-yellow-500/20 bg-zinc-900 p-8 shadow-2xl shadow-yellow-500/10 sm:p-10 lg:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(250,204,21,0.18),transparent_28%),radial-gradient(circle_at_85%_80%,rgba(234,88,12,0.14),transparent_30%)]" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="mb-4 inline-flex rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-2.5 text-yellow-400">
                <ShieldCheck size={22} />
              </div>
              <h2 className="max-w-3xl text-3xl font-black tracking-tight text-white sm:text-4xl">
                Start building a fitness record that is honest, useful, and easy to maintain.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-zinc-400">
                No public feed, no fake streak theater. Just your training, food, water, weight, habits, and progress in one premium tracker.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-500 px-6 py-3 text-sm font-black text-black transition-all hover:bg-yellow-400 active:scale-[0.98]"
              >
                Start Tracking
                <ArrowRight size={17} />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl border border-zinc-700 px-6 py-3 text-sm font-bold text-zinc-200 transition-all hover:border-yellow-500/40 hover:text-white"
              >
                Log In
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
