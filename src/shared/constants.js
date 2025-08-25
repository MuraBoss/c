/**
 * Shared constants for the application
 */

export const DEFAULT_XP = 0;
export const DEFAULT_LEVEL = 1;
export const DEFAULT_DAILY_STREAK = 0;

export const XP_LEVEL_MULTIPLIER = 1.5;
export const BASE_XP_REQUIREMENT = 100;

export const DAILY_REWARD_BASE = 50;
export const STREAK_MULTIPLIER = 1.2;

export const ERROR_MESSAGES = {
  AUTH_REQUIRED: 'Authentication required',
  NETWORK_ERROR: 'Network error occurred',
  UNKNOWN_ERROR: 'An unknown error occurred',  
};

export const LOADING_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
};
