import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { Alert } from 'react-native';
import GroupCallManager from '../utils/GroupCallManager';
import { useAuth } from './AuthContext';
import CallNotificationService from '../services/CallNotificationService';

const GroupCallContext = createContext();

export const GroupCallProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [groupCallState, setGroupCallState] = useState({
    isInGroupCall: false,
    roomId: null,
    participants: new Map(),
    localParticipant: null,
    isMuted: false,
    isVideoOn: true,
    isScreenSharing: false,
    activeSpeaker: null,
    callStatus: 'idle', // 'idle', 'connecting', 'connected', 'disconnected'
    error: null,
  });

  const groupCallManager = useRef(new GroupCallManager());
  const localStreamRef = useRef(null);
  const notificationService = useRef(CallNotificationService);

  // Initialize the group call manager
  useEffect(() => {
    // Set up event handlers
    groupCallManager.current.onRemoteStreamAdded = handleRemoteStreamAdded;
    groupCallManager.current.onConnectionStateChange = handleConnectionStateChange;
    groupCallManager.current.onIceCandidate = handleIceCandidate;
    
    // Initialize notification service
    notificationService.current.initialize();
    
    return () => {
      // Cleanup
      groupCallManager.current.cleanup();
      notificationService.current.cleanup();
    };
  }, []);

  // Handle remote stream added
  const handleRemoteStreamAdded = (peerId, stream) => {
    setGroupCallState(prev => {
      const participants = new Map(prev.participants);
      const participant = participants.get(peerId) || { id: peerId };
      participants.set(peerId, { ...participant, stream });
      return { ...prev, participants };
    });
  };

  // Handle connection state change
  const handleConnectionStateChange = (peerId, state) => {
    setGroupCallState(prev => {
      const participants = new Map(prev.participants);
      const participant = participants.get(peerId) || { id: peerId };
      participants.set(peerId, { ...participant, connectionState: state });
      
      // Update active speaker
      let activeSpeaker = prev.activeSpeaker;
      if (state === 'connected' && !activeSpeaker) {
        activeSpeaker = peerId;
      } else if (state === 'disconnected' && activeSpeaker === peerId) {
        activeSpeaker = null;
      }
      
      return { 
        ...prev, 
        participants,
        activeSpeaker,
        callStatus: state === 'connected' ? 'connected' : prev.callStatus
      };
    });
  };

  // Handle ICE candidate
  const handleIceCandidate = ({ candidate, peerId }) => {
    // In a real app, you would send this to the signaling server
    console.log('ICE candidate for peer:', peerId, candidate);
  };

  // Start a new group call
  const startGroupCall = async (participants, videoEnabled = true) => {
    try {
      setGroupCallState(prev => ({
        ...prev,
        callStatus: 'connecting',
        isInGroupCall: true,
        isVideoOn: videoEnabled,
      }));

      // Get local media stream
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: videoEnabled ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        } : false
      });
      
      localStreamRef.current = stream;
      
      // Create a room
      const roomId = await groupCallManager.current.createRoom(
        `room-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        currentUser.uid
      );
      
      // Add local participant
      setGroupCallState(prev => ({
        ...prev,
        roomId,
        localParticipant: {
          id: currentUser.uid,
          name: currentUser.displayName || 'You',
          isHost: true,
          stream
        },
        callStatus: 'connected'
      }));
      
      // Add other participants
      for (const participant of participants) {
        if (participant.id !== currentUser.uid) {
          await groupCallManager.current.addParticipant(participant.id);
          
          // Notify participant
          notificationService.current.showIncomingCall(
            roomId,
            currentUser.displayName || 'Incoming Group Call',
            async (action) => {
              if (action === 'accept') {
                // Handle participant acceptance
              } else if (action === 'reject') {
                // Handle participant rejection
                removeParticipant(participant.id);
              }
            }
          );
        }
      }
      
      return roomId;
      
    } catch (error) {
      console.error('Error starting group call:', error);
      setGroupCallState(prev => ({
        ...prev,
        error: error.message,
        callStatus: 'disconnected',
        isInGroupCall: false
      }));
      throw error;
    }
  };

  // Join an existing group call
  const joinGroupCall = async (roomId, videoEnabled = true) => {
    try {
      setGroupCallState(prev => ({
        ...prev,
        roomId,
        callStatus: 'connecting',
        isInGroupCall: true,
        isVideoOn: videoEnabled,
      }));

      // Get local media stream
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: videoEnabled ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        } : false
      });
      
      localStreamRef.current = stream;
      
      // Join the room
      await groupCallManager.current.joinRoom(roomId, currentUser.uid);
      
      // Update local participant
      setGroupCallState(prev => ({
        ...prev,
        localParticipant: {
          id: currentUser.uid,
          name: currentUser.displayName || 'You',
          isHost: false,
          stream
        },
        callStatus: 'connected'
      }));
      
      return true;
      
    } catch (error) {
      console.error('Error joining group call:', error);
      setGroupCallState(prev => ({
        ...prev,
        error: error.message,
        callStatus: 'disconnected',
        isInGroupCall: false
      }));
      throw error;
    }
  };

  // Leave the group call
  const leaveGroupCall = () => {
    try {
      groupCallManager.current.cleanup();
      
      // Stop local stream
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
      
      // Reset state
      setGroupCallState({
        isInGroupCall: false,
        roomId: null,
        participants: new Map(),
        localParticipant: null,
        isMuted: false,
        isVideoOn: true,
        isScreenSharing: false,
        activeSpeaker: null,
        callStatus: 'disconnected',
        error: null,
      });
      
    } catch (error) {
      console.error('Error leaving group call:', error);
      setGroupCallState(prev => ({
        ...prev,
        error: error.message
      }));
    }
  };

  // Toggle mute
  const toggleMute = () => {
    const newMuteState = !groupCallState.isMuted;
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !newMuteState;
      });
    }
    setGroupCallState(prev => ({
      ...prev,
      isMuted: newMuteState
    }));
  };

  // Toggle video
  const toggleVideo = async () => {
    const newVideoState = !groupCallState.isVideoOn;
    
    try {
      if (newVideoState && !localStreamRef.current) {
        // Enable video
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 }
          },
          audio: true
        });
        
        localStreamRef.current = stream;
        
        // Update local participant with new stream
        setGroupCallState(prev => ({
          ...prev,
          isVideoOn: true,
          localParticipant: {
            ...prev.localParticipant,
            stream
          }
        }));
        
        // Replace tracks in all peer connections
        groupCallManager.current.replaceTracks(stream);
        
      } else if (!newVideoState && localStreamRef.current) {
        // Disable video
        localStreamRef.current.getVideoTracks().forEach(track => track.stop());
        
        // Update local participant
        setGroupCallState(prev => ({
          ...prev,
          isVideoOn: false,
          localParticipant: {
            ...prev.localParticipant,
            stream: null
          }
        }));
      }
      
    } catch (error) {
      console.error('Error toggling video:', error);
      setGroupCallState(prev => ({
        ...prev,
        error: 'Failed to toggle video. Please check your camera permissions.'
      }));
    }
  };

  // Toggle screen sharing
  const toggleScreenShare = async () => {
    try {
      if (groupCallState.isScreenSharing) {
        // Stop screen sharing
        if (localStreamRef.current) {
          localStreamRef.current.getVideoTracks().forEach(track => track.stop());
        }
        
        // Restore camera if video was on
        if (groupCallState.isVideoOn) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 }
            },
            audio: true
          });
          
          localStreamRef.current = stream;
          groupCallManager.current.replaceTracks(stream);
        }
        
      } else {
        // Start screen sharing
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        
        localStreamRef.current = stream;
        groupCallManager.current.replaceTracks(stream);
        
        // Handle when user stops sharing via browser UI
        stream.getVideoTracks()[0].onended = () => {
          toggleScreenShare();
        };
      }
      
      setGroupCallState(prev => ({
        ...prev,
        isScreenSharing: !prev.isScreenSharing
      }));
      
    } catch (error) {
      console.error('Error toggling screen share:', error);
      setGroupCallState(prev => ({
        ...prev,
        error: 'Failed to share screen. Please try again.'
      }));
    }
  };

  // Remove a participant
  const removeParticipant = (participantId) => {
    if (groupCallState.localParticipant?.isHost) {
      groupCallManager.current.removeParticipant(participantId);
      
      setGroupCallState(prev => {
        const participants = new Map(prev.participants);
        participants.delete(participantId);
        return { ...prev, participants };
      });
    }
  };

  // Handle incoming group call invitation
  const handleIncomingGroupCall = (roomId, callerName, onResponse) => {
    // Show notification
    notificationService.current.showIncomingCall(
      roomId,
      `${callerName} - Group Call`,
      async (action) => {
        if (action === 'accept') {
          try {
            await joinGroupCall(roomId);
            onResponse?.('accepted');
          } catch (error) {
            onResponse?.('error', error.message);
          }
        } else {
          onResponse?.('rejected');
        }
      }
    );
  };

  return (
    <GroupCallContext.Provider
      value={{
        ...groupCallState,
        startGroupCall,
        joinGroupCall,
        leaveGroupCall,
        toggleMute,
        toggleVideo,
        toggleScreenShare,
        removeParticipant,
        handleIncomingGroupCall,
      }}
    >
      {children}
    </GroupCallContext.Provider>
  );
};

export const useGroupCall = () => {
  const context = useContext(GroupCallContext);
  if (!context) {
    throw new Error('useGroupCall must be used within a GroupCallProvider');
  }
  return context;
};

export default GroupCallContext;
