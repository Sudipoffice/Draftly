import { Types } from "mongoose";

import { User } from "@/models/User";
import type { PublicUser } from "@/types";

import { connectToDatabase } from "../db/connect";
import { getSessionUserId } from "./session";

export async function getCurrentUser(): Promise<PublicUser | null> {
  const userId = await getSessionUserId();

  if (!userId || !Types.ObjectId.isValid(userId)) {
    return null;
  }

  await connectToDatabase();

  const user = await User.findById(userId).lean();

  if (!user) {
    return null;
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
  };
}
