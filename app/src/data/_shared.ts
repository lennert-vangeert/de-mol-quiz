import {
  collection,
  doc,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
  type FirestoreDataConverter,
} from "firebase/firestore";
import { db } from "@global/firebase/config";

/** Passthrough converter, used to get typed references. */
export const converter = <T>(): FirestoreDataConverter<T> => ({
  toFirestore: (data) => data as DocumentData,
  fromFirestore: (snap) => snap.data() as T,
});

export const typedCollection = <T>(name: string) => {
  const typed = converter<T>();
  return {
    col: (): CollectionReference<T> => collection(db, name).withConverter(typed),
    ref: (id: string): DocumentReference<T> =>
      doc(db, name, id).withConverter(typed),
  };
};
