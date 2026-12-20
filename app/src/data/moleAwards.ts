import type { FieldValue } from "firebase/firestore";
import { typedCollection } from "./_shared";

/** One per season, so the mole bonus can only be applied once. */
export type MoleAward = { season: number; mole: string; createdAt: FieldValue };

export const moleAwards = typedCollection<MoleAward>("moleAwards");
