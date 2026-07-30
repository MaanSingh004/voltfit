"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { webcrypto } from "crypto";
import { revalidatePath } from "next/cache";
import { cleanText } from "@/lib/validation";

const MAX_CHAT_MESSAGE_LENGTH = 2000;

function formatGoal(goal) {
  if (goal === "lose_weight") return "lose weight";
  if (goal === "gain_weight") return "build muscle";
  return "maintain fitness";
}

function stripCoachMarkdown(text) {
  return text.replace(/\*\*/g, "").replace(/\*/g, "");
}

function waterAmountFromMeal(meal) {
  if (!meal.name?.startsWith("Water:")) return 0;
  return parseInt(meal.name.replace("Water:", "").replace("ml", "")) || 0;
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export async function getChatHistory() {
  const user = await getSessionUser();
  if (!user) return [];

  try {
    const res = await client.execute({
      sql: "SELECT * FROM chat_messages WHERE user_id = $1 ORDER BY created_at ASC",
      args: [user.id],
    });

    if (res.rows.length === 0) {
      const welcomeId = webcrypto.randomUUID();
      const welcomeText = stripCoachMarkdown(`Hello ${user.name}! I am your VoltFit AI Coach. I have analyzed your profile: your goal is to ${formatGoal(user.goal)} and your daily target is ${user.calorie_target} kcal.

I can help you analyze your nutrition, plan your workouts, or review your progress. Try asking me:
- How is my progress today?
- Give me a meal recommendation based on my goals.
- How can I optimize my workout?`);

      await client.execute({
        sql: "INSERT INTO chat_messages (id, user_id, sender, content) VALUES ($1, $2, $3, $4)",
        args: [welcomeId, user.id, "ai", welcomeText],
      });

      return [{ id: welcomeId, user_id: user.id, sender: "ai", content: welcomeText, created_at: new Date().toISOString() }];
    }

    return res.rows.map((row) => ({
      id: row.id?.toString(),
      user_id: row.user_id?.toString(),
      sender: row.sender?.toString(),
      content: row.content?.toString(),
      created_at: row.created_at?.toString(),
    }));
  } catch (error) {
    console.error("Get chat history error:", error);
    return [];
  }
}

export async function sendChatMessage(content) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  const message = cleanText(content, MAX_CHAT_MESSAGE_LENGTH);
  if (!message) return { error: "Message content is required." };
  if (content?.toString().length > MAX_CHAT_MESSAGE_LENGTH) {
    return { error: `Messages must be ${MAX_CHAT_MESSAGE_LENGTH} characters or less.` };
  }

  const userMsgId = webcrypto.randomUUID();
  const aiMsgId = webcrypto.randomUUID();
  const today = new Date().toISOString().split("T")[0];
  const recentStart = new Date();
  recentStart.setDate(recentStart.getDate() - 7);
  const recentStartStr = recentStart.toISOString().split("T")[0];

  try {
    await client.execute({
      sql: "INSERT INTO chat_messages (id, user_id, sender, content) VALUES ($1, $2, 'user', $3)",
      args: [userMsgId, user.id, message],
    });

    const profileRes = await client.execute({
      sql: "SELECT * FROM profiles WHERE user_id = $1",
      args: [user.id],
    });
    const profile = profileRes.rows[0] || {};

    const mealsRes = await client.execute({
      sql: "SELECT * FROM meals WHERE user_id = $1 AND date = $2",
      args: [user.id, today],
    });
    const meals = mealsRes.rows;

    const workoutsRes = await client.execute({
      sql: "SELECT * FROM workouts WHERE user_id = $1 AND date = $2",
      args: [user.id, today],
    });
    const workouts = workoutsRes.rows;

    const habitsRes = await client.execute({
      sql: "SELECT * FROM habits WHERE user_id = $1 AND date = $2",
      args: [user.id, today],
    });
    const habits = habitsRes.rows;

    const recentMealsRes = await client.execute({
      sql: "SELECT * FROM meals WHERE user_id = $1 AND date >= $2 ORDER BY date DESC",
      args: [user.id, recentStartStr],
    });
    const recentMeals = recentMealsRes.rows;

    const recentWorkoutsRes = await client.execute({
      sql: "SELECT * FROM workouts WHERE user_id = $1 AND date >= $2 ORDER BY date DESC",
      args: [user.id, recentStartStr],
    });
    const recentWorkouts = recentWorkoutsRes.rows;

    const latestWeightRes = await client.execute({
      sql: `
        SELECT * FROM weight_logs
        WHERE user_id = $1
        ORDER BY date DESC, created_at DESC
        LIMIT 1
      `,
      args: [user.id],
    });
    const latestWeightLog = latestWeightRes.rows[0] || null;

    const foodMeals = meals.filter((meal) => !meal.name?.startsWith("Water:"));
    const todayCaloriesConsumed = foodMeals.reduce((sum, meal) => sum + toNumber(meal.calories), 0);
    const todayProtein = foodMeals.reduce((sum, meal) => sum + toNumber(meal.protein), 0);
    const todayCarbs = foodMeals.reduce((sum, meal) => sum + toNumber(meal.carbs), 0);
    const todayFat = foodMeals.reduce((sum, meal) => sum + toNumber(meal.fat), 0);
    const todayWater = meals.reduce((sum, meal) => sum + waterAmountFromMeal(meal), 0);

    const todayWorkoutsDuration = workouts.reduce((sum, workout) => sum + toNumber(workout.duration_mins), 0);
    const todayCaloriesBurned = workouts.reduce((sum, workout) => sum + toNumber(workout.calories_burned), 0);
    const completedHabits = habits.filter((habit) => habit.is_completed === 1).length;
    const recentFoodCalories = recentMeals
      .filter((meal) => !meal.name?.startsWith("Water:"))
      .reduce((sum, meal) => sum + toNumber(meal.calories), 0);
    const recentTrainingMinutes = recentWorkouts.reduce((sum, workout) => sum + toNumber(workout.duration_mins), 0);

    const msg = message.toLowerCase();
    let reply = "";

    const targetKcal = user.calorie_target || 2000;
    const targetWater = user.water_target || 2500;
    const latestWeight = latestWeightLog?.weight ? toNumber(latestWeightLog.weight) : profile.weight ? toNumber(profile.weight) : user.weight || null;
    const goalText = user.goal === "lose_weight" ? "weight loss" : user.goal === "gain_weight" ? "muscle gain" : "general fitness";

    if (msg.includes("progress") || msg.includes("today") || msg.includes("summary") || msg.includes("analyze")) {
      const kcalPercent = Math.round((todayCaloriesConsumed / targetKcal) * 100);
      const calorieStatus = todayCaloriesConsumed > targetKcal
        ? `You are over your target by ${todayCaloriesConsumed - targetKcal} kcal.`
        : `You have ${targetKcal - todayCaloriesConsumed} kcal remaining for today.`;

      reply = `Here is your Daily Progress Summary for today (${today}):

Nutrition:
- Calories Consumed: ${todayCaloriesConsumed} / ${targetKcal} kcal (${kcalPercent}%)
- Macros: Protein: ${todayProtein}g, Carbs: ${todayCarbs}g, Fat: ${todayFat}g
- Water: ${todayWater} / ${targetWater} ml
- ${calorieStatus}

Activity & Training:
- Workouts completed: ${workouts.length}
- Total Workout Duration: ${todayWorkoutsDuration} mins
- Calories Burned: ${todayCaloriesBurned} kcal
- Habits completed: ${completedHabits} / ${habits.length}
- Latest Weight: ${latestWeight ? `${latestWeight} kg${latestWeightLog ? ` checked on ${latestWeightLog.date}` : " from profile"}` : "No weight logged yet"}

Coach Assessment:
`;
      if (workouts.length === 0) {
        reply += `- You haven't logged any exercises yet today. Try a quick 20-30 min walk or workout to stay active.\n`;
      } else {
        reply += `- Strong work logging your training. You burned ${todayCaloriesBurned} calories and banked ${todayWorkoutsDuration} active minutes.\n`;
      }

      if (user.goal === "lose_weight" && todayCaloriesConsumed < targetKcal && todayCaloriesConsumed > 0) {
        reply += `- You are maintaining a calorie deficit. Keep protein high and keep hydration moving toward ${targetWater} ml.`;
      } else if (user.goal === "gain_weight" && todayCaloriesConsumed < targetKcal) {
        reply += `- To build muscle, you still need ${targetKcal - todayCaloriesConsumed} kcal. A high-protein snack would help.`;
      } else if (todayCaloriesConsumed === 0) {
        reply += `- Log meals today so your macros and calories are useful for coaching.`;
      } else {
        reply += `- Your nutrition is tracked. Keep an eye on protein to support recovery.`;
      }
    } else if (msg.includes("meal") || msg.includes("eat") || msg.includes("food") || msg.includes("nutrition") || msg.includes("diet") || msg.includes("recipe") || msg.includes("protein")) {
      reply = `Here is a custom meal recommendation based on your current context (${latestWeight || profile.weight || user.weight || 70}kg, targeting ${goalText}, ${recentFoodCalories} kcal logged in the last 7 days):

`;
      if (user.goal === "gain_weight" || msg.includes("protein")) {
        reply += `High-Protein Focus Recommendation:
- Option 1 (Breakfast): 3 scrambled eggs, 1 slice of whole-wheat toast, and 100g of Greek yogurt with berries. About 450 kcal and 32g protein.
- Option 2 (Lunch/Dinner): 150g grilled chicken breast, 100g quinoa or brown rice, and roasted broccoli with olive oil. About 550 kcal and 45g protein.
- Snack: Whey protein shake or cottage cheese with almonds. About 250 kcal and 25g protein.

Coach Tip: Distribute protein evenly throughout the day and aim for about 1.6g to 2.2g of protein per kg of bodyweight.`;
      } else if (user.goal === "lose_weight") {
        reply += `Calorie-Deficit / Volume Eating Recommendation:
- Option 1 (Breakfast): Oatmeal with protein powder and chia seeds. About 350 kcal and 25g protein.
- Option 2 (Lunch/Dinner): Baked salmon with a large mixed green salad and lemon-tahini dressing. About 420 kcal and 30g protein.
- Snack: Rice cake with sliced turkey breast or celery sticks with peanut butter. About 150 kcal and 12g protein.

Coach Tip: Lean protein plus fiber-rich vegetables will help you stay full while keeping calories controlled.`;
      } else {
        reply += `Balanced Nutrition Recommendation:
- Breakfast: Avocado toast with two poached eggs. About 400 kcal and 18g protein.
- Lunch/Dinner: Turkey wrap with hummus, spinach, and shredded carrots. About 480 kcal and 28g protein.
- Snack: Apple slices with almond butter. About 200 kcal.

Coach Tip: Balance complex carbs, healthy fats, and lean proteins in each meal to keep energy steady.`;
      }
    } else if (msg.includes("workout") || msg.includes("exercise") || msg.includes("train") || msg.includes("routine") || msg.includes("gym") || msg.includes("cardio") || msg.includes("lift")) {
      reply = `Based on your goal of ${goalText}, activity level ${profile.activity_level || "moderate"}, and ${recentTrainingMinutes} training minutes logged in the last 7 days, here is a recommended routine:

`;
      if (user.goal === "lose_weight" || msg.includes("cardio")) {
        reply += `Fat-Burning HIIT & Cardio Routine:
1. Warm-up: 5 mins dynamic stretches and light jogging.
2. Main Block: 20 mins of 45s work / 15s rest using jumping jacks, bodyweight squats, mountain climbers, and plank holds.
3. Cool-down: 5 mins static stretching.

Coach Tip: Keep the work periods honest and recover fully enough to keep quality high.`;
      } else if (user.goal === "gain_weight" || msg.includes("lift") || msg.includes("strength")) {
        reply += `Muscle Hypertrophy Upper-Body Workout:
1. Warm-up: 5 mins light cardio plus shoulder mobility.
2. Bench press or push-ups: 4 sets of 8-12 reps.
3. Dumbbell row or pull-ups: 4 sets of 8-10 reps.
4. Shoulder press: 3 sets of 10-12 reps.
5. Curls and triceps dips: 3 supersets of 12 reps.

Coach Tip: Track load, reps, or total volume so you can progress gradually.`;
      } else {
        reply += `Balanced Full-Body Conditioning:
1. Warm-up: 5 mins full-body movement.
2. Goblet squats: 3 sets of 12 reps.
3. Push-ups: 3 sets of 10-15 reps.
4. Glute bridges: 3 sets of 15 reps.
5. Plank variations: 3 rounds.

Coach Tip: Consistency beats occasional intensity. Aim for 3-4 solid sessions per week.`;
      }
    } else {
      reply = `Thanks for your message. To give you the best fitness coaching, I look at your daily logs.

Today you have completed ${workouts.length} workouts and logged ${todayCaloriesConsumed} kcal of meals.
Your water log is ${todayWater} ml, habits are ${completedHabits}/${habits.length}, and latest weight is ${latestWeight ? `${latestWeight} kg` : "not logged yet"}.

Ask me about custom meal planning, a specific workout routine, macro tracking, or your progress report.`;
    }

    const cleanReply = stripCoachMarkdown(reply);
    await client.execute({
      sql: "INSERT INTO chat_messages (id, user_id, sender, content) VALUES ($1, $2, 'ai', $3)",
      args: [aiMsgId, user.id, cleanReply],
    });

    revalidatePath("/coach");
    return { success: true };
  } catch (error) {
    console.error("Send chat message error:", error);
    return { error: "Failed to send message" };
  }
}
