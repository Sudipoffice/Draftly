import { User } from "@/models/User";

import { connectToDatabase } from "./connect";

export const DEMO_USERS = [
  { name: "Sudip", email: "sudip@example.com" },
  { name: "Alex", email: "alex@example.com" },
  { name: "Sarah", email: "sarah@example.com" },
] as const;

let seedPromise: Promise<void> | null = null;

async function seedUsers(): Promise<void> {
  await connectToDatabase();

  await User.bulkWrite(
    DEMO_USERS.map((user) => ({
      updateOne: {
        filter: { email: user.email },
        update: {
          $setOnInsert: {
            name: user.name,
            email: user.email,
            createdAt: new Date(),
          },
        },
        upsert: true,
      },
    })),
  );
}

/**
 * Seeds the three demo accounts once per server process. Safe to call
 * repeatedly; concurrent callers share a single in-flight promise.
 */
export function ensureDemoUsersSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedUsers().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }

  return seedPromise;
}
