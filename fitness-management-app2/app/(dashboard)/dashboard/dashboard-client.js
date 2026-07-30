"use client";

import { useState, startTransition, useOptimistic, useTransition } from "react";
import { toggleHabit, addHabit, deleteHabit } from "@/app/actions/habits";
import { addMeal, deleteMeal } from "@/app/actions/meals";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Droplet,
  Plus,
  Flame,
  Utensils,
  CheckCircle,
  PlusCircle,
  Trash2,
  Calendar,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function DashboardClient({
  initialUser,
  initialMeals,
  initialWorkouts,
  initialHabits,
  initialDate,
}) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [newHabitName, setNewHabitName] = useState("");
  const [isPending, startTransition] = useTransition();

  // Aggregate stats
  // We identify water intake logs in meals by checking for names like "Water: 250ml"
  const waterLogs = initialMeals.filter((m) => m.name.startsWith("Water:"));
  const foodMeals = initialMeals.filter((m) => !m.name.startsWith("Water:"));

  const totalWater = waterLogs.reduce((sum, w) => {
    const ml = parseInt(w.name.replace("Water:", "").replace("ml", "")) || 0;
    return sum + ml;
  }, 0);

  const caloriesConsumed = foodMeals.reduce((sum, m) => sum + m.calories, 0);
  const proteinConsumed = foodMeals.reduce((sum, m) => sum + m.protein, 0);
  const carbsConsumed = foodMeals.reduce((sum, m) => sum + m.carbs, 0);
  const fatConsumed = foodMeals.reduce((sum, m) => sum + m.fat, 0);

  const caloriesBurned = initialWorkouts.reduce((sum, w) => sum + w.calories_burned, 0);
  const workoutsDuration = initialWorkouts.reduce((sum, w) => sum + w.duration_mins, 0);

  const netCalories = caloriesConsumed - caloriesBurned;

  const targetKcal = initialUser.calorie_target || 2000;
  const targetWater = initialUser.water_target || 2500;
  const targetWeight = initialUser.weight_target || 70;

  // Macro targets (estimated based on typical distributions)
  // Lose weight: 40% Carb, 30% Protein, 30% Fat
  // Gain muscle: 50% Carb, 25% Protein, 25% Fat
  // Maintain: 45% Carb, 25% Protein, 30% Fat
  let pRatio = 0.25, cRatio = 0.45, fRatio = 0.3;
  if (initialUser.goal === "lose_weight") {
    pRatio = 0.3; cRatio = 0.4; fRatio = 0.3;
  } else if (initialUser.goal === "gain_weight") {
    pRatio = 0.25; cRatio = 0.5; fRatio = 0.25;
  }

  const targetProtein = Math.round((targetKcal * pRatio) / 4);
  const targetCarbs = Math.round((targetKcal * cRatio) / 4);
  const targetFat = Math.round((targetKcal * fRatio) / 9);

  // Water Percentage
  const waterPercent = Math.min(100, Math.round((totalWater / targetWater) * 100));

  // Habit completion percent
  const habitsCount = initialHabits.length;
  const completedHabitsCount = initialHabits.filter((h) => h.is_completed === 1).length;
  const habitsPercent = habitsCount > 0 ? Math.round((completedHabitsCount / habitsCount) * 100) : 0;

  // Handlers
  async function handleToggleHabit(id, currentStatus) {
    await toggleHabit(id, !currentStatus);
    router.refresh();
  }

  async function handleAddHabit(e) {
    e.preventDefault();
    if (!newHabitName.trim()) return;

    const formData = new FormData();
    formData.append("name", newHabitName.trim());
    formData.append("date", date);

    await addHabit(formData);
    setNewHabitName("");
    router.refresh();
  }

  async function handleDeleteHabit(id) {
    await deleteHabit(id);
    router.refresh();
  }

  async function handleAddWater(amount) {
    const formData = new FormData();
    formData.append("type", "snack");
    formData.append("name", `Water: ${amount}ml`);
    formData.append("calories", "0");
    formData.append("protein", "0");
    formData.append("carbs", "0");
    formData.append("fat", "0");
    formData.append("date", date);

    await addMeal(formData);
    router.refresh();
  }

  async function handleDateChange(daysOffset) {
    const d = new Date(date);
    d.setDate(d.getDate() + daysOffset);
    const newDateStr = d.toISOString().split("T")[0];
    setDate(newDateStr);
    router.push(`/dashboard?date=${newDateStr}`);
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            Welcome, {initialUser.name}! <Sparkles size={20} className="text-amber-400 animate-pulse" />
          </h1>
          <p className="text-sm text-zinc-400">Here's your summary for today.</p>
        </div>

        {/* Date Selector */}
        <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 select-none">
          <button
            onClick={() => handleDateChange(-1)}
            className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-medium px-4 text-zinc-300 flex items-center gap-2">
            <Calendar size={14} className="text-emerald-400" />
            {date === new Date().toISOString().split("T")[0] ? "Today" : date}
          </span>
          <button
            onClick={() => handleDateChange(1)}
            className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card 1: Calorie Summary */}
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-emerald-500/5 blur-2xl" />
          <div>
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Flame size={14} className="text-orange-500" /> Calories
            </h2>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-white tracking-tight">{netCalories}</span>
              <span className="text-zinc-500 text-sm">/ {targetKcal} kcal net</span>
            </div>
            {/* SVG Progress Circle */}
            <div className="flex justify-center py-6">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-95" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className="stroke-zinc-800"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className="stroke-emerald-400 transition-all duration-500 ease-out"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    strokeDashoffset={`${
                      2 * Math.PI * 40 * (1 - Math.min(1, netCalories > 0 ? netCalories / targetKcal : 0))
                    }`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-xs text-zinc-400">Consumed</p>
                  <p className="text-lg font-bold text-white mt-0.5">{caloriesConsumed}</p>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Burned: {caloriesBurned}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800/80 pt-4 grid grid-cols-2 text-center text-xs">
            <div>
              <p className="text-zinc-500">Remaining</p>
              <p className="text-sm font-semibold text-zinc-300 mt-1">
                {targetKcal - netCalories > 0 ? `${targetKcal - netCalories} kcal` : "Goal Achieved!"}
              </p>
            </div>
            <div className="border-l border-zinc-800">
              <p className="text-zinc-500">Active Duration</p>
              <p className="text-sm font-semibold text-zinc-300 mt-1">{workoutsDuration} mins</p>
            </div>
          </div>
        </div>

        {/* Card 2: Macros & Diet */}
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-indigo-500/5 blur-2xl" />
          <div>
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Utensils size={14} className="text-indigo-400" /> Macros Consumed
            </h2>

            <div className="space-y-4 mt-6">
              {/* Protein */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-violet-400" />
                    Protein
                  </span>
                  <span className="text-zinc-400 font-medium">
                    {Math.round(proteinConsumed)}g / {targetProtein}g
                  </span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-violet-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (proteinConsumed / targetProtein) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Carbs */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Carbs
                  </span>
                  <span className="text-zinc-400 font-medium">
                    {Math.round(carbsConsumed)}g / {targetCarbs}g
                  </span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (carbsConsumed / targetCarbs) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Fat */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-teal-400" />
                    Fats
                  </span>
                  <span className="text-zinc-400 font-medium">
                    {Math.round(fatConsumed)}g / {targetFat}g
                  </span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-teal-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (fatConsumed / targetFat) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800/80 pt-4 mt-6 text-xs text-zinc-500">
            *Targets calculated based on your fitness goals: **{initialUser.goal === "lose_weight" ? "Weight Loss" : initialUser.goal === "gain_weight" ? "Muscle Gain" : "Maintenance"}**.
          </div>
        </div>

        {/* Card 3: Water Tracker */}
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-blue-500/5 blur-2xl" />
          <div>
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Droplet size={14} className="text-blue-400" /> Water Intake
            </h2>

            <div className="flex items-center gap-6 mt-6">
              {/* Bottle Visualization */}
              <div className="w-16 h-32 border-2 border-zinc-700 rounded-2xl relative overflow-hidden flex items-end shrink-0">
                <div
                  className="w-full bg-blue-500/80 transition-all duration-500 ease-out relative"
                  style={{ height: `${waterPercent}%` }}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-blue-400/40 animate-pulse" />
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none">
                  <span className="text-[10px] text-zinc-400 font-semibold">Total</span>
                  <span className="text-sm font-extrabold text-white">{totalWater}ml</span>
                </div>
              </div>

              {/* Water logging actions */}
              <div className="flex-1 space-y-3">
                <div className="text-xs">
                  <p className="text-zinc-400">Target: **{targetWater}ml**</p>
                  <p className="text-zinc-500 mt-1">Logged: **{waterPercent}%**</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAddWater(250)}
                    className="px-2 py-2 bg-zinc-800/80 hover:bg-zinc-700/80 text-zinc-300 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer border border-zinc-700/50 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    <Plus size={12} />
                    250 ml
                  </button>
                  <button
                    onClick={() => handleAddWater(500)}
                    className="px-2 py-2 bg-zinc-800/80 hover:bg-zinc-700/80 text-zinc-300 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer border border-zinc-700/50 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    <Plus size={12} />
                    500 ml
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800/80 pt-4 mt-6 text-xs text-zinc-500">
            Stay hydrated! Hydration accelerates recovery and metabolism.
          </div>
        </div>

      </div>

      {/* Habits & Log Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        
        {/* Habits Checklist */}
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <CheckCircle size={16} className="text-emerald-400" /> Daily Habits Checklist
            </h2>
            <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
              {habitsPercent}% Done
            </span>
          </div>

          {/* Checklist Items */}
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {initialHabits.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">No habits set for this day.</p>
            ) : (
              initialHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="flex items-center justify-between p-3.5 bg-zinc-950/40 border border-zinc-800/80 rounded-xl hover:border-zinc-700/60 transition-all group"
                >
                  <label className="flex items-center gap-3 cursor-pointer flex-1 select-none">
                    <input
                      type="checkbox"
                      checked={habit.is_completed === 1}
                      onChange={() => handleToggleHabit(habit.id, habit.is_completed === 1)}
                      className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500/50 w-4 h-4 cursor-pointer"
                    />
                    <span
                      className={`text-sm ${
                        habit.is_completed === 1 ? "line-through text-zinc-500" : "text-zinc-300 font-medium"
                      }`}
                    >
                      {habit.name}
                    </span>
                  </label>

                  <button
                    onClick={() => handleDeleteHabit(habit.id)}
                    className="text-zinc-600 hover:text-red-400 p-1 rounded-lg transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add Habit Form */}
          <form onSubmit={handleAddHabit} className="flex gap-2 mt-4 pt-4 border-t border-zinc-800/80">
            <input
              type="text"
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              placeholder="Add a new habit..."
              className="flex-1 bg-zinc-950/60 border border-zinc-800 text-white text-xs rounded-xl px-4 py-2.5 outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-all active:scale-[0.98]"
            >
              <PlusCircle size={14} />
              Add
            </button>
          </form>
        </div>

        {/* Quick Food and Workout summaries of the day */}
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white mb-4">Logged Items Today</h2>
            
            <div className="space-y-4">
              {/* Meals summary list */}
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Meals Logs</p>
                <div className="mt-2 space-y-1.5 max-h-24 overflow-y-auto pr-1">
                  {foodMeals.length === 0 ? (
                    <p className="text-xs text-zinc-600">No meals logged today.</p>
                  ) : (
                    foodMeals.map((meal) => (
                      <div
                        key={meal.id}
                        className="flex justify-between text-xs bg-zinc-950/30 p-2 rounded-lg border border-zinc-800/40"
                      >
                        <span className="text-zinc-300 font-medium capitalize">
                          [{meal.type}] {meal.name}
                        </span>
                        <span className="text-zinc-400 font-semibold">{meal.calories} kcal</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Workouts summary list */}
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Workouts Logs</p>
                <div className="mt-2 space-y-1.5 max-h-24 overflow-y-auto pr-1">
                  {initialWorkouts.length === 0 ? (
                    <p className="text-xs text-zinc-600">No exercises logged today.</p>
                  ) : (
                    initialWorkouts.map((workout) => (
                      <div
                        key={workout.id}
                        className="flex justify-between text-xs bg-zinc-950/30 p-2 rounded-lg border border-zinc-800/40"
                      >
                        <span className="text-zinc-300 font-medium capitalize">
                          {workout.type} ({workout.duration_mins}m)
                        </span>
                        <span className="text-red-400 font-semibold">-{workout.calories_burned} kcal</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800/80 pt-4 mt-4 grid grid-cols-2 gap-4 text-center">
            <Link
              href="/nutrition"
              className="py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded-xl text-center transition-all"
            >
              Log Food
            </Link>
            <Link
              href="/workouts"
              className="py-2.5 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-xl text-center transition-all"
            >
              Log Exercise
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
