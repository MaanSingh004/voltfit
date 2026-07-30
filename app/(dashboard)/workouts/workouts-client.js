"use client";

import { useState, useTransition } from "react";
import { addWorkout, deleteWorkout } from "@/app/actions/workouts";
import { useRouter } from "next/navigation";
import { DashboardCard, EmptyState, SectionHeader, StatTile } from "@/app/components/ui";
import {
  Dumbbell,
  Clock,
  Flame,
  Trash2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
  Plus,
} from "lucide-react";

const PRESETS = [
  { name: "Running", icon: "🏃" },
  { name: "Weight Lifting", icon: "🏋️" },
  { name: "Cycling", icon: "🚴" },
  { name: "Swimming", icon: "🏊" },
  { name: "Yoga", icon: "🧘" },
  { name: "HIIT", icon: "⚡" },
  { name: "Walking", icon: "🚶" },
];

const WORKOUT_TEMPLATES = [
  { type: "Push Day", duration: 50, intensity: "high", notes: "Chest, shoulders, and triceps" },
  { type: "Pull Day", duration: 50, intensity: "high", notes: "Back, biceps, and rear delts" },
  { type: "Leg Day", duration: 55, intensity: "high", notes: "Squats, hinges, lunges, and calves" },
  { type: "Full Body", duration: 45, intensity: "medium", notes: "Compound lifts, accessories, and core" },
  { type: "Cardio", duration: 30, intensity: "medium", notes: "Steady-state cardio or intervals" },
];

