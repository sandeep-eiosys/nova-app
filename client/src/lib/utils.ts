import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const quotes: string[] = [
  "Every task completed is a step closer to excellence.",
  "Together, we turn plans into progress.",
  "Small actions, big results—let’s keep moving forward.",
  "Collaboration is the engine, success is the destination.",
  "Your effort today builds tomorrow’s success.",
  "One team, one mission, one success.",
  "Great projects are built one focused task at a time.",
  "Progress over perfection—keep moving.",
  "Every contribution counts, and yours matters.",
  "Let’s turn challenges into achievements.",
  "Consistency beats intensity—show up every day.",
  "Ideas are easy; execution makes the difference.",
  "A project is a promise—we deliver on ours.",
  "Your focus today creates freedom tomorrow.",
  "Excellence is not an act, it’s a habit.",
  "Alone we can do so little; together we can do so much.",
  "Success is built on discipline, not motivation alone.",
  "Clear goals, steady effort, lasting results.",
  "Momentum is magic—let’s keep it alive.",
  "Deadlines don’t limit us, they sharpen us.",
  "Success is a series of small wins stacked together.",
  "Work smart, stay humble, deliver consistently.",
  "Every line of code is a step toward impact.",
  "Projects succeed when teams move as one.",
  "Our strength lies in turning plans into outcomes.",
  "Done is better than perfect when progress matters.",
  "Teamwork divides the task and multiplies the success.",
  "Big goals are reached through small, steady steps.",
  "Success isn’t final; improvement never ends.",
  "The best way to predict the future is to build it.",
];

// Simple hash function (string → number)
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // force to 32bit integer
  }
  return Math.abs(hash);
}

export function getQuoteForCurrentHour(
  quotesList: string[] = quotes,
): string {
  const now = new Date();

  // Divide current minutes into 30-min intervals → 0 or 1
  const halfHourSlot = Math.floor(now.getMinutes() / 30);

  // Include date + hour + half-hour slot in seed
  const seed = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${halfHourSlot}`;

  const index = hashString(seed) % quotesList.length;
  return quotesList[index];
}
