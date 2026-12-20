import { typedCollection } from "./_shared";

export type AppConfig = {
  week: number;
  season: number;
  showWinner: boolean;
  isClosed: boolean;
};

export const config = typedCollection<AppConfig>("config");
export const CONFIG_ID = "current";
