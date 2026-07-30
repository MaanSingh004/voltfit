"use client";

import { useState, useTransition } from "react";
import { addMeal, deleteMeal } from "@/app/actions/meals";
import { useRouter } from "next/navigation";
import {
  Apple,
  Trash2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  Info,
  Layers,
} from "lucide-react";

export default function NutritionClient({ initialUser, initialMeals, initialDate }) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [isPending, startTransition] = useTransition();

  // Form states
  const [type, setType] = useState("breakfast");
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState(null);

  // Filter out water entries
  const foodMeals = initialMeals.filter((m) => !m.name.startsWith("Water:"));

  // Aggregated macros
  const totalCalories = foodMeals.reduce((sum, m) => sum + m.calories, 0);
  const totalProtein = foodMeals.reduce((sum, m) => sum + m.protein, 0);
  const totalCarbs = foodMeals.reduce((sum, m) => sum + m.carbs, 0);
  const totalFat = foodMeals.reduce((sum, m) => sum + m.fat, 0);

  const targetKcal = initialUser.calorie_target || 2000;

  // Macro target calculations
  let pRatio = 0.25, cRatio = 0.45, fRatio = 0.3;
  if (initialUser.goal === "lose_weight") {
    pRatio = 0.3; cRatio = 0.4; fRatio = 0.3;
  } else if (initialUser.goal === "gain_weight") {
    pRatio = 0.25; cRatio = 0.5; fRatio = 0.25;
  }

  const targetProtein = Math.round((targetKcal * pRatio) / 4);
  const targetCarbs = Math.round((targetKcal * cRatio) / 4);
  const targetFat = Math.round((targetKcal * fRatio) / 9);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!name.trim() || !calories) {
      setError("Please fill out meal name and calories.");
      return;
    }

    const formData = new FormData();
    formData.append("type", type);
    formData.append("name", name.trim());
    formData.append("calories", calories);
    formData.append("protein", protein || "0");
    formData.append("carbs", carbs || "0");
    formData.append("fat", fat || "0");
    formData.append("date", date);

    startTransition(async () => {
      const result = await addMeal(formData);
      if (result && result.error) {
        setError(result.error);
      } else {
        setName("");
        setCalories("");
        setProtein("");
        setCarbs("");
        setFat("");
        router.refresh();
      }
    });
  }

  async function handleDelete(id) {
    setDeletingId(id);
    await deleteMeal(id);
    setDeletingId(null);
    router.refresh();
  }

  async function handleDateChange(daysOffset) {
    const d = new Date(date);
    d.setDate(d.getDate() + daysOffset);
    const newDateStr = d.toISOString().split("T")[0];
    setDate(newDateStr);
    router.push(`/nutrition?date=${newDateStr}`);
  }

  // Group meals
  const breakfastMeals = foodMeals.filter((m) => m.type === "breakfast");
  const lunchMeals = foodMeals.filter((m) => m.type === "lunch");
  const dinnerMeals = foodMeals.filter((m) => m.type === "dinner");
  const snackMeals = foodMeals.filter((m) => m.type === "snack");

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            Nutrition & Meal Tracker <Apple className="text-emerald-400" />
          </h1>
          <p className="text-sm text-zinc-400">Log meals, track macronutrients, and monitor targets.</p>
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

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Logging Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 shadow-lg">
            <h2 className="text-sm font-semibold text-white mb-4">Log a Meal</h2>

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Meal Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-xs rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                  >
                    <option value="breakfast">🍳 Breakfast</option>
                    <option value="lunch">🥗 Lunch</option>
                    <option value="dinner">🥩 Dinner</option>
                    <option value="snack">🍎 Snack</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Food / Meal Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Avocado Toast with Eggs, Grilled Chicken Breast"
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-xs rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Calories (kcal)
                  </label>
                  <input
                    type="number"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="e.g. 350"
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-xs rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    placeholder="e.g. 24"
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-xs rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    placeholder="e.g. 40"
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-xs rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    placeholder="e.g. 12"
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-xs rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-semibold rounded-xl py-3 text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {isPending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Logging meal...
                  </>
                ) : (
                  <>
                    Log Meal Intake
                    <Plus size={14} />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Grouped Logs Display */}
          <div className="space-y-4">
            {["breakfast", "lunch", "dinner", "snack"].map((mType) => {
              const label =
                mType === "breakfast"
                  ? "Breakfast 🍳"
                  : mType === "lunch"
                  ? "Lunch 🥗"
                  : mType === "dinner"
                  ? "Dinner 🥩"
                  : "Snacks & Treats 🍎";

              const mealsList =
                mType === "breakfast"
                  ? breakfastMeals
                  : mType === "lunch"
                  ? lunchMeals
                  : mType === "dinner"
                  ? dinnerMeals
                  : snackMeals;

              return (
                <div
                  key={mType}
                  className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 shadow-lg"
                >
                  <h3 className="text-sm font-semibold text-white capitalize mb-3">{label}</h3>
                  <div className="space-y-2">
                    {mealsList.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic py-2">No items logged under this meal category.</p>
                    ) : (
                      mealsList.map((meal) => (
                        <div
                          key={meal.id}
                          className="p-3 bg-zinc-950/40 border border-zinc-800/80 rounded-xl flex items-center justify-between hover:border-zinc-750 transition-all group"
                        >
                          <div>
                            <p className="text-xs text-white font-medium">{meal.name}</p>
                            <p className="text-[10px] text-zinc-500 mt-1">
                              Protein: {meal.protein}g • Carbs: {meal.carbs}g • Fat: {meal.fat}g
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-xs font-semibold text-zinc-300">{meal.calories} kcal</span>
                            <button
                              onClick={() => handleDelete(meal.id)}
                              disabled={deletingId === meal.id}
                              className="text-zinc-650 hover:text-red-400 transition-all cursor-pointer"
                            >
                              {deletingId === meal.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Trash2 size={12} />
                              )}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Daily Targets & Stats */}
        <div className="space-y-6">
          <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 shadow-lg">
            <h2 className="text-sm font-semibold text-white mb-4">Daily Nutrition Status</h2>

            <div className="space-y-4">
              {/* Calories progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Calories Consumed</span>
                  <span className="text-zinc-300 font-semibold">
                    {totalCalories} / {targetKcal} kcal
                  </span>
                </div>
                <div className="w-full bg-zinc-850 h-2.5 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="bg-emerald-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (totalCalories / targetKcal) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Protein progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Protein Target</span>
                  <span className="text-zinc-300 font-semibold">
                    {Math.round(totalProtein)}g / {targetProtein}g
                  </span>
                </div>
                <div className="w-full bg-zinc-850 h-2 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="bg-violet-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (totalProtein / targetProtein) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Carbs progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Carbs Target</span>
                  <span className="text-zinc-300 font-semibold">
                    {Math.round(totalCarbs)}g / {targetCarbs}g
                  </span>
                </div>
                <div className="w-full bg-zinc-850 h-2 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="bg-amber-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (totalCarbs / targetCarbs) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Fat progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Fat Target</span>
                  <span className="text-zinc-300 font-semibold">
                    {Math.round(totalFat)}g / {targetFat}g
                  </span>
                </div>
                <div className="w-full bg-zinc-850 h-2 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="bg-teal-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (totalFat / targetFat) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tips Card */}
          <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 shadow-lg">
            <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Layers size={14} className="text-indigo-400" /> Macro Ratios
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Carbohydrates fuel muscle movement and energy, protein is essential for recovery and building lean tissue, and healthy fats regulate hormone profiles. Keep them in balance to feel your best!
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
