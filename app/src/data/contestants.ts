import { typedCollection } from "./_shared";

export type ContestantData = { name: string; season: number };
export type Contestant = ContestantData & { id: string };

export const contestants = typedCollection<ContestantData>("contestants");
