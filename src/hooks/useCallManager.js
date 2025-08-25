import { useState, useCallback, useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useCall } from '../contexts/CallContext';
import { useGroupCall } from '../contexts/GroupCallContext';
import * as callUtils from '../utils/callUtils';

/**
 * Custom hook to manage call state and actions
 */
export const useCallManager = () => {
  const navigation = useNavigation();
  const call = useCall();
  const groupCall = useGroupCall();
  const [activeCall, setActiveCall] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Handle call state changes
  useEffect(() => {
    if (call.callState?.callId) {
      setActiveCall({
        id: call.callState.callId,
        type: call.callState.callType,
        isGroupCall: false,
        participants: call.callState.participants,
        status: call.callState.callStatus,
        isMuted: call.callState.isMuted,
        isVideoOn: call.callState.isVideoOn,
      });

      // Navigate to call screen when call starts
      if (call.callState.callStatus === 'in-progress' && !activeCall) {
        navigation.navigate('Calls', {
          screen: 'Call',
          params: {
            callId: call.callState.callId,
            callType: call.callState.callType,
          },
        });
      }
    } else if (groupCall.roomId) {
      setActiveCall({
        id: groupCall.roomId,
        type: 'video', // Group calls are always video for now
        isGroupCall: true,
        participants: Array.from(groupCall.participants.values()),
        status: groupCall.callStatus,
        isMuted: groupCall.isMuted,
        isVideoOn: groupCall.isVideoOn,
      });
    } else {
      setActiveCall(null);
    }
  }, [call.callState, groupCall, navigation, activeCall]);

  // Start a new call
  const startCall = useCallback(
    async ({ callType, participants, isGroupCall = false }) => {
      setIsLoading(true);
      try {
        if (isGroupCall) {
          // Start a group call
          await groupCall.startGroupCall(participants, callType === 'video');
          navigation.navigate('Calls', {
            screen: 'GroupCall',
            params: { isInitiator: true },
          });
        } else {
          // Start a 1:1 call
          await callUtils.startCall({
            navigation,
            callType,
            participants,
            callManager: call,
          });
        }
        return true;
      } catch (error) {
        console.error('Error starting call:', error);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [call, groupCall, navigation]
  );

  // Answer an incoming call
  const answerCall = useCallback(
    async (videoEnabled = false) => {
      setIsLoading(true);
      try {
        if (activeCall?.isGroupCall) {
          await groupCall.joinGroupCall(activeCall.id, videoEnabled);
        } else {
          await call.answerCall(videoEnabled);
        }
        return true;
      } catch (error) {
        console.error('Error answering call:', error);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [activeCall, call, groupCall]
  );

  // End the current call
  const endCall = useCallback(async () => {
    setIsLoading(true);
    try {
      if (activeCall?.isGroupCall) {
        await groupCall.leaveGroupCall();
      } else {
        await call.endCall();
      }
      navigation.goBack();
      return true;
    } catch (error) {
      console.error('Error ending call:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [activeCall, call, groupCall, navigation]);

  // Toggle mute
  const toggleMute = useCallback(async () => {
    try {
      if (activeCall?.isGroupCall) {
        await groupCall.toggleMute();
      } else {
        await call.toggleMute();
      }
      return true;
    } catch (error) {
      console.error('Error toggling mute:', error);
      return false;
    }
  }, [activeCall, call, groupCall]);

  // Toggle video
  const toggleVideo = useCallback(async () => {
    try {
      if (activeCall?.isGroupCall) {
        await groupCall.toggleVideo();
      } else {
        await call.toggleVideo();
      }
      return true;
    } catch (error) {
      console.error('Error toggling video:', error);
      return false;
    }
  }, [activeCall, call, groupCall]);

  // Switch camera
  const switchCamera = useCallback(async () => {
    try {
      if (!activeCall?.isGroupCall) {
        await call.switchCamera();
      }
      return true;
    } catch (error) {
      console.error('Error switching camera:', error);
      return false;
    }
  }, [activeCall, call]);

  // Toggle speaker
  const toggleSpeaker = useCallback(async () => {
    try {
      if (!activeCall?.isGroupCall) {
        await call.toggleSpeaker();
      }
      return true;
    } catch (error) {
      console.error('Error toggling speaker:', error);
      return false;
    }
  }, [activeCall, call]);

  // Toggle screen share (group calls only)
  const toggleScreenShare = useCallback(async () => {
    try {
      if (activeCall?.isGroupCall) {
        await groupCall.toggleScreenShare();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error toggling screen share:', error);
      return false;
    }
  }, [activeCall, groupCall]);

  // Handle incoming call
  const handleIncomingCall = useCallback(
    async (callData) => {
      const { callId, caller, callType, isGroupCall } = callData;

      // Show call UI based on call type
      if (isGroupCall) {
        // For group calls, show a custom UI with accept/decline
        navigation.navigate('IncomingCallScreen', {
          callId,
          caller,
          callType,
          isGroupCall: true,
          onAccept: async (videoEnabled = false) => {
            await groupCall.joinGroupCall(callId, videoEnabled);
            navigation.navigate('Calls', {
              screen: 'GroupCall',
              params: { isIncoming: true },
            });
          },
          onReject: () => {
            // Reject logic if needed
          },
        });
      } else {
        // For 1:1 calls, use the system UI
        await callUtils.handleIncomingCall({
          callId,
          caller,
          callType,
          navigation,
          callManager: call,
          onAccept: () => {
            // Additional logic after accepting the call
          },
          onReject: () => {
            // Additional logic after rejecting the call
          },
        });
      }
    },
    [call, groupCall, navigation]
  );

  return {
    // State
    activeCall,
    isLoading,
    
    // Actions
    startCall,
    answerCall,
    endCall,
    toggleMute,
    toggleVideo,
    switchCamera,
    toggleSpeaker,
    toggleScreenShare,
    handleIncomingCall,
    
    // Call state
    isInCall: !!activeCall,
    isMuted: activeCall?.isMuted || false,
    isVideoOn: activeCall?.isVideoOn || false,
    callStatus: activeCall?.status || 'idle',
    participants: activeCall?.participants || [],
  };
};

export default useCallManager;
