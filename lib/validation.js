export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanText(value, maxLength = 200) {
  const text = value?.toString().trim() || "";
  return text.length > maxLength ? text.slice(0, maxLength) : text;
}

export function isValidEmail(email) {
  return EMAIL_REGEX.test(email);
}

export function parseFiniteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function parseInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

export function isInRange(value, min, max) {
  return value !== null && value >= min && value <= max;
}

export function todayDateString() {
  return new Date().toISOString().split("T")[0];
}

export function validateDateString(value, fallback = todayDateString()) {
  const date = value?.toString() || fallback;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (parsed.toISOString().split("T")[0] !== date) return null;

  return date;
}

export function isAllowed(value, allowedValues) {
  return allowedValues.includes(value);
}
