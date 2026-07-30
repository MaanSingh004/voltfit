import pg from "pg";

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to connect VoltFit to PostgreSQL.");
}

function isLocalDatabase(url) {
  try {
    const parsedUrl = new URL(url);
    return ["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname);
  } catch {
    return false;
  }
}

function getSslConfig(url) {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.searchParams.get("sslmode") === "disable") return false;
  } catch {
    return false;
  }

  return isLocalDatabase(url) ? false : { rejectUnauthorized: false };
}

const globalForPg = globalThis;

const pool =
  globalForPg.voltfitPgPool ||
  new Pool({
    connectionString,
    ssl: getSslConfig(connectionString),
    max: process.env.NODE_ENV === "production" ? 3 : 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.voltfitPgPool = pool;
}

export async function execute(query) {
  const sql = typeof query === "string" ? query : query.sql;
  const args = typeof query === "string" ? [] : query.args || [];
  const result = await pool.query(sql, args);

  return {
    rows: result.rows,
    rowCount: result.rowCount,
  };
}

export async function initDb() {
  const statements = [
    `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        onboarding_completed INTEGER NOT NULL DEFAULT 0,
        weight_target NUMERIC,
        calorie_target INTEGER,
        water_target INTEGER,
        sleep_target NUMERIC NOT NULL DEFAULT 8,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at BIGINT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS profiles (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        gender TEXT,
        age INTEGER,
        height NUMERIC,
        weight NUMERIC,
        activity_level TEXT,
        goal TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS workouts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        duration_mins INTEGER NOT NULL,
        calories_burned INTEGER NOT NULL,
        intensity TEXT NOT NULL,
        notes TEXT,
        date TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS meals (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        name TEXT NOT NULL,
        calories INTEGER NOT NULL,
        protein NUMERIC NOT NULL,
        carbs NUMERIC NOT NULL,
        fat NUMERIC NOT NULL,
        date TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS habits (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0,
        date TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS water_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount_ml INTEGER NOT NULL,
        date TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        sender TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS weight_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        weight NUMERIC NOT NULL,
        date TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
    "CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)",
    "CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at)",
    "CREATE INDEX IF NOT EXISTS idx_meals_user_date ON meals(user_id, date)",
    "CREATE INDEX IF NOT EXISTS idx_workouts_user_date ON workouts(user_id, date)",
    "CREATE INDEX IF NOT EXISTS idx_habits_user_date ON habits(user_id, date)",
    "CREATE INDEX IF NOT EXISTS idx_water_logs_user_date ON water_logs(user_id, date)",
    "CREATE INDEX IF NOT EXISTS idx_chat_messages_user_created ON chat_messages(user_id, created_at)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_weight_logs_user_date ON weight_logs(user_id, date)",
  ];

  for (const statement of statements) {
    await pool.query(statement);
  }
}

const client = {
  execute,
  pool,
};

export default client;
