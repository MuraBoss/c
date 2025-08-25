/**
 * XP and Leveling Utilities
 * Provides helper functions for XP calculations and level progress
 */

// XP required for each level (exponential growth formula: 100 * level^1.5)
const calculateXPForLevel = (level) => Math.floor(100 * Math.pow(level, 1.5));

// Pre-calculate first 100 levels for quick lookup
const XP_LEVELS = Array.from({ length: 100 }, (_, i) => 
  i === 0 ? 0 : calculateXPForLevel(i)
);

/**
 * Calculate level and progress based on XP
 * @param {number} xp - Current XP amount
 * @returns {Object} Level and progress information
 */
export const getLevelProgress = (xp) => {
  if (xp < 0) xp = 0;
  
  let level = 1;
  let xpToNextLevel = XP_LEVELS[1] || 100;
  
  // Find the highest level where xp >= level's required xp
  for (let i = 1; i < XP_LEVELS.length; i++) {
    if (xp >= XP_LEVELS[i]) {
      level = i + 1;
      xpToNextLevel = XP_LEVELS[i + 1] || Math.floor(XP_LEVELS[i] * 1.5);
    } else {
      xpToNextLevel = XP_LEVELS[i];
      break;
    }
  }
  
  const xpForCurrentLevel = level > 1 ? XP_LEVELS[level - 1] : 0;
  const xpNeededForNextLevel = xpToNextLevel - xpForCurrentLevel;
  const xpInCurrentLevel = xp - xpForCurrentLevel;
  
  return {
    level,
    xpToNextLevel,
    xpForCurrentLevel,
    xpNeededForNextLevel,
    xpInCurrentLevel,
    progress: Math.min(100, Math.round((xpInCurrentLevel / xpNeededForNextLevel) * 100))
  };
};

/**
 * Format XP number with K/M/B suffixes
 * @param {number} xp - XP amount
 * @returns {string} Formatted XP string
 */
export const formatXP = (xp) => {
  if (xp >= 1000000000) {
    return `${(xp / 1000000000).toFixed(1)}B`;
  }
  if (xp >= 1000000) {
    return `${(xp / 1000000).toFixed(1)}M`;
  }
  if (xp >= 1000) {
    return `${(xp / 1000).toFixed(1)}K`;
  }
  return xp.toString();
};

/**
 * Get the XP required to reach a specific level
 * @param {number} targetLevel - The target level
 * @returns {number} XP required to reach the target level
 */
export const getXPForLevel = (targetLevel) => {
  if (targetLevel <= 1) return 0;
  if (targetLevel - 1 < XP_LEVELS.length) {
    return XP_LEVELS[targetLevel - 1];
  }
  return calculateXPForLevel(targetLevel - 1);
};

/**
 * Calculate the total XP needed to reach a level from the start
 * @param {number} targetLevel - The target level
 * @returns {number} Total XP needed from level 1
 */
export const getTotalXPForLevel = (targetLevel) => {
  let totalXP = 0;
  for (let level = 1; level < targetLevel; level++) {
    totalXP += getXPForLevel(level);
  }
  return totalXP;
};

export default {
  getLevelProgress,
  formatXP,
  getXPForLevel,
  getTotalXPForLevel,
  XP_LEVELS
};
