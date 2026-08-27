import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';

import {
  canRequestPasswordReset,
  createEmailAccount,
  deleteFirebaseAccount,
  firebaseAuthErrorMessage,
  requestPasswordReset,
  signInWithEmail,
  signOutOfFirebase,
} from '../firebase/auth-service';
import { firebaseAuth } from '../firebase/client';
import { ensureDefaultHousehold } from '../firebase/household-service';

type CloudSession = {
  status: 'loading' | 'signed-out' | 'signed-in';
  user: User | null;
  householdId: string | null;
  dogId: string | null;
  busy: boolean;
  message: string;
};

export function useFirebaseSession() {
  const [session, setSession] = useState<CloudSession>({
    status: 'loading',
    user: null,
    householdId: null,
    dogId: null,
    busy: false,
    message: 'Checking cloud sync...',
  });

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      if (!active) return;

      if (!user) {
        setSession({
          status: 'signed-out',
          user: null,
          householdId: null,
          dogId: null,
          busy: false,
          message: 'Sign in to sync Bruno with your household.',
        });
        return;
      }

      setSession((current) => ({
        ...current,
        status: 'signed-in',
        user,
        busy: true,
        message: 'Preparing your shared household...',
      }));

      try {
        const household = await ensureDefaultHousehold(user);

        if (!active) return;

        setSession({
          status: 'signed-in',
          user,
          householdId: household.householdId,
          dogId: household.dogId,
          busy: false,
          message: 'Cloud sync is on for this household.',
        });
      } catch (error) {
        if (!active) return;

        setSession({
          status: 'signed-in',
          user,
          householdId: null,
          dogId: null,
          busy: false,
          message: firebaseAuthErrorMessage(error),
        });
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setSession((current) => ({ ...current, busy: true, message: 'Signing in...' }));

    try {
      await signInWithEmail(email, password);
    } catch (error) {
      setSession((current) => ({
        ...current,
        busy: false,
        message: firebaseAuthErrorMessage(error),
      }));
    }
  }, []);

  const createAccount = useCallback(async (email: string, password: string, displayName: string) => {
    setSession((current) => ({ ...current, busy: true, message: 'Creating account...' }));

    try {
      await createEmailAccount(email, password, displayName);
    } catch (error) {
      setSession((current) => ({
        ...current,
        busy: false,
        message: firebaseAuthErrorMessage(error),
      }));
    }
  }, []);

  const signOut = useCallback(async () => {
    setSession((current) => ({ ...current, busy: true, message: 'Signing out...' }));

    try {
      await signOutOfFirebase();
    } catch (error) {
      setSession((current) => ({
        ...current,
        busy: false,
        message: firebaseAuthErrorMessage(error),
      }));
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!canRequestPasswordReset(email)) {
      setSession((current) => ({
        ...current,
        message: 'Enter your email before requesting a reset link.',
      }));
      return;
    }

    setSession((current) => ({ ...current, busy: true, message: 'Sending reset link...' }));

    try {
      await requestPasswordReset(email);
      setSession((current) => ({
        ...current,
        busy: false,
        message: 'Password reset link sent.',
      }));
    } catch (error) {
      setSession((current) => ({
        ...current,
        busy: false,
        message: firebaseAuthErrorMessage(error),
      }));
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    setSession((current) => ({ ...current, busy: true, message: 'Deleting account...' }));

    try {
      await deleteFirebaseAccount(firebaseAuth.currentUser);
    } catch (error) {
      setSession((current) => ({
        ...current,
        busy: false,
        message: firebaseAuthErrorMessage(error),
      }));
    }
  }, []);

  return {
    ...session,
    createAccount,
    deleteAccount,
    resetPassword,
    signIn,
    signOut,
  };
}
