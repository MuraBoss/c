import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import AgoraService, { useClient, useMicrophoneAndCameraTracks } from '../services/AgoraService';

export const CALL_TYPES = {
  VOICE: 'voice',
  VIDEO: 'video',
  GROUP_VOICE: 'group_voice',
  GROUP_VIDEO: 'group_video',
};

export const CALL_STATUS = {
  IDLE: 'idle',
  CALLING: 'calling',
  RINGING: 'ringing',
  IN_PROGRESS: 'in_progress',
  ENDED: 'ended',
  ERROR: 'error',
};

const CallContext = createContext();

const AGORA_APP_ID = 'YOUR_AGORA_APP_ID'; // Replace with your actual App ID
const CHANNEL_NAME = 'chiMMi_lobby';
const DEFAULT_UID = 895; // System123 UID

export const CallProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const client = useClient();
  const { ready, tracks } = useMicrophoneAndCameraTracks();
  
  const [callState, setCallState] = useState({
    callType: null,
    callStatus: CALL_STATUS.IDLE,
    isMuted: false,
    isVideoOn: true,
    isSpeakerOn: true,
    isFrontCamera: true,
    callDuration: 0,
    participants: [],
    activeSpeakerId: null,
    localStream: null,
    remoteStreams: [],
  });

  const callTimerRef = useRef(null);
  const remoteUsers = useRef({});

  // Initialize call state
  const initCall = (callType, isGroup = false) => {
    const callTypeKey = isGroup 
      ? callType === CALL_TYPES.VIDEO ? 'GROUP_VIDEO' : 'GROUP_VOICE'
      : callType.toUpperCase();
    
    setCallState(prev => ({
      ...prev,
      callType: CALL_TYPES[callTypeKey],
      callStatus: CALL_STATUS.CALLING,
      isVideoOn: callType.includes('video'),
      callStartTime: Date.now(),
      callDuration: 0,
      participants: [{
        id: DEFAULT_UID,
        name: currentUser?.displayName || 'You',
        isLocal: true,
        isMuted: false,
        isHost: true,
      }]
    }));
  };

  // Join Agora channel
  const joinChannel = async () => {
    try {
      await AgoraService.joinChannel(CHANNEL_NAME, DEFAULT_UID);
      
      // Publish local tracks if this is a video call
      if (callState.callType.includes('video') && tracks) {
        await AgoraService.publishTracks(client, [tracks[0], tracks[1]]);
        setCallState(prev => ({
          ...prev,
          localStream: tracks[1],
          callStatus: CALL_STATUS.IN_PROGRESS
        }));
      } else if (tracks) {
        await AgoraService.publishTracks(client, [tracks[0]]);
        setCallState(prev => ({
          ...prev,
          callStatus: CALL_STATUS.IN_PROGRESS
        }));
      }
      
      startCallTimer();
      setupRemoteListeners();
      
    } catch (error) {
      console.error('Error joining channel:', error);
      setCallState(prev => ({
        ...prev,
        callStatus: CALL_STATUS.ERROR,
        error: 'Failed to join call'
      }));
    }
  };

  // Setup remote user event listeners
  const setupRemoteListeners = () => {
    AgoraService.setupRemoteUsers(
      client,
      // onUserPublished
      (user, mediaType) => {
        const userId = user.uid;
        remoteUsers.current[userId] = user;
        
        setCallState(prev => {
          const participantExists = prev.participants.some(p => p.id === userId);
          if (!participantExists) {
            return {
              ...prev,
              participants: [
                ...prev.participants,
                {
                  id: userId,
                  name: `User ${userId}`,
                  isLocal: false,
                  isMuted: false,
                  stream: user.videoTrack,
                }
              ]
            };
          }
          return prev;
        });
      },
      // onUserUnpublished
      (user) => {
        const userId = user.uid;
        setCallState(prev => ({
          ...prev,
          participants: prev.participants.filter(p => p.id !== userId)
        }));
        delete remoteUsers.current[userId];
      }
    );
  };

  // Start call timer
  const startCallTimer = () => {
    callTimerRef.current = setInterval(() => {
      setCallState(prev => ({
        ...prev,
        callDuration: Math.floor((Date.now() - prev.callStartTime) / 1000)
      }));
    }, 1000);
  };

  // End call
  const endCall = async (reason = 'Call ended') => {
    try {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }

      // Stop and close tracks
      if (tracks) {
        await AgoraService.unpublishTracks(tracks[0]);
        if (tracks[1]) await AgoraService.unpublishTracks(tracks[1]);
      }

      // Leave channel
      await AgoraService.leaveChannel(client);
      
      // Reset state
      setCallState({
        callType: null,
        callStatus: CALL_STATUS.ENDED,
        isMuted: false,
        isVideoOn: true,
        isSpeakerOn: true,
        isFrontCamera: true,
        callDuration: 0,
        participants: [],
        activeSpeakerId: null,
        localStream: null,
        remoteStreams: [],
      });
      
      remoteUsers.current = {};
      
    } catch (error) {
      console.error('Error ending call:', error);
    }
  };

  // Toggle mute
  const toggleMute = async () => {
    if (!tracks) return;
    
    const newMuteState = !callState.isMuted;
    await tracks[0].setEnabled(!newMuteState);
    
    setCallState(prev => ({
      ...prev,
      isMuted: newMuteState,
      participants: prev.participants.map(p => 
        p.isLocal ? { ...p, isMuted: newMuteState } : p
      )
    }));
  };

  // Toggle video
  const toggleVideo = async () => {
    if (!tracks || !callState.callType.includes('video')) return;
    
    const newVideoState = !callState.isVideoOn;
    await tracks[1].setEnabled(newVideoState);
    
    setCallState(prev => ({
      ...prev,
      isVideoOn: newVideoState
    }));
  };

  // Switch camera
  const switchCamera = async () => {
    if (!tracks || !callState.callType.includes('video')) return;
    
    try {
      await tracks[1].switchDevice();
      setCallState(prev => ({
        ...prev,
        isFrontCamera: !prev.isFrontCamera
      }));
    } catch (error) {
      console.error('Error switching camera:', error);
    }
  };

  // Toggle speaker
  const toggleSpeaker = () => {
    // Note: On web, audio routing is handled by the browser
    // On React Native, you would use a module like react-native-incall-manager
    setCallState(prev => ({
      ...prev,
      isSpeakerOn: !prev.isSpeakerOn
    }));
  };

  // Mute participant
  const muteParticipant = (userId, mute) => {
    if (remoteUsers.current[userId]) {
      // In a real app, you would send a signal to the other client to mute
      setCallState(prev => ({
        ...prev,
        participants: prev.participants.map(p => 
          p.id === userId ? { ...p, isMuted: mute } : p
        )
      }));
    }
  };

  // Remove participant
  const removeParticipant = (userId) => {
    if (remoteUsers.current[userId]) {
      // In a real app, you would implement the actual removal logic
      setCallState(prev => ({
        ...prev,
        participants: prev.participants.filter(p => p.id !== userId)
      }));
      delete remoteUsers.current[userId];
    }
  };

  // Set active speaker
  const setActiveSpeaker = (userId) => {
    setCallState(prev => ({
      ...prev,
      activeSpeakerId: userId
    }));
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
      if (callState.callStatus === CALL_STATUS.IN_PROGRESS) {
        endCall('Component unmounted');
      }
    };
  }, []);

  // Auto-join channel when call is initiated
  useEffect(() => {
    if (callState.callStatus === CALL_STATUS.CALLING && ready) {
      joinChannel();
    }
  }, [callState.callStatus, ready]);

  return (
    <CallContext.Provider
      value={{
        ...callState,
        isGroupCall: callState.callType?.includes('group'),
        isHost: true, // In a real app, this would be determined by the call initiator
        initCall,
        endCall,
        toggleMute,
        toggleVideo,
        switchCamera,
        toggleSpeaker,
        muteParticipant,
        removeParticipant,
        setActiveSpeaker,
        localStream: callState.localStream,
        remoteStreams: callState.remoteStreams,
      }}
    >
      {children}
    </CallContext.Provider>
  );
};

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
};

export default CallContext;
