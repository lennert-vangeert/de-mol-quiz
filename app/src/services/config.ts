import {
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { config, CONFIG_ID, type AppConfig } from "@data/config";

const DEFAULT_CONFIG: AppConfig = {
  week: 0,
  season: 1,
  showWinner: false,
  isClosed: false,
};

export const getConfig = async (): Promise<AppConfig> => {
  const snap = await getDoc(config.ref(CONFIG_ID));
  return snap.data() ?? DEFAULT_CONFIG;
};

export const subscribeConfig = (
  cb: (value: AppConfig) => void
): Unsubscribe =>
  onSnapshot(config.ref(CONFIG_ID), (snap) =>
    cb(snap.data() ?? DEFAULT_CONFIG)
  );

export const updateConfig = async (data: AppConfig): Promise<void> => {
  await setDoc(config.ref(CONFIG_ID), data);
};
