import { Types } from "mongoose";

import { User } from "@/models/User";
import type { PublicUser } from "@/types";

import { connectToDatabase } from "../db/connect";
import { DEMO_USERS, ensureDemoUsersSeeded } from "../db/seed";

export async function listDemoUsers(): Promise<PublicUser[]> {
  await ensureDemoUsersSeeded();
  await connectToDatabase();

  const users = await User.find({
    email: { $in: DEMO_USERS.map((user) => user.email) },
  })
    .sort({ name: 1 })
    .lean();

  return users.map((user) => ({
    id: String(user._id),
    name: user.name,
    email: user.email,
  }));
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }

  await connectToDatabase();
  const user = await User.findById(id).lean();

  if (!user) {
    return null;
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
  };
}
