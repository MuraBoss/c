import { XP_ACTIONS } from './xpSystem';
import { logEvent } from './analytics';

/**
 * Handles XP rewards for call participation
 * @param {number} durationInSeconds - Call duration in seconds
 * @param {string} callType - Type of call (one_to_one, group, world_chat)
 * @param {number} participantsCount - Number of participants in the call
 * @param {Function} addXP - Function to add XP to user's profile
 * @param {string} userId - Current user's ID
 * @returns {Promise<number>} - Amount of XP awarded
 */
export const awardCallXp = async (durationInSeconds, callType, participantsCount, addXP, userId) => {
  try {
    const durationInMinutes = Math.floor(durationInSeconds / 60);
    if (durationInMinutes < 1) return 0; // No XP for calls under 1 minute

    // Base XP for participating in a call
    let xpToAward = XP_ACTIONS.CALL_PARTICIPATION.xp;
    
    // Bonus XP for longer calls (1 XP per 5 minutes after 5 minutes)
    if (durationInMinutes >= 5) {
      xpToAward += Math.floor((durationInMinutes - 4) / 5) * 5;
    }
    
    // Additional XP for group calls
    if (participantsCount > 2) {
      xpToAward += Math.min(participantsCount * 2, 20); // Cap at 20 XP
    }
    
    // Award XP
    await addXP(xpToAward, XP_ACTIONS.CALL_PARTICIPATION.type, {
      callDuration: durationInMinutes,
      callType,
      participantsCount
    });
    
    // Log analytics
    logEvent('call_xp_awarded', {
      duration: durationInMinutes,
      call_type: callType,
      participant_count: participantsCount,
      xp_earned: xpToAward,
      user_id: userId
    });
    
    return xpToAward;
  } catch (error) {
    console.error('Error awarding call XP:', error);
    logEvent('call_xp_error', {
      error: error.message,
      call_type: callType,
      user_id: userId
    });
    return 0;
  }
};

/**
 * Awards XP for call moderation actions
 * @param {string} actionType - Type of moderation action (mute, remove, etc.)
 * @param {string} targetUserId - ID of the user being moderated
 * @param {string} callType - Type of call
 * @param {Function} addXP - Function to add XP to user's profile
 * @returns {Promise<number>} - Amount of XP awarded
 */
export const awardModerationXp = async (actionType, targetUserId, callType, addXP) => {
  try {
    const xpAmount = XP_ACTIONS.CALL_MODERATION.xp;
    
    await addXP(xpAmount, XP_ACTIONS.CALL_MODERATION.type, {
      action: actionType,
      target_user_id: targetUserId,
      call_type: callType
    });
    
    logEvent('call_moderation_xp_awarded', {
      action_type: actionType,
      target_user_id: targetUserId,
      call_type: callType,
      xp_earned: xpAmount
    });
    
    return xpAmount;
  } catch (error) {
    console.error('Error awarding moderation XP:', error);
    return 0;
  }
};

/**
 * Awards XP for call start (host only)
 * @param {string} callType - Type of call
 * @param {number} participantsCount - Number of participants
 * @param {Function} addXP - Function to add XP to user's profile
 * @returns {Promise<number>} - Amount of XP awarded
 */
export const awardCallStartXp = async (callType, participantsCount, addXP) => {
  try {
    let xpAmount = XP_ACTIONS.CALL_START.xp;
    
    // Bonus XP for group calls
    if (participantsCount > 2) {
      xpAmount += 5;
    }
    
    await addXP(xpAmount, XP_ACTIONS.CALL_START.type, {
      callType,
      isGroupCall: participantsCount > 2,
      participantsCount
    });
    
    logEvent('call_start_xp_awarded', {
      call_type: callType,
      participant_count: participantsCount,
      xp_earned: xpAmount
    });
    
    return xpAmount;
  } catch (error) {
    console.error('Error awarding call start XP:', error);
    return 0;
  }
};

/**
 * Awards XP for call duration milestones
 * @param {number} durationInMinutes - Call duration in minutes
 * @param {string} callType - Type of call
 * @param {Function} addXP - Function to add XP to user's profile
 * @returns {Promise<number>} - Amount of XP awarded
 */
export const awardCallDurationMilestoneXp = async (durationInMinutes, callType, addXP) => {
  try {
    // Only award for 5+ minute milestones
    if (durationInMinutes < 5 || durationInMinutes % 5 !== 0) return 0;
    
    // 5 XP + 3 XP per 5 minutes
    const xpAmount = 5 + Math.floor(durationInMinutes / 5) * 3;
    
    await addXP(xpAmount, 'call_duration_milestone', {
      minutes: durationInMinutes,
      callType
    });
    
    logEvent('call_duration_milestone_xp', {
      minutes: durationInMinutes,
      call_type: callType,
      xp_earned: xpAmount
    });
    
    return xpAmount;
  } catch (error) {
    console.error('Error awarding duration milestone XP:', error);
    return 0;
  }
};
