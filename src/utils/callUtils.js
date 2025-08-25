import { Alert } from 'react-native';
import { CALL_TYPES } from '../contexts/CallContext';

/**
 * Utility for handling call-related actions and navigation
 */

export const startCall = async ({
  navigation,
  callType = CALL_TYPES.AUDIO,
  participants = [],
  isGroupCall = false,
  callManager,
}) => {
  try {
    // In a real app, you would check permissions first
    // For now, we'll assume permissions are granted
    
    if (isGroupCall) {
      // For group calls, navigate to the group call screen
      navigation.navigate('Calls', { 
        screen: 'GroupCall',
        params: { 
          isInitiator: true,
          participants,
          callType
        }
      });
    } else {
      // For 1:1 calls, use the regular call screen
      const [participant] = participants;
      
      // Start the call using the call manager
      await callManager.startCall(callType, [participant]);
      
      // Navigate to the call screen
      navigation.navigate('Calls', { 
        screen: 'Call',
        params: { 
          callId: callManager.callId,
          callType,
          participant
        }
      });
    }
    
    return true;
  } catch (error) {
    console.error('Error starting call:', error);
    Alert.alert('Call Error', 'Failed to start the call. Please try again.');
    return false;
  }
};

export const handleIncomingCall = async ({
  callId,
  caller,
  callType,
  navigation,
  callManager,
  onAccept,
  onReject,
}) => {
  try {
    // Show incoming call UI
    Alert.alert(
      `Incoming ${callType} Call`,
      `${caller.name} is calling you`,
      [
        {
          text: 'Reject',
          onPress: async () => {
            await callManager.declineCall();
            onReject?.();
          },
          style: 'cancel',
        },
        {
          text: 'Accept',
          onPress: async () => {
            await callManager.answerCall(callType === CALL_TYPES.VIDEO);
            navigation.navigate('Calls', { 
              screen: callManager.isGroupCall ? 'GroupCall' : 'Call',
              params: { 
                callId,
                callType,
                caller,
                isIncoming: true
              }
            });
            onAccept?.();
          },
        },
      ],
      { cancelable: false }
    );
  } catch (error) {
    console.error('Error handling incoming call:', error);
    Alert.alert('Call Error', 'Failed to handle incoming call.');
  }
};

export const endCall = async ({
  callManager,
  navigation,
  onEnd,
}) => {
  try {
    await callManager.endCall();
    navigation.goBack();
    onEnd?.();
  } catch (error) {
    console.error('Error ending call:', error);
    Alert.alert('Error', 'Failed to end the call. Please try again.');
  }
};

/**
 * Toggle call mute state
 */
export const toggleMute = async (callManager) => {
  try {
    await callManager.toggleMute();
  } catch (error) {
    console.error('Error toggling mute:', error);
  }
};

/**
 * Toggle video state
 */
export const toggleVideo = async (callManager) => {
  try {
    await callManager.toggleVideo();
  } catch (error) {
    console.error('Error toggling video:', error);
    throw error; // Re-throw to handle in the UI
  }
};

/**
 * Switch between front and back camera
 */
export const switchCamera = async (callManager) => {
  try {
    await callManager.switchCamera();
  } catch (error) {
    console.error('Error switching camera:', error);
  }
};

/**
 * Toggle speaker
 */
export const toggleSpeaker = async (callManager) => {
  try {
    await callManager.toggleSpeaker();
  } catch (error) {
    console.error('Error toggling speaker:', error);
  }
};
