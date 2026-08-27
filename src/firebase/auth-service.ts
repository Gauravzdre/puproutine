import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';

export function firebaseAuthErrorMessage(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'That email or password did not match.';
  }

  if (code === 'auth/email-already-in-use') {
    return 'That email already has a PupRoutine account.';
  }

  if (code === 'auth/weak-password') {
    return 'Use at least 6 characters for the password.';
  }

  if (code === 'auth/invalid-email') {
    return 'Enter a valid email address.';
  }

  if (code === 'auth/requires-recent-login') {
    return 'Sign in again before deleting this account.';
  }

  return 'Firebase could not finish that request. Try again.';
}

export function canRequestPasswordReset(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function signInWithEmail(email: string, password: string, auth?: Auth) {
  const targetAuth = auth ?? (await import('./client')).firebaseAuth;

  return signInWithEmailAndPassword(targetAuth, email.trim(), password);
}

export async function createEmailAccount(
  email: string,
  password: string,
  displayName: string,
  auth?: Auth
) {
  const targetAuth = auth ?? (await import('./client')).firebaseAuth;
  const credential = await createUserWithEmailAndPassword(targetAuth, email.trim(), password);

  if (displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }

  return credential;
}

export async function signOutOfFirebase(auth?: Auth) {
  const targetAuth = auth ?? (await import('./client')).firebaseAuth;

  await signOut(targetAuth);
}

export async function requestPasswordReset(email: string, auth?: Auth) {
  const targetAuth = auth ?? (await import('./client')).firebaseAuth;

  await sendPasswordResetEmail(targetAuth, email.trim());
}

export async function deleteFirebaseAccount(user?: User | null) {
  const targetUser = user ?? (await import('./client')).firebaseAuth.currentUser;

  if (!targetUser) {
    throw { code: 'auth/user-not-found' };
  }

  await deleteUser(targetUser);
}
