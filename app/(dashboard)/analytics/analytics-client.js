"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Bar,
  ComposedChart,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { Activity, BarChart2, Droplet, Dumbbell, Flame, Scale, Star } from "lucide-react";
import { DashboardCard, EmptyState, SectionHeader, StatTile } from "@/app/components/ui";

function formatChartDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getWaterAmount(meal) {
  if (!meal.name?.startsWith("Water:")) return 0;
  return parseInt(meal.name.replace("Water:", "").replace("ml", "")) || 0;
}

export default function AnalyticsClient({
  initialUser,
  mealHistory,
  workoutHistory,
  habitHistory,
  weightHistory,
}) {
  const targetKcal = initialUser.calorie_target || 2000;
  const targetWater = initialUser.water_target || 2500;
  const targetWeight = initialUser.weight_target || null;

  const hasFoodLogs = mealHistory.some((m) => !m.name.startsWith("Water:"));
  const hasWaterLogs = mealHistory.some((m) => m.name.startsWith("Water:"));
  const hasWorkoutLogs = workoutHistory.length > 0;
  const hasHabitLogs = habitHistory.length > 0;
  const hasWeightLogs = weightHistory.length > 0;
  const hasAnyLogs = hasFoodLogs || hasWaterLogs || hasWorkoutLogs || hasHabitLogs || hasWeightLogs;

  const latestWeight = hasWeightLogs ? weightHistory[weightHistory.length - 1] : null;
  const firstWeight = hasWeightLogs ? weightHistory[0] : null;
  const weightDelta = latestWeight && firstWeight ? latestWeight.weight - firstWeight.weight : 0;

  const sevenDayFoodCalories = mealHistory
    .filter((m) => !m.name.startsWith("Water:"))
    .reduce((sum, meal) => sum + meal.calories, 0);
  const sevenDayBurn = workoutHistory.reduce((sum, workout) => sum + workout.calories_burned, 0);
  const sevenDayWater = mealHistory.reduce((sum, meal) => sum + getWaterAmount(meal), 0);
  const workoutMinutes = workoutHistory.reduce((sum, workout) => sum + workout.duration_mins, 0);
  const completedHabits = habitHistory.filter((habit) => habit.is_completed === 1).length;

  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split("T")[0];

    const dayMeals = mealHistory.filter((m) => m.date === dateStr);
    const dayFood = dayMeals.filter((m) => !m.name.startsWith("Water:"));
    const dayWorkouts = workoutHistory.filter((w) => w.date === dateStr);
    const dayHabits = habitHistory.filter((h) => h.date === dateStr);
    const dayWeight = weightHistory.find((w) => w.date === dateStr);

    const habitsCount = dayHabits.length;
    const completedCount = dayHabits.filter((h) => h.is_completed === 1).length;

    return {
      date: dateStr,
      name: formatChartDate(d),
      "Calories Eaten": dayFood.reduce((sum, m) => sum + m.calories, 0),
      "Calories Burned": dayWorkouts.reduce((sum, w) => sum + w.calories_burned, 0),
      "Calorie Target": targetKcal,
      "Workout Minutes": dayWorkouts.reduce((sum, w) => sum + w.duration_mins, 0),
      "Water (ml)": dayMeals.reduce((sum, m) => sum + getWaterAmount(m), 0),
      "Water Target": targetWater,
      Weight: dayWeight ? dayWeight.weight : null,
      "Weight Target": targetWeight,
      "Habits Done (%)": habitsCount > 0 ? Math.round((completedCount / habitsCount) * 100) : 0,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          Analytics & Progress <BarChart2 className="text-yellow-400" />
        </h1>
        <p className="text-sm text-zinc-400">Review real saved logs for weight, calories, workouts, water, and habits.</p>
        <p className="text-xs text-zinc-500 mt-1">No sample analytics are shown. Missing log types use empty states or zero values.</p>
      </div>

      {!hasAnyLogs && (
        <EmptyState
          icon={BarChart2}
          title="No analytics data yet"
          description="Log meals, workouts, water, habits, or a weight check-in to start building your progress history."
        />
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Calories" value={`${sevenDayFoodCalories}`} detail="kcal eaten, 7 days" icon={Flame} tone="orange" />
        <StatTile label="Training" value={`${workoutMinutes}`} detail={`${workoutHistory.length} workouts`} icon={Dumbbell} tone="violet" />
        <StatTile label="Water" value={`${sevenDayWater}ml`} detail="logged, 7 days" icon={Droplet} tone="blue" />
        <StatTile label="Habits" value={`${completedHabits}`} detail="completed check-ins" icon={Star} tone="yellow" />
        <StatTile
          label="Weight"
          value={latestWeight ? `${latestWeight.weight} kg` : "No logs"}
          detail={latestWeight ? `${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(1)} kg trend` : "Add check-ins"}
          icon={Scale}
          tone="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DashboardCard className="p-6 space-y-4">
          <SectionHeader icon={Activity} title="Caloric Balance" eyebrow="7-Day Trend" />
          {!hasFoodLogs && !hasWorkoutLogs ? (
            <EmptyState icon={Flame} title="No calorie logs yet" description="Meals and workouts will populate this chart once logged." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEaten" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#facc15" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#facc15" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorBurned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f87171" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #27272a", borderRadius: "12px", fontSize: "12px" }} />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                  <Area type="monotone" dataKey="Calories Eaten" stroke="#facc15" fillOpacity={1} fill="url(#colorEaten)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Calories Burned" stroke="#f87171" fillOpacity={1} fill="url(#colorBurned)" strokeWidth={2} />
                  <Line type="monotone" dataKey="Calorie Target" stroke="#a1a1aa" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardCard>

        <DashboardCard className="p-6 space-y-4">
          <SectionHeader icon={Scale} title="Weight Trend" eyebrow="Check-Ins" />
          {!hasWeightLogs ? (
            <EmptyState icon={Scale} title="No weight check-ins yet" description="Save weight from the dashboard to build a trend line." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} domain={["dataMin - 2", "dataMax + 2"]} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #27272a", borderRadius: "12px", fontSize: "12px" }} />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                  <Line type="monotone" dataKey="Weight" stroke="#eab308" strokeWidth={2.5} dot={{ r: 4, strokeWidth: 1 }} activeDot={{ r: 6 }} />
                  {targetWeight && (
                    <Line type="monotone" dataKey="Weight Target" stroke="#a1a1aa" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardCard>

        <DashboardCard className="p-6 space-y-4">
          <SectionHeader icon={Droplet} title="Water Intake" eyebrow="7-Day Trend" />
          {!hasWaterLogs ? (
            <EmptyState icon={Droplet} title="No water logs yet" description="Use the dashboard water buttons to start hydration tracking." />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #27272a", borderRadius: "12px", fontSize: "12px" }} />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                  <Bar dataKey="Water (ml)" fill="#60a5fa" radius={[6, 6, 0, 0]} maxBarSize={45} />
                  <Line type="monotone" dataKey="Water Target" stroke="#a1a1aa" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardCard>

        <DashboardCard className="p-6 space-y-4">
          <SectionHeader icon={Star} title="Consistency" eyebrow="Habits + Workouts" />
          {!hasHabitLogs && !hasWorkoutLogs ? (
            <EmptyState icon={Star} title="No consistency logs yet" description="Habit check-ins and workout minutes will appear here." />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #27272a", borderRadius: "12px", fontSize: "12px" }} />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                  <Bar dataKey="Habits Done (%)" fill="#fbbf24" radius={[6, 6, 0, 0]} maxBarSize={35} />
                  <Bar dataKey="Workout Minutes" fill="#a78bfa" radius={[6, 6, 0, 0]} maxBarSize={35} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardCard>
      </div>

      <p className="text-xs text-zinc-600">Net active burn this period: {sevenDayBurn} kcal. Analytics remain limited to saved user logs.</p>
    </div>
  );
}
