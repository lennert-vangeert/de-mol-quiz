import {
  addDoc,
  deleteDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { contestants, type Contestant } from "@data/contestants";
import { getConfig } from "./config";

/** Contestants of the active season, by name. */
export const getContestants = async (): Promise<Contestant[]> => {
  const { season } = await getConfig();
  const snap = await getDocs(
    query(contestants.col(), where("season", "==", season))
  );
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const createContestant = async (name: string): Promise<Contestant> => {
  const { season } = await getConfig();
  const data = { name: name.trim(), season };
  const ref = await addDoc(contestants.col(), data);
  return { id: ref.id, ...data };
};

export const updateContestant = async (
  contestant: Contestant,
  name: string
): Promise<Contestant> => {
  await updateDoc(contestants.ref(contestant.id), { name: name.trim() });
  return { ...contestant, name: name.trim() };
};

export const deleteContestant = async (id: string): Promise<void> => {
  await deleteDoc(contestants.ref(id));
};
