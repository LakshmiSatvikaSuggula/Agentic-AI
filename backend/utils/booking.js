import mongoose from "mongoose";
import Interview from "../models/Interview.js";
import { checkSlotConflicts } from "./scheduler.js";

// One booking at a time, even across server instances (unique _id acts as a lock).
export async function withBookingLock(work) {
  const locks = mongoose.connection.collection("locks");
  await locks.deleteOne({ _id: "booking", at: { $lt: new Date(Date.now() - 30000) } });
  try {
    await locks.insertOne({ _id: "booking", at: new Date() });
  } catch (error) {
    if (error.code !== 11000) throw error;
    throw Object.assign(new Error("Another booking is in progress. Try again."), { status: 409 });
  }
  try {
    return await work();
  } finally {
    await locks.deleteOne({ _id: "booking" });
  }
}

export async function bookSlot(slot) {
  const { hasConflict, conflicts } = checkSlotConflicts(await Interview.find(), slot);
  if (hasConflict) throw Object.assign(new Error("Scheduling conflict detected"), { status: 409, conflicts });
  return Interview.create(slot);
}