export default function WorkoutsClient({ initialWorkouts, initialDate }) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [isPending, startTransition] = useTransition();

  // Form states
  const [customType, setCustomType] = useState("");
  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState("medium");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState(null);

  // Total daily burn stats
  const totalBurn = initialWorkouts.reduce((sum, w) => sum + w.calories_burned, 0);
  const totalDuration = initialWorkouts.reduce((sum, w) => sum + w.duration_mins, 0);

  async function handlePresetClick(presetName) {
    setCustomType(presetName);
  }

  async function handleTemplateLog(template) {
    setError("");

    const formData = new FormData();
    formData.append("type", template.type);
    formData.append("duration_mins", template.duration.toString());
    formData.append("intensity", template.intensity);
    formData.append("notes", template.notes);
    formData.append("date", date);

    startTransition(async () => {
      const result = await addWorkout(formData);
      if (result && result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!customType.trim() || !duration) {
      setError("Please fill in exercise type and duration.");
      return;
    }

    const formData = new FormData();
    formData.append("type", customType.trim());
    formData.append("duration_mins", duration);
    formData.append("intensity", intensity);
    formData.append("notes", notes.trim());
    formData.append("date", date);

    startTransition(async () => {
      const result = await addWorkout(formData);
      if (result && result.error) {
        setError(result.error);
      } else {
        setCustomType("");
        setDuration("");
        setIntensity("medium");
        setNotes("");
        router.refresh();
      }
    });
  }

  async function handleDelete(id) {
    setDeletingId(id);
    await deleteWorkout(id);
    setDeletingId(null);
    router.refresh();
  }

  async function handleDateChange(daysOffset) {
    const d = new Date(date);
    d.setDate(d.getDate() + daysOffset);
    const newDateStr = d.toISOString().split("T")[0];
    setDate(newDateStr);
    router.push(`/workouts?date=${newDateStr}`);
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            Workout Tracker <Dumbbell className="text-yellow-400" />
          </h1>
          <p className="text-sm text-zinc-400">Log your training sessions and estimate calorie burn.</p>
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
            <Calendar size={14} className="text-yellow-400" />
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

      {/* Grid of tracker options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Logging Form */}
        <div className="md:col-span-2 space-y-6">
          <DashboardCard className="p-6">
            <SectionHeader
              icon={Dumbbell}
              title="Log a Workout"
              eyebrow="Training Input"
            />
            <p className="mt-2 text-xs text-zinc-500">Choose a preset or type your own session, then add duration and effort.</p>

            {error && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg">
                {error}
              </div>
            )}

            <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/30 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Plan Templates</p>
                  <p className="mt-1 text-[11px] text-zinc-500">Quick-log a common training day, then adjust the log if needed.</p>
                </div>
                <Sparkles size={15} className="shrink-0 text-yellow-400" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                {WORKOUT_TEMPLATES.map((template) => (
                  <button
                    key={template.type}
                    type="button"
                    onClick={() => handleTemplateLog(template)}
                    disabled={isPending}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-left transition-all hover:border-yellow-500/40 hover:bg-yellow-500/5 active:scale-[0.99] disabled:opacity-60"
                  >
                    <span className="block text-xs font-semibold text-zinc-200">{template.type}</span>
                    <span className="mt-1 block text-[11px] text-zinc-500">
                      {template.duration} min | {template.intensity} | {template.notes}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Presets List */}
            <div className="mb-6 mt-5">
              <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block mb-2">
                Quick Presets
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handlePresetClick(preset.name)}
                    className="px-3 py-1.5 bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <span>{preset.icon}</span>
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Log Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Exercise Name / Type
                  </label>
                  <input
                    type="text"
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    placeholder="e.g. Rowing, Pilates, Bench Press"
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-sm rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-yellow-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Duration (minutes)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500">
                      <Clock size={16} />
                    </span>
                    <input
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="e.g. 45"
                      min="1"
                      className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-sm rounded-xl py-3 pl-11 pr-4 outline-none focus:ring-1 focus:ring-yellow-500"
                    />
                  </div>
                </div>
              </div>

              {/* Intensity Cards */}
              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block mb-1">
                  Intensity Level
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "low", label: "Low", desc: "Easy pace, light breathing" },
                    { id: "medium", label: "Medium", desc: "Moderate effort, raised heartrate" },
                    { id: "high", label: "High", desc: "Hard effort, heavy breathing / HIIT" },
                  ].map((lvl) => {
                    const isSelected = intensity === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setIntensity(lvl.id)}
                        className={`p-3 rounded-xl border text-center flex flex-col justify-center gap-1 transition-all cursor-pointer ${
                          isSelected
                            ? "border-yellow-500 bg-yellow-500/10 text-white font-semibold"
                            : "border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700"
                        }`}
                      >
                        <span className="text-xs">{lvl.label}</span>
                        <span className="text-[10px] text-zinc-500 font-normal leading-tight hidden sm:block">
                          {lvl.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Notes */}
              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                  Notes / Focus Areas
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. 5x5 squats, felt strong today, new PR!"
                  rows="2"
                  className="w-full bg-zinc-950/60 border border-zinc-800 text-white text-sm rounded-xl py-3 px-4 outline-none focus:ring-1 focus:ring-yellow-500"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold rounded-xl py-3 text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {isPending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Logging workout...
                  </>
                ) : (
                  <>
                    Log Exercise Session
                    <Plus size={14} />
                  </>
                )}
              </button>
            </form>
          </DashboardCard>
        </div>

        {/* Right Column: Today's Summary & Logs */}
        <div className="space-y-6">
          {/* Aggregates Card */}
          <DashboardCard className="p-6">
            <SectionHeader icon={Flame} title="Today&apos;s Summary" eyebrow="Training Output" />

            <div className="grid grid-cols-2 gap-4 mt-4">
              <StatTile label="Active Burn" value={`${totalBurn}`} detail="kcal" icon={Flame} tone="orange" />
              <StatTile label="Total Time" value={`${totalDuration}`} detail="minutes" icon={Clock} tone="yellow" />
            </div>
          </DashboardCard>

          {/* List of Logs Card */}
          <DashboardCard className="p-6 flex-1">
            <SectionHeader icon={Dumbbell} title="Workout Log" eyebrow="Recent Sessions" />

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 mt-4">
              {initialWorkouts.length === 0 ? (
                <EmptyState
                  icon={Dumbbell}
                  title="No workout yet"
                  description="Log a quick walk, lift, run, or recovery session for this date."
                />
              ) : (
                initialWorkouts.map((workout) => (
                  <div
                    key={workout.id}
                    className="p-4 bg-zinc-950/40 border border-zinc-800/80 rounded-xl flex items-center justify-between gap-3 hover:border-zinc-700 transition-all group"
                  >
                    <div>
                      <p className="text-sm text-white capitalize font-semibold flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                        {workout.type}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-1">
                        {workout.duration_mins} mins • {workout.intensity} intensity
                      </p>
                      {workout.notes && (
                        <p className="text-[10px] text-zinc-400 italic mt-1 max-w-[150px] truncate">
                          &quot;{workout.notes}&quot;
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-red-400">-{workout.calories_burned} kcal</span>
                      <button
                        onClick={() => handleDelete(workout.id)}
                        disabled={deletingId === workout.id}
                        className="text-zinc-600 hover:text-red-400 transition-all cursor-pointer"
                      >
                        {deletingId === workout.id ? (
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
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
