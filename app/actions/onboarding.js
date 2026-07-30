"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { revalidatePath } from "next/cache";
import { isAllowed, isInRange, parseFiniteNumber, parseInteger } from "@/lib/validation";

const GENDERS = ["male", "female"];
const ACTIVITY_LEVELS = ["sedentary", "light", "moderate", "active"];
const GOALS = ["lose_weight", "maintain", "gain_weight"];

export async function completeOnboarding(formData) {
  const user = await getSessionUser();
  if (!user) {
    return { error: "Unauthorized" };
  }

  const gender = formData.get("gender")?.toString();
  const age = parseInteger(formData.get("age")?.toString());
  const height = parseFiniteNumber(formData.get("height")?.toString()); // in cm
  const weight = parseFiniteNumber(formData.get("weight")?.toString()); // in kg
  const activityLevel = formData.get("activity_level")?.toString(); // sedentary, light, moderate, active
  const goal = formData.get("goal")?.toString(); // lose_weight, maintain, gain_weight
  const customWeightTarget = formData.get("weight_target")?.toString();

  if (!isAllowed(gender, GENDERS)) return { error: "Choose a valid gender option." };
  if (!isInRange(age, 13, 100)) return { error: "Age must be between 13 and 100." };
  if (!isInRange(height, 100, 250)) return { error: "Height must be between 100 and 250 cm." };
  if (!isInRange(weight, 30, 300)) return { error: "Weight must be between 30 and 300 kg." };
  if (!isAllowed(activityLevel, ACTIVITY_LEVELS)) return { error: "Choose a valid activity level." };
  if (!isAllowed(goal, GOALS)) return { error: "Choose a valid fitness goal." };

  try {
    // 1. Calculate targets
    // Mifflin-St Jeor BMR Equation
    let bmr = 0;
    if (gender === "male") {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }

    // TDEE multipliers
    let multiplier = 1.2;
    if (activityLevel === "light") multiplier = 1.375;
    else if (activityLevel === "moderate") multiplier = 1.55;
    else if (activityLevel === "active") multiplier = 1.725;

    const tdee = bmr * multiplier;

    // Calorie Target
    let calorieTarget = Math.round(tdee);
    if (goal === "lose_weight") {
      calorieTarget = Math.max(1200, Math.round(tdee - 500));
    } else if (goal === "gain_weight") {
      calorieTarget = Math.round(tdee + 500);
    }

    // Water Target (35ml per kg)
    const waterTarget = Math.round((weight * 35) / 250) * 250; // round to nearest 250ml

    // Weight Target
    let weightTarget = weight;
    if (customWeightTarget) {
      weightTarget = parseFiniteNumber(customWeightTarget);
      if (!isInRange(weightTarget, 30, 300)) {
        return { error: "Target weight must be between 30 and 300 kg." };
      }
    } else {
      if (goal === "lose_weight") weightTarget = weight - 5;
      else if (goal === "gain_weight") weightTarget = weight + 5;
    }

    // Sleep target defaults to 8 hours
    const sleepTarget = 8.0;

    // 2. Save profile in DB
    await client.execute({
      sql: `
        INSERT INTO profiles (user_id, gender, age, height, weight, activity_level, goal)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT(user_id) DO UPDATE SET
          gender = EXCLUDED.gender,
          age = EXCLUDED.age,
          height = EXCLUDED.height,
          weight = EXCLUDED.weight,
          activity_level = EXCLUDED.activity_level,
          goal = EXCLUDED.goal,
          updated_at = NOW()
      `,
      args: [user.id, gender, age, height, weight, activityLevel, goal],
    });

    // 3. Update user's targets and onboarding state
    await client.execute({
      sql: `
        UPDATE users
        SET onboarding_completed = 1,
            weight_target = $1,
            calorie_target = $2,
            water_target = $3,
            sleep_target = $4
        WHERE id = $5
      `,
      args: [weightTarget, calorieTarget, waterTarget, sleepTarget, user.id],
    });

    revalidatePath("/dashboard");
    revalidatePath("/onboarding");
    return { success: true };
  } catch (error) {
    console.error("Onboarding action error:", error);
    return { error: "We could not save your profile. Please check your inputs and try again." };
  }
}
