import { useEffect, useState } from 'react';

import { subscribeToRoutineEvents, type CloudRoutineEvent } from '../firebase/event-sync';

type CloudEventsState = {
  events: CloudRoutineEvent[];
  status: 'idle' | 'listening' | 'error';
  message: string;
};

export function useCloudEvents(householdId: string | null, dogId: string | null) {
  const [state, setState] = useState<CloudEventsState>({
    events: [],
    status: 'idle',
    message: 'Cloud timeline is off.',
  });

  useEffect(() => {
    let unsubscribe: null | (() => void) = null;
    let cancelled = false;

    if (!householdId || !dogId) {
      setState({
        events: [],
        status: 'idle',
        message: 'Sign in to see the shared timeline.',
      });
      return undefined;
    }

    setState((current) => ({
      ...current,
      status: 'listening',
      message: 'Listening for household updates...',
    }));

    void subscribeToRoutineEvents({
      dogId,
      householdId,
      onChange: (events) => {
        if (cancelled) return;

        setState({
          events,
          status: 'listening',
          message: events.length > 0 ? 'Shared timeline is live.' : 'Shared timeline is ready.',
        });
      },
      onError: () => {
        if (cancelled) return;

        setState((current) => ({
          ...current,
          status: 'error',
          message: 'Cloud timeline could not load. Check Firestore rules and connection.',
        }));
      },
    }).then((nextUnsubscribe) => {
      if (cancelled) {
        nextUnsubscribe();
        return;
      }

      unsubscribe = nextUnsubscribe;
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [dogId, householdId]);

  return state;
}
