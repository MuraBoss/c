import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { Platform, Vibration, AppState, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { Video } from 'expo-av';
import * as MediaLibrary from 'expo-media-library';
import { v4 as uuidv4 } from 'uuid';
import CallManager from '../utils/CallManager';
import { useAuth } from './AuthContext';

const CallContext = createContext();

// Call types
export const CALL_TYPES = {
  AUDIO: 'audio',
  VIDEO: 'video'
};

// Call statuses
export const CALL_STATUS = {
  IDLE: 'idle',
  CALLING: 'calling',
  RINGING: 'ringing',
  IN_PROGRESS: 'in-progress',
  ENDED: 'ended'
};

export const CallProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [callState, setCallState] = useState({
    isInCall: false,
    callId: null,
    callType: null,
    isMuted: false,
    isSpeakerOn: true,
    isVideoOn: true,
    isFrontCamera: true,
    participants: [],
    callDuration: 0,
    callStatus: CALL_STATUS.IDLE,
    error: null,
    caller: null,
    roomId: null,
    isGroupCall: false,
    localStream: null,
    remoteStreams: {},
  });

  const callManagerRef = useRef(new CallManager());
  const callTimerRef = useRef(null);
  const appState = useRef(AppState.currentState);
  const localStreamRef = useRef(null);
  const remoteStreamsRef = useRef({});
  const socketRef = useRef(null); // Reference to WebSocket connection
  const callTimeoutRef = useRef(null);
  const peerConnectionsRef = useRef({});

  // Initialize WebSocket connection
  const initializeSocket = useCallback(() => {
    if (socketRef.current) {
      return socketRef.current;
    }

    // In a real app, you would connect to your signaling server here
    // socketRef.current = new WebSocket('wss://your-signaling-server.com');
    
    // Mock WebSocket events for demonstration
    const mockSocket = {
      send: (data) => {
        console.log('WebSocket send:', typeof data === 'string' ? JSON.parse(data) : data);
      },
      close: () => {
        if (socketRef.current) {
          socketRef.current = null;
        }
      },
      onmessage: null,
      onopen: null,
      onclose: null,
      onerror: null
    };

    mockSocket.onopen = () => {
      console.log('WebSocket connected');
      // Send user info to server when connected
      if (currentUser) {
        mockSocket.send(JSON.stringify({
          type: 'user-info',
          userId: currentUser.uid,
          userInfo: {
            name: currentUser.displayName,
            avatar: currentUser.photoURL
          }
        }));
      }
    };

    mockSocket.onmessage = (event) => {
      try {
        const message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        console.log('WebSocket message received:', message);
        handleSignalingMessage(message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    mockSocket.onclose = () => {
      console.log('WebSocket disconnected');
      socketRef.current = null;
      
      // Attempt to reconnect after a delay
      if (callState.isInCall) {
        setTimeout(() => {
          console.log('Attempting to reconnect WebSocket...');
          initializeSocket();
        }, 3000);
      }
    };

    mockSocket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    socketRef.current = mockSocket;
    return mockSocket;
  }, [currentUser, callState.isInCall]);

  // Handle incoming signaling messages
  const handleSignalingMessage = useCallback((message) => {
    console.log('Handling signaling message:', message);
    
    switch (message.type) {
      case 'offer':
        handleIncomingCall(message);
        break;
      case 'answer':
        handleAnswer(message);
        break;
      case 'ice-candidate':
        handleNewICECandidate(message);
        break;
      case 'end-call':
        handleEndCall(message);
        break;
      case 'user-left':
        // Handle participant leaving a call
        if (callState.isGroupCall && callState.roomId === message.roomId) {
          setCallState(prev => ({
            ...prev,
            participants: prev.participants.filter(p => p.id !== message.userId)
          }));
        }
        break;
      case 'user-joined':
        // Handle new participant joining a group call
        if (callState.isGroupCall && callState.roomId === message.roomId) {
          setCallState(prev => ({
            ...prev,
            participants: [...prev.participants, {
              id: message.userId,
              name: message.userInfo?.name || 'User',
              isMuted: false,
              isVideoOn: true,
            }]
          }));
        }
        break;
      case 'media-state-update':
        // Handle participant media state changes (mute/unmute, video on/off)
        if (callState.isGroupCall && callState.roomId === message.roomId) {
          setCallState(prev => ({
            ...prev,
            participants: prev.participants.map(p => 
              p.id === message.userId 
                ? { ...p, ...message.mediaState }
                : p
            )
          }));
        }
        break;
      default:
        console.warn('Unknown message type:', message.type);
    }
  }, [callState.isGroupCall, callState.roomId]);

  // Request necessary permissions
  const requestPermissions = useCallback(async (withVideo = true) => {
    try {
      if (Platform.OS !== 'web') {
        const { status: audioStatus } = await Audio.requestPermissionsAsync();
        
        if (withVideo) {
          const { status: cameraStatus } = await MediaLibrary.requestPermissionsAsync();
          if (cameraStatus !== 'granted') {
            throw new Error('Camera permission not granted');
          }
        }
        
        if (audioStatus !== 'granted') {
          throw new Error('Microphone permission not granted');
        }
      }
      return true;
    } catch (error) {
      console.error('Permission error:', error);
      setCallState(prev => ({
        ...prev,
        error: error.message || 'Please grant the necessary permissions to make calls.'
      }));
      return false;
    }
  }, []);

  // Initialize call with type (audio/video) and participants
  const startCall = useCallback(async (callType, participants, isGroupCall = false) => {
    const hasPermissions = await requestPermissions(callType === CALL_TYPES.VIDEO);
    if (!hasPermissions) return null;

    const callId = uuidv4();
    const roomId = isGroupCall ? `group_${Date.now()}` : `call_${Date.now()}`;
    const caller = {
      id: currentUser?.uid || 'current-user-id',
      name: currentUser?.displayName || 'You',
      avatar: currentUser?.photoURL,
      isCaller: true
    };
    
    // Initialize WebSocket if not already connected
    if (!socketRef.current) {
      initializeSocket();
    }

    try {
      // Set up local media stream
      const localStream = await setupLocalMedia(callType);
      
      setCallState(prev => ({
        ...prev,
        isInCall: true,
        callId,
        callType,
        participants: [caller, ...participants],
        callStatus: CALL_STATUS.CALLING,
        error: null,
        caller,
        roomId,
        isGroupCall,
        localStream
      }));
      
      // Notify participants (in a real app, this would be done via signaling server)
      if (socketRef.current) {
        participants.forEach(participant => {
          socketRef.current.send(JSON.stringify({
            type: 'call-request',
            callId,
            caller: {
              id: currentUser?.uid,
              name: currentUser?.displayName || 'User',
              avatar: currentUser?.photoURL
            },
            callType,
            isGroupCall,
            roomId: isGroupCall ? roomId : null,
            timestamp: Date.now()
          }));
        });
      }

      // Start call timer when call is connected
      const connectTimeout = setTimeout(() => {
        setCallState(prev => ({
          ...prev,
          callStatus: CALL_STATUS.IN_PROGRESS
        }));
        startCallTimer();
      }, 2000);
      
      // Return cleanup function
      return () => {
        clearTimeout(connectTimeout);
      };
      
      return callId; // Return call ID for reference
    } catch (error) {
      console.error('Error starting call:', error);
      setCallState(prev => ({
        ...prev,
        error: error.message || 'Failed to start call. Please try again.',
        callStatus: CALL_STATUS.ENDED,
        isInCall: false
      }));
      endCall();
      return null;
    }
  };

  // Handle answer to our offer
  const handleAnswer = async (answer) => {
    if (answer.callId === callState.callId && callManagerRef.current) {
      try {
        await callManagerRef.current.handleAnswer(answer);
        setCallState(prev => ({
          ...prev,
          callStatus: CALL_STATUS.IN_PROGRESS
        }));
        startCallTimer();
      } catch (error) {
        console.error('Error handling answer:', error);
        endCall('Failed to establish call connection');
      }
    }
  };

  // Handle incoming call
  const handleIncomingCall = async (offer) => {
    const { callType, caller, callId, roomId } = offer;
    
    // If already in a call, reject the new one
    if (callState.isInCall) {
      sendSignalingMessage({
        type: 'call-rejected',
        callId,
        reason: 'User is in another call'
      });
      return;
    }

    const hasPermissions = await requestPermissions(callType === CALL_TYPES.VIDEO);
    if (!hasPermissions) {
      sendSignalingMessage({
        type: 'call-rejected',
        callId,
        reason: 'Missing permissions'
      });
      return;
    }

    setCallState({
      isInCall: true,
      callId,
      callType,
      isMuted: false,
      isSpeakerOn: true,
      isVideoOn: callType === CALL_TYPES.VIDEO,
      isFrontCamera: true,
      participants: [caller],
      callDuration: 0,
      callStatus: CALL_STATUS.RINGING,
      error: null,
      caller,
      roomId,
      isGroupCall: false
    });

    // Set a timeout to automatically decline if not answered
    callTimeoutRef.current = setTimeout(() => {
      if (callState.callStatus === CALL_STATUS.RINGING) {
        declineCall();
      }
    }, 30000); // 30 seconds timeout
  };

  // Set up local media (audio/video)
  const setupLocalMedia = async (callType) => {
    try {
      const constraints = {
        audio: true,
        video: callType === CALL_TYPES.VIDEO ? {
          facingMode: callState.isFrontCamera ? 'user' : 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } : false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      
      // In a real app, you would set up the local video element here
      // For React Native, you would use expo-av's Video component
      
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  };

  // Answer an incoming call
  const answerCall = async (videoEnabled = false) => {
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    try {
      await setupLocalMedia(videoEnabled ? CALL_TYPES.VIDEO : CALL_TYPES.AUDIO);
      
      setCallState(prev => ({
        ...prev,
        callStatus: CALL_STATUS.IN_PROGRESS,
        isVideoOn: videoEnabled
      }));

      startCallTimer();
      
      // In a real app, you would create and send an answer SDP
      // For now, we'll just update the UI
      
    } catch (error) {
      console.error('Error answering call:', error);
      setCallState(prev => ({
        ...prev,
        error: 'Failed to answer call',
        callStatus: CALL_STATUS.ENDED
      }));
      endCall();
    }
  };

  // Send a signaling message
  const sendSignalingMessage = (message) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, cannot send message:', message);
    }
  };

  // Handle ICE candidates
  const handleNewICECandidate = (candidate) => {
    // In a real app, you would add the ICE candidate to the peer connection
    console.log('New ICE candidate:', candidate);
  };

  // Handle call end
  const handleEndCall = (message) => {
    if (message.callId === callState.callId) {
      endCall(message.reason);
    }
  };

  // Decline an incoming call
  const declineCall = (reason = 'Call declined') => {
    if (callState.callStatus === CALL_STATUS.RINGING) {
      sendSignalingMessage({
        type: 'call-rejected',
        callId: callState.callId,
        reason
      });
    }
    endCall(reason);
  };

    
    return stream;
  } catch (error) {
    console.error('Error accessing media devices:', error);
    throw error;
  }
};

  // Toggle mute state
  const toggleMute = () => {
    if (!localStreamRef.current) return;
    
    const audioTracks = localStreamRef.current.getAudioTracks();
    const isMuted = audioTracks.some(track => !track.enabled);
    
    audioTracks.forEach(track => {
      track.enabled = isMuted;
    });
    
    setCallState(prev => ({
      ...prev,
      isMuted: !isMuted
    }));
  };

  // Toggle video state
  const toggleVideo = async () => {
    if (!localStreamRef.current) return;
    
    const videoTracks = localStreamRef.current.getVideoTracks();
    const isVideoOn = videoTracks.length > 0 && videoTracks[0].enabled;
    
    if (isVideoOn) {
      // Turn off video
      videoTracks.forEach(track => {
        track.enabled = false;
      });
      setCallState(prev => ({
        ...prev,
        isVideoOn: false
      }));
    } else if (callState.callType === CALL_TYPES.VIDEO) {
      // Turn on video
      try {
        await setupLocalMedia(CALL_TYPES.VIDEO);
        setCallState(prev => ({
          ...prev,
          isVideoOn: true
        }));
      } catch (error) {
        console.error('Failed to enable video:', error);
      }
    }
  };

  // Switch between front and back camera
  const switchCamera = async () => {
    if (!localStreamRef.current) return;
    
    const videoTracks = localStreamRef.current.getVideoTracks();
    if (videoTracks.length === 0) return;
    
    // Stop existing tracks
    videoTracks.forEach(track => track.stop());
    
    // Toggle camera
    const newCameraFacing = !callState.isFrontCamera;
    setCallState(prev => ({
      ...prev,
      isFrontCamera: newCameraFacing
    }));
    
    // Restart with new camera
    try {
      await setupLocalMedia(callState.callType);
    } catch (error) {
      console.error('Failed to switch camera:', error);
    }
  };

  // Toggle speaker
  const toggleSpeaker = async () => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          playThroughEarpieceAndroid: callState.isSpeakerOn,
          staysActiveInBackground: true,
          shouldDuckAndroid: true,
        });
        
        setCallState(prev => ({
          ...prev,
          isSpeakerOn: !prev.isSpeakerOn
        }));
      } catch (error) {
        console.error('Error toggling speaker:', error);
      }
    } else {
      // For web, we can't directly control the speaker output
      setCallState(prev => ({
        ...prev,
        isSpeakerOn: !prev.isSpeakerOn
      }));
    }
  };

  // Start call timer
  const startCallTimer = () => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
    }
    
    let seconds = 0;
    callTimerRef.current = setInterval(() => {
      seconds++;
      setCallState(prev => ({
        ...prev,
        callDuration: seconds
      }));
    }, 1000);
  };

  // End the call
  const endCall = (reason) => {
    // Stop all tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    
    // Clear timer
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    
    // Clear call timeout
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }
    
    // Send end-call message if we're in a call
    if (callState.isInCall && callState.callId) {
      sendSignalingMessage({
        type: 'end-call',
        callId: callState.callId,
        reason: reason || 'Call ended',
        roomId: callState.roomId
      });
    }
    
    // Reset call state
    setCallState({
      isInCall: false,
      callId: null,
      callType: null,
      isMuted: false,
      isSpeakerOn: true,
      isVideoOn: true,
      isFrontCamera: true,
      participants: [],
      callDuration: 0,
      callStatus: CALL_STATUS.ENDED,
      error: reason ? { message: reason } : null,
      caller: null,
      roomId: null,
      isGroupCall: false
    });
  };

  // Add a participant to the call
  const addParticipant = (userId, stream) => {
    setCallState(prev => ({
      ...prev,
      participants: [...prev.participants, { id: userId, stream }]
    }));
  };

  // Remove a participant from the call
  const removeParticipant = (userId) => {
    setCallState(prev => ({
      ...prev,
      participants: prev.participants.filter(p => p.id !== userId)
    }));
  };

  // Handle app state changes
  useEffect(() => {
    const handleAppStateChange = async (nextAppState) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        // App has come to the foreground
        if (callState.isInCall && callState.callStatus === CALL_STATUS.IN_PROGRESS) {
          // Reconnect to the call if needed
          console.log('Reconnecting to call...');
        }
      }
      
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription.remove();
    };
  }, [callState.isInCall, callState.callStatus]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      // Clean up timers
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);
      
      // Clean up media streams
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      
      // Clean up WebSocket
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  // Initialize audio mode for calls
  useEffect(() => {
    const setupAudioMode = async () => {
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        try {
          await Audio.setAudioModeAsync({
            allowsRecordingIOS: false,
            playsInSilentModeIOS: true,
            playThroughEarpieceAndroid: false,
            staysActiveInBackground: true,
            shouldDuckAndroid: true,
          });
        } catch (error) {
          console.error('Error setting up audio mode:', error);
        }
      }
    };
    
    setupAudioMode();
  }, []);

  return (
    <CallContext.Provider
      value={{
        // State
        ...callState,
        
        // Call actions
        startCall,
        answerCall,
        declineCall,
        endCall,
        
        // Media controls
        toggleMute,
        toggleVideo,
        switchCamera,
        toggleSpeaker,
        
        // Participant management
        addParticipant,
        removeParticipant,
        
        // Constants
        CALL_TYPES,
        CALL_STATUS
      }}
    >
      {children}
    </CallContext.Provider>
  );
        ...callState,
        
        // Call actions
        startCall,
        answerCall,
        declineCall,
        endCall,
        
        // Media controls
        toggleMute,
        toggleVideo,
        switchCamera,
        toggleSpeaker,
        
        // Participant management
        addParticipant,
        removeParticipant,
        
        // Constants
        CALL_TYPES,
        CALL_STATUS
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

// Export call types and statuses for easier access
export { CALL_TYPES, CALL_STATUS };
