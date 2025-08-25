/**
 * Cooldown management utility
 */

class CooldownManager {
  constructor() {
    this.cooldowns = new Map();
  }

  /**
   * Check if an action is on cooldown
   * @param {string} actionId - The ID of the action to check
   * @returns {boolean} - True if the action is on cooldown
   */
  isOnCooldown(actionId) {
    const cooldown = this.cooldowns.get(actionId);
    if (!cooldown) return false;
    return cooldown > Date.now();
  }

  /**
   * Get remaining cooldown time in milliseconds
   * @param {string} actionId - The ID of the action to check
   * @returns {number} - Remaining cooldown time in ms, or 0 if not on cooldown
   */
  getRemainingCooldown(actionId) {
    const cooldown = this.cooldowns.get(actionId);
    if (!cooldown) return 0;
    return Math.max(0, cooldown - Date.now());
  }

  /**
   * Set a cooldown for an action
   * @param {string} actionId - The ID of the action to set cooldown for
   * @param {number} durationMs - Cooldown duration in milliseconds
   */
  setCooldown(actionId, durationMs) {
    this.cooldowns.set(actionId, Date.now() + durationMs);
  }

  /**
   * Clear a cooldown
   * @param {string} actionId - The ID of the action to clear cooldown for
   */
  clearCooldown(actionId) {
    this.cooldowns.delete(actionId);
  }

  /**
   * Clear all cooldowns
   */
  clearAllCooldowns() {
    this.cooldowns.clear();
  }
}

// Create a singleton instance
export const cooldownManager = new CooldownManager();

/**
 * React hook for managing cooldowns
 * @param {string} actionId - The ID of the action to manage cooldown for
 * @returns {[boolean, (durationMs: number) => void, () => void]} - [isOnCooldown, setCooldown, clearCooldown]
 */
export const useCooldown = (actionId) => {
  const isOnCooldown = cooldownManager.isOnCooldown(actionId);
  const remaining = cooldownManager.getRemainingCooldown(actionId);
  
  const setCooldown = (durationMs) => {
    cooldownManager.setCooldown(actionId, durationMs);
  };
  
  const clearCooldown = () => {
    cooldownManager.clearCooldown(actionId);
  };
  
  return [isOnCooldown, setCooldown, clearCooldown, remaining];
};
