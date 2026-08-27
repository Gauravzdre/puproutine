import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  type Firestore,
} from 'firebase/firestore';

import type { RoutineEvent } from '../data/routine';
import { householdPaths } from './firestore-paths';

type RoutineTone = RoutineEvent['tone'];

type EventWriteInput = {
  householdId: string;
  dogId: string;
  actorUid: string;
  actorName?: string | null;
  event: RoutineEvent;
  nowMs?: number;
};

export type CloudRoutineEvent = {
  event: RoutineEvent;
  createdAtMs: number;
};

export function buildEventWrite({ householdId, dogId, actorUid, actorName, event, nowMs = Date.now() }: EventWriteInput) {
  const paths = householdPaths(householdId, dogId);

  return {
    path: `${paths.events}/${event.id}`,
    data: {
      actorName: actorName || null,
      actorUid,
      createdAtMs: nowMs,
      icon: event.icon,
      id: event.id,
      source: 'puproutine-app',
      timeLabel: event.time,
      title: event.title,
      tone: event.tone,
    },
  };
}

export function routineEventFromCloudData(data: Record<string, unknown>): RoutineEvent | null {
  const id = typeof data.id === 'string' ? data.id : null;
  const title = typeof data.title === 'string' ? data.title : null;
  const time = typeof data.timeLabel === 'string' ? data.timeLabel : 'Now';
  const icon = typeof data.icon === 'string' ? data.icon : null;
  const tone = isRoutineTone(data.tone) ? data.tone : null;

  if (!id || !title || !icon || !tone) return null;

  return {
    id,
    icon: icon as RoutineEvent['icon'],
    time,
    title,
    tone,
  };
}

export function mergeRoutineEvents({
  cloudEvents,
  localEvents,
}: {
  cloudEvents: CloudRoutineEvent[];
  localEvents: RoutineEvent[];
}) {
  const seen = new Set<string>();
  const orderedCloud = [...cloudEvents].sort((a, b) => b.createdAtMs - a.createdAtMs).map((item) => item.event);
  const merged: RoutineEvent[] = [];

  for (const event of [...orderedCloud, ...localEvents]) {
    if (seen.has(event.id)) continue;

    seen.add(event.id);
    merged.push(event);
  }

  return merged;
}

export function unsyncedLocalEvents({
  cloudEvents,
  localEvents,
}: {
  cloudEvents: CloudRoutineEvent[];
  localEvents: RoutineEvent[];
}) {
  const cloudIds = new Set(cloudEvents.map((item) => item.event.id));

  return localEvents.filter((event) => !cloudIds.has(event.id));
}

export async function syncRoutineEvent(input: EventWriteInput, db?: Firestore) {
  const targetDb = db ?? (await import('./client')).firestore;
  const write = buildEventWrite(input);

  await setDoc(doc(targetDb, write.path), write.data, { merge: true });

  return write;
}

export async function subscribeToRoutineEvents(
  {
    dogId,
    householdId,
    onChange,
    onError,
  }: {
    dogId: string;
    householdId: string;
    onChange: (events: CloudRoutineEvent[]) => void;
    onError: (error: Error) => void;
  },
  db?: Firestore
) {
  const targetDb = db ?? (await import('./client')).firestore;
  const paths = householdPaths(householdId, dogId);
  const eventsQuery = query(collection(targetDb, paths.events), orderBy('createdAtMs', 'desc'), limit(50));

  return onSnapshot(
    eventsQuery,
    (snapshot) => {
      const events: CloudRoutineEvent[] = [];

      snapshot.forEach((eventDoc) => {
        const data = eventDoc.data();
        const event = routineEventFromCloudData(data);
        const createdAtMs = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0;

        if (event) {
          events.push({ event, createdAtMs });
        }
      });

      onChange(events);
    },
    (error) => onError(error)
  );
}

function isRoutineTone(value: unknown): value is RoutineTone {
  return value === 'primary' || value === 'blue' || value === 'orange' || value === 'red';
}
