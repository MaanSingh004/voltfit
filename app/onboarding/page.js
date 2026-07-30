"use client";

import { useState, useTransition } from "react";
import { completeOnboarding } from "@/app/actions/onboarding";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, ArrowLeft, Loader2, Award, Zap, Heart, Target } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  // State to hold user answers
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [goal, setGoal] = useState("");
  const [weightTarget, setWeightTarget] = useState("");

  const totalSteps = 4;

  const nextStep = () => {
    setError("");
    if (step === 1 && !gender) {
      setError("Please select a gender");
      return;
    }
    if (step === 2 && (!age || !height || !weight)) {
      setError("Please fill out all body statistics");
      return;
    }
    if (step === 3 && !activityLevel) {
      setError("Please select an activity level");
      return;
    }
    setStep((prev) => Math.min(prev + 1, totalSteps));
  };

  const prevStep = () => {
    setError("");
    setStep((prev) => Math.max(prev - 1, 1));
  };

  async function handleFinish(event) {
    event.preventDefault();
    setError("");

    if (!goal) {
      setError("Please select a target goal");
      return;
    }

    const formData = new FormData();
    formData.append("gender", gender);
    formData.append("age", age);
    formData.append("height", height);
    formData.append("weight", weight);
    formData.append("activity_level", activityLevel);
    formData.append("goal", goal);
    if (weightTarget) {
      formData.append("weight_target", weightTarget);
    }

    startTransition(async () => {
      const result = await completeOnboarding(formData);
      if (result && result.error) {
        setError(result.error);
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    });
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-zinc-950 font-sans p-4 sm:p-6 overflow-hidden">
      {/* Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-yellow-600/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-600/10 blur-[120px]" />

      <div className="w-full max-w-xl bg-zinc-900/70 backdrop-blur-xl border border-zinc-800 rounded-2xl p-5 sm:p-8 shadow-2xl relative z-10">
        {/* Step Indicator */}
        <div className="flex justify-between items-center mb-8">
          <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">
            Step {step} of {totalSteps}
          </span>
          <div className="flex gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 w-6 rounded-full transition-all duration-300 ${
                  i + 1 <= step ? "bg-yellow-400" : "bg-zinc-800"
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg">
            {error}
          </div>
        )}

        {/* Wizard Forms */}
        <form onSubmit={handleFinish}>
          {/* STEP 1: GENDER */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-400">Profile Baseline</p>
                <h2 className="mt-1 text-2xl font-bold text-white tracking-tight">Set your training baseline</h2>
                <p className="text-sm text-zinc-400 mt-1">This keeps calorie and macro targets closer to your body and goal.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setGender("male")}
                  className={`p-6 rounded-xl border text-center flex flex-col items-center justify-center gap-3 transition-all cursor-pointer min-h-32 ${
                    gender === "male"
                      ? "border-yellow-500 bg-yellow-500/10 text-white font-semibold"
                      : "border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <span className="text-2xl">👨</span>
                  Male
                </button>
                <button
                  type="button"
                  onClick={() => setGender("female")}
                  className={`p-6 rounded-xl border text-center flex flex-col items-center justify-center gap-3 transition-all cursor-pointer min-h-32 ${
                    gender === "female"
                      ? "border-yellow-500 bg-yellow-500/10 text-white font-semibold"
                      : "border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <span className="text-2xl">👩</span>
                  Female
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: BODY STATS */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-400">Body Metrics</p>
                <h2 className="mt-1 text-2xl font-bold text-white tracking-tight">Add your current stats</h2>
                <p className="text-sm text-zinc-400 mt-1">Use your current numbers. Targets can evolve later.</p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                      Age (years)
                    </label>
                    <input
                      type="number"
                      min="13"
                      max="100"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 28"
                      className="w-full bg-zinc-950/60 border border-zinc-800 text-white rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-yellow-500/50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      min="100"
                      max="250"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="e.g. 175"
                      className="w-full bg-zinc-950/60 border border-zinc-800 text-white rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-yellow-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                    Current Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="300"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="e.g. 72.5"
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-yellow-500/50"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: ACTIVITY LEVEL */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-400">Training Rhythm</p>
                <h2 className="mt-1 text-2xl font-bold text-white tracking-tight">Choose your normal activity level</h2>
                <p className="text-sm text-zinc-400 mt-1">Pick the option that reflects most weeks, not your best week.</p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    id: "sedentary",
                    title: "Sedentary",
                    desc: "Desk job, little to no weekly exercise",
                    icon: Heart,
                  },
                  {
                    id: "light",
                    title: "Lightly Active",
                    desc: "Light exercise or sports 1-3 days/week",
                    icon: Zap,
                  },
                  {
                    id: "moderate",
                    title: "Moderately Active",
                    desc: "Moderate exercise or sports 3-5 days/week",
                    icon: Activity,
                  },
                  {
                    id: "active",
                    title: "Very Active",
                    desc: "Intense daily exercise or heavy physical work",
                    icon: Award,
                  },
                ].map((act) => {
                  const Icon = act.icon;
                  const isSelected = activityLevel === act.id;

                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setActivityLevel(act.id)}
                    className={`w-full p-4 rounded-xl border text-left flex items-center gap-4 transition-all cursor-pointer ${
                        isSelected
                          ? "border-yellow-500 bg-yellow-500/10 text-white font-semibold"
                          : "border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700"
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg ${
                          isSelected ? "bg-yellow-500/20 text-yellow-400" : "bg-zinc-800 text-zinc-500"
                        }`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm ${isSelected ? "text-white" : "text-zinc-300"}`}>{act.title}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{act.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: GOAL & WEIGHT TARGET */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-400">Program Direction</p>
                <h2 className="mt-1 text-2xl font-bold text-white tracking-tight">Pick your primary fitness goal</h2>
                <p className="text-sm text-zinc-400 mt-1">This tunes your calorie target and macro split for the dashboard.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "lose_weight", label: "Lose Weight", emoji: "🔥" },
                  { id: "maintain", label: "Maintain", emoji: "⚖️" },
                  { id: "gain_weight", label: "Gain Muscle", emoji: "💪" },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id)}
                    className={`p-4 rounded-xl border text-center flex flex-row sm:flex-col items-center justify-center gap-3 sm:gap-2 transition-all cursor-pointer min-h-16 sm:min-h-24 ${
                      goal === g.id
                        ? "border-yellow-500 bg-yellow-500/10 text-white font-semibold"
                        : "border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <span className="text-lg">{g.emoji}</span>
                    <span className="text-xs">{g.label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">
                  Target Weight (kg) <span className="text-zinc-600">(Optional)</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500">
                    <Target size={18} />
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="300"
                    value={weightTarget}
                    onChange={(e) => setWeightTarget(e.target.value)}
                    placeholder={weight ? weight : "e.g. 68.0"}
                    className="w-full bg-zinc-950/60 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 outline-none focus:ring-2 focus:ring-yellow-500/50 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-zinc-800">
            {step > 1 ? (
              <button
                type="button"
                onClick={prevStep}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-800 text-sm text-zinc-400 hover:border-zinc-700 hover:text-white cursor-pointer transition-all"
              >
                <ArrowLeft size={16} />
                Back
              </button>
            ) : (
              <div />
            )}

            {step < totalSteps ? (
              <button
                type="button"
                onClick={nextStep}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-zinc-800 text-sm text-white hover:bg-zinc-700 cursor-pointer transition-all ml-auto"
              >
                Continue
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isPending}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-black font-semibold text-sm cursor-pointer transition-all disabled:opacity-50 ml-auto"
              >
                {isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Calculating...
                  </>
                ) : (
                  <>
                    Finish Profile
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
