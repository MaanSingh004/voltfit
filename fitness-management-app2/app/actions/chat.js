"use server";

import client from "@/lib/db";
import { getSessionUser } from "./auth";
import { webcrypto } from "crypto";
import { revalidatePath } from "next/cache";

export async function getChatHistory() {
  const user = await getSessionUser();
  if (!user) return [];

  try {
    const res = await client.execute({
      sql: "SELECT * FROM chat_messages WHERE user_id = ? ORDER BY created_at ASC",
      args: [user.id],
    });

    // If chat is empty, insert a welcome message
    if (res.rows.length === 0) {
      const welcomeId = webcrypto.randomUUID();
      const welcomeText = `Hello ${user.name}! I am your Antigravity AI Coach. I have analyzed your profile: your goal is to **${user.goal === "lose_weight" ? "lose weight" : user.goal === "gain_weight" ? "build muscle" : "maintain fitness"}** and your daily target is **${user.calorie_target} kcal**.

I can help you analyze your nutrition, plan your workouts, or review your progress. Try asking me:
- *How is my progress today?*
- *Give me a meal recommendation based on my goals.*
- *How can I optimize my workout?*`;

      await client.execute({
        sql: "INSERT INTO chat_messages (id, user_id, sender, content) VALUES (?, ?, ?, ?)",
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

  if (!content || content.trim() === "") {
    return { error: "Message content is required" };
  }

  const userMsgId = webcrypto.randomUUID();
  const aiMsgId = webcrypto.randomUUID();
  const today = new Date().toISOString().split("T")[0];

  try {
    // 1. Save user message
    await client.execute({
      sql: "INSERT INTO chat_messages (id, user_id, sender, content) VALUES (?, ?, 'user', ?)",
      args: [userMsgId, user.id, content],
    });

    // 2. Fetch context (profile, today's meals, today's workouts)
    const profileRes = await client.execute({
      sql: "SELECT * FROM profiles WHERE user_id = ?",
      args: [user.id],
    });
    const profile = profileRes.rows[0] || {};

    const mealsRes = await client.execute({
      sql: "SELECT * FROM meals WHERE user_id = ? AND date = ?",
      args: [user.id, today],
    });
    const meals = mealsRes.rows;

    const workoutsRes = await client.execute({
      sql: "SELECT * FROM workouts WHERE user_id = ? AND date = ?",
      args: [user.id, today],
    });
    const workouts = workoutsRes.rows;

    // Aggregate today's stats
    const todayCaloriesConsumed = meals.reduce((sum, m) => sum + m.calories, 0);
    const todayProtein = meals.reduce((sum, m) => sum + m.protein, 0);
    const todayCarbs = meals.reduce((sum, m) => sum + m.carbs, 0);
    const todayFat = meals.reduce((sum, m) => sum + m.fat, 0);

    const todayWorkoutsDuration = workouts.reduce((sum, w) => sum + w.duration_mins, 0);
    const todayCaloriesBurned = workouts.reduce((sum, w) => sum + w.calories_burned, 0);

    // 3. Generate response text based on message content
    const msg = content.toLowerCase();
    let reply = "";

    const targetKcal = user.calorie_target || 2000;
    const targetWater = user.water_target || 2500;
    const goalText = user.goal === "lose_weight" ? "weight loss" : user.goal === "gain_weight" ? "muscle gain" : "general fitness";

    if (msg.includes("progress") || msg.includes("today") || msg.includes("summary") || msg.includes("analyze")) {
      const kcalPercent = Math.round((todayCaloriesConsumed / targetKcal) * 100);
      const calorieStatus = todayCaloriesConsumed > targetKcal
        ? `You are over your target by **${todayCaloriesConsumed - targetKcal} kcal**.`
        : `You have **${targetKcal - todayCaloriesConsumed} kcal** remaining for today.`;

      reply = `Here is your **Daily Progress Summary** for today (${today}):

**Nutrition**:
- Calories Consumed: **${todayCaloriesConsumed} / ${targetKcal} kcal** (${kcalPercent}%)
- Macros: Protein: **${todayProtein}g**, Carbs: **${todayCarbs}g**, Fat: **${todayFat}g**
- ${calorieStatus}

**Activity & Training**:
- Workouts completed: **${workouts.length}**
- Total Workout Duration: **${todayWorkoutsDuration} mins**
- Calories Burned: **${todayCaloriesBurned} kcal**

**Coach Assessment**:
`;
      if (workouts.length === 0) {
        reply += `• You haven't logged any exercises yet today. Try to fit in a quick 20-30 min walk or workout to stay active!\n`;
      } else {
        reply += `• Awesome job logging your workout! You burned ${todayCaloriesBurned} calories which boosts your metabolic rate.\n`;
      }

      if (user.goal === "lose_weight" && todayCaloriesConsumed < targetKcal && todayCaloriesConsumed > 0) {
        reply += `• You are doing great maintaining a calorie deficit. Keep hydrated!`;
      } else if (user.goal === "gain_weight" && todayCaloriesConsumed < targetKcal) {
        reply += `• To build muscle, make sure you hit your calorie surplus. You still need ${targetKcal - todayCaloriesConsumed} kcal. Try a high-protein snack!`;
      } else if (todayCaloriesConsumed === 0) {
        reply += `• Remember to log your meals today so we can keep an eye on your macronutrients!`;
      } else {
        reply += `• Your nutritional intake is tracked. Pay attention to your protein ratio to support muscle recovery.`;
      }
    }
    else if (msg.includes("meal") || msg.includes("eat") || msg.includes("food") || msg.includes("nutrition") || msg.includes("diet") || msg.includes("recipe") || msg.includes("protein")) {
      reply = `Here is a custom meal recommendation based on your profile (**${profile.weight || 70}kg** targetting **${goalText}**):

`;
      if (user.goal === "gain_weight" || msg.includes("protein")) {
        reply += `**High-Protein Focus Recommendation**:
- **Option 1 (Breakfast)**: 3 Scrambled eggs, 1 slice of whole-wheat toast, and 100g of Greek yogurt with berries. *(~450 kcal, 32g Protein)*
- **Option 2 (Lunch/Dinner)**: 150g Grilled chicken breast, 100g Quinoa or Brown rice, and roasted broccoli with olive oil. *(~550 kcal, 45g Protein)*
- **Snack**: Whey protein shake or a handful of almonds with cottage cheese. *(~250 kcal, 25g Protein)*

*Coach Tip*: To maximize protein synthesis, distribute your protein intake evenly throughout the day, aiming for about 1.6g to 2.2g of protein per kg of bodyweight.`;
      } else if (user.goal === "lose_weight") {
        reply += `**Calorie-Deficit / Volume Eating Recommendation**:
- **Option 1 (Breakfast)**: Oatmeal cooked with water or almond milk, topped with a scoop of protein powder and chia seeds. *(~350 kcal, 25g Protein)*
- **Option 2 (Lunch/Dinner)**: Baked Salmon fillet (120g) served with a large mixed green salad (spinach, cucumber, tomatoes) and lemon-tahini dressing. *(~420 kcal, 30g Protein)*
- **Snack**: Celery sticks with peanut butter or a light rice cake with sliced turkey breast. *(~150 kcal, 12g Protein)*

*Coach Tip*: Focus on fiber-rich vegetables and lean protein sources to feel full and satisfied while keeping calories in check.`;
      } else {
        reply += `**Balanced Nutrition Recommendation**:
- **Breakfast**: Avocado toast with two poached eggs and a sprinkle of chili flakes. *(~400 kcal, 18g Protein)*
- **Lunch/Dinner**: Turkey wrap with a whole-wheat tortilla, hummus, spinach, and shredded carrots. *(~480 kcal, 28g Protein)*
- **Snack**: Apple slices with almond butter. *(~200 kcal, 4g Protein)*

*Coach Tip*: Balance complex carbs, healthy fats, and lean proteins in every meal to keep your energy levels steady throughout the day.`;
      }
    }
    else if (msg.includes("workout") || msg.includes("exercise") || msg.includes("train") || msg.includes("routine") || msg.includes("gym") || msg.includes("cardio") || msg.includes("lift")) {
      reply = `Based on your goal of **${goalText}** and activity level **${profile.activity_level || "moderate"}**, here is a recommended routine:

`;
      if (user.goal === "lose_weight" || msg.includes("cardio")) {
        reply += `**Fat-Burning HIIT & Cardio Routine**:
1. **Warm-up**: 5 mins dynamic stretches (arm circles, leg swings, light jogging).
2. **Main Block (HIIT - 20 mins)**:
   - 45s Jumping Jacks or High Knees / 15s rest
   - 45s Bodyweight Squats / 15s rest
   - 45s Mountain Climbers / 15s rest
   - 45s Plank hold / 15s rest
   *(Repeat for 4 rounds total)*
3. **Cool-down**: 5 mins static stretching.

*Coach Tip*: Keep the intensity high during the work periods. This boosts EPOC (excess post-exercise oxygen consumption), helping you burn calories even after you stop!`;
      } else if (user.goal === "gain_weight" || msg.includes("lift") || msg.includes("strength")) {
        reply += `**Muscle Hypertrophy Upper-Body Workout**:
1. **Warm-up**: 5 mins light cardio + arm circles.
2. **Exercises**:
   - **Push-ups or Bench Press**: 4 sets of 8-12 reps
   - **Dumbbell Row or Pull-ups**: 4 sets of 8-10 reps
   - **Overhead Shoulder Press**: 3 sets of 10-12 reps
   - **Bicep Curls into Tricep Dips**: 3 supersets of 12 reps
3. **Cool-down**: Chest and shoulder stretches.

*Coach Tip*: Focus on progressive overload. Try to slowly increase either the weight or number of repetitions each week to keep stimulating muscle growth.`;
      } else {
        reply += `**Balanced Full-Body Conditioning**:
1. **Warm-up**: 5 mins full body movement.
2. **Exercises**:
   - **Goblet Squats**: 3 sets of 12 reps
   - **Push-ups**: 3 sets of 10-15 reps
   - **Lying Glute Bridges**: 3 sets of 15 reps
   - **Plank to Downward Dog**: 3 sets of 10 reps
3. **Cool-down**: Deep breathing and full body stretch.

*Coach Tip*: Consistency beats intensity. Aim for 3-4 sessions per week of moderate activity to build a healthy, resilient body.`;
      }
    }
    else {
      reply = `Thanks for your message! To give you the best fitness coaching, I look at your daily logs. 

Currently, you've completed **${workouts.length} workouts** today and logged **${todayCaloriesConsumed} kcal** of meals. 

If you have questions about custom meal planning, designing a specific workout routine, tracking your macros, or keeping up with your habits checklist, feel free to ask me! For example:
- *"What should I eat to get more protein?"*
- *"Can you design a 30-minute home workout?"*
- *"Show me my progress report."*`;
    }

    // 4. Save AI reply
    await client.execute({
      sql: "INSERT INTO chat_messages (id, user_id, sender, content) VALUES (?, ?, 'ai', ?)",
      args: [aiMsgId, user.id, reply],
    });

    revalidatePath("/coach");
    return { success: true };
  } catch (error) {
    console.error("Send chat message error:", error);
    return { error: "Failed to send message" };
  }
}
