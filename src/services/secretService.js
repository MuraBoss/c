import { db } from './firebase';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

// In-memory session storage for tracking triggered secrets
const triggeredSecrets = new Set();

/**
 * Logs a secret unlock event in Firestore
 * @param {string} userId - The ID of the user who unlocked the secret
 * @param {string} secretId - The ID of the secret that was unlocked
 * @param {object} metadata - Additional metadata about the secret unlock
 * @returns {Promise<void>}
 */
export const unlockSecret = async (userId, secretId, metadata = {}) => {
  try {
    const secretRef = doc(db, 'users', userId, 'secretsUnlocked', secretId);
    
    await setDoc(secretRef, {
      ...metadata,
      secretId,
      timestamp: serverTimestamp(),
      unlockedAt: new Date().toISOString()
    }, { merge: true });
    
    // Mark as triggered in current session
    const sessionKey = `${userId}_${secretId}`;
    triggeredSecrets.add(sessionKey);
    
    return true;
  } catch (error) {
    console.error('Error unlocking secret:', error);
    return false;
  }
};

/**
 * Checks if a secret has been triggered in the current session
 * @param {string} userId - The user ID
 * @param {string} secretId - The secret ID to check
 * @returns {boolean} True if the secret has been triggered in this session
 */
export const isSecretTriggered = (userId, secretId) => {
  return triggeredSecrets.has(`${userId}_${secretId}`);
};

/**
 * Checks if a secret has been unlocked before (persistent check)
 * @param {string} userId - The user ID
 * @param {string} secretId - The secret ID to check
 * @returns {Promise<boolean>} True if the secret has been unlocked before
 */
export const isSecretUnlocked = async (userId, secretId) => {
  try {
    const secretRef = doc(db, 'users', userId, 'secretsUnlocked', secretId);
    const docSnap = await getDoc(secretRef);
    return docSnap.exists();
  } catch (error) {
    console.error('Error checking secret status:', error);
    return false;
  }
};

/**
 * Reset session secrets (useful for testing)
 */
export const resetSessionSecrets = () => {
  triggeredSecrets.clear();
};
