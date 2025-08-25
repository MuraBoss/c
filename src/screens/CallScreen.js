import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  FlatList, 
  Dimensions, 
  Alert 
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { 
  Ionicons, 
  MaterialIcons, 
  MaterialCommunityIcons,
  FontAwesome5,
  FontAwesome
} from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { getAuth } from 'firebase/auth';

import { useTheme } from '../contexts/ThemeContext';
import { useXP } from '../contexts/XPContext';
import { useCall, CALL_STATUS } from '../contexts/CallContext';
import { XP_ACTIONS } from '../utils/xpSystem';
import { 
  awardCallXp, 
  awardModerationXp, 
  awardCallStartXp, 
  awardCallDurationMilestoneXp 
} from '../utils/callXP';
import { logEvent } from '../utils/analytics';
import AgoraVideoCall from '../components/AgoraVideoCall';
import FloatingCallControls from '../components/FloatingCallControls';

const { width, height } = Dimensions.get('window');

const CALL_TYPES = {
  ONE_TO_ONE: 'one_to_one',
  GROUP: 'group',
  WORLD_CHAT: 'world_chat'
};

const CallScreen = ({ route, navigation }) => {
  const {
    callType = CALL_TYPES.ONE_TO_ONE,
    isMuted,
    isVideoOn,
    isFrontCamera,
    callDuration,
    callStatus,
    participants = [],
    isGroupCall,
    isHost,
    isWorldChat: isWorldChatCall,
    endCall,
    toggleMute,
    toggleVideo,
    switchCamera,
    toggleSpeaker,
    isSpeakerOn,
    muteParticipant,
    removeParticipant,
    setActiveSpeaker,
    activeSpeakerId,
    setCallType,
    toggleParticipantRole,
    startRecording,
    stopRecording,
    isRecording,
    sendChatMessage,
    raiseHand,
    lowerHand,
    isHandRaised,
    pinParticipant,
    pinnedParticipantId,
  } = useCall();
  
  // Local state for call type management
  const [currentCallType, setCurrentCallType] = useState(callType);
  const [isWorldChat, setIsWorldChat] = useState(isWorldChatCall);
  
  // Hooks
  const { currentUser } = getAuth();
  const { addXP } = useXP();
  const { colors } = useTheme();
  
  // Call state
  const [callStartTime, setCallStartTime] = useState(null);
  const [lastMilestone, setLastMilestone] = useState(0);
  const [xpAwarded, setXpAwarded] = useState(false);
  
  // Media state
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isMutedState, setIsMutedState] = useState(false);
  const [isVideoOnState, setIsVideoOnState] = useState(true);
  const [isFrontCameraState, setIsFrontCameraState] = useState(true);
  const [isSpeakerOnState, setIsSpeakerOnState] = useState(false);
  
  // UI state
  const [showParticipantsList, setShowParticipantsList] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [activeTab, setActiveTab] = useState('participants');
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [callTypeState, setCallTypeState] = useState(callType);
  const [isAudioOnly, setIsAudioOnly] = useState(callType === 'audio');
  const [isVideoOnly, setIsVideoOnly] = useState(callType === 'video');
  
  const videoRef = useRef(null);
  const localVideoRef = useRef(null);
  const screenShareRef = useRef(null);
  
  // Handle call start
  useEffect(() => {
    const startCall = async () => {
      setCallStartTime(new Date());
      
      // Award XP for starting a call
      if (!xpAwarded) {
        const xpEarned = await awardCallStartXp(callType, isGroupCall);
        if (xpEarned > 0) {
          addXP(xpEarned, XP_ACTIONS.CALL_START);
          setXpAwarded(true);
        }
      }
      
      // Log call start event
      logEvent('call_started', {
        call_type: callType,
        is_group: isGroupCall,
        is_video: isVideoOn,
      });
    };
    
    startCall();
    
    return () => {
      // Cleanup on unmount
      if (isRecording) {
        stopRecording();
      }
    };
  }, []);
  
  // Handle call duration milestones
  useEffect(() => {
    if (!callStartTime) return;
    
    const checkMilestone = () => {
      const now = new Date();
      const durationInMinutes = Math.floor((now - callStartTime) / 60000);
      
      // Check for 5-minute milestones
      if (durationInMinutes >= 5 && lastMilestone < 5) {
        awardCallDurationMilestone(5);
        setLastMilestone(5);
      } else if (durationInMinutes >= 10 && lastMilestone < 10) {
        awardCallDurationMilestone(10);
        setLastMilestone(10);
      } // Add more milestones as needed
    };
    
    const interval = setInterval(checkMilestone, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [callStartTime, lastMilestone]);
  
  // Award XP for call duration milestone
  const awardCallDurationMilestone = async (minutes) => {
    const xpEarned = await awardCallDurationMilestoneXp(minutes, callType, isGroupCall);
    if (xpEarned > 0) {
      addXP(xpEarned, XP_ACTIONS.CALL_DURATION);
      
      // Show XP earned notification
      Alert.alert(
        'XP Earned!',
        `You've earned ${xpEarned} XP for ${minutes} minutes in the call!`,
        [{ text: 'OK' }]
      );
    }
  };
  
  // Handle call end
  const handleEndCall = useCallback(() => {
    // Log call end event
    logEvent('call_ended', {
      call_type: callType,
      is_group: isGroupCall,
      duration: callDuration,
    });
    
    // End the call
    endCall();
    
    // Navigate back
    navigation.goBack();
  }, [callType, isGroupCall, callDuration, endCall, navigation]);
  
  // Toggle mute state
  const handleToggleMute = useCallback(() => {
    const newMutedState = !isMutedState;
    setIsMutedState(newMutedState);
    toggleMute(newMutedState);
  }, [isMutedState, toggleMute]);
  
  // Toggle video state
  const handleToggleVideo = useCallback(() => {
    const newVideoState = !isVideoOnState;
    setIsVideoOnState(newVideoState);
    toggleVideo(newVideoState);
  }, [isVideoOnState, toggleVideo]);
  
  // Toggle speaker state
  const handleToggleSpeaker = useCallback(() => {
    const newSpeakerState = !isSpeakerOnState;
    setIsSpeakerOnState(newSpeakerState);
    toggleSpeaker(newSpeakerState);
  }, [isSpeakerOnState, toggleSpeaker]);
  
  // Toggle camera
  const handleSwitchCamera = useCallback(() => {
    const newCameraState = !isFrontCameraState;
    setIsFrontCameraState(newCameraState);
    switchCamera();
  }, [isFrontCameraState, switchCamera]);
  
  // Toggle screen sharing
  const handleToggleScreenShare = useCallback(() => {
    const newScreenShareState = !isScreenSharing;
    setIsScreenSharing(newScreenShareState);
    // TODO: Implement screen sharing logic
  }, [isScreenSharing]);
  
  // Toggle recording
  const handleToggleRecording = useCallback(async () => {
    try {
      if (isRecording) {
        await stopRecording();
      } else {
        await startRecording();
      }
    } catch (error) {
      console.error('Error toggling recording:', error);
      Alert.alert('Error', 'Failed to toggle recording. Please try again.');
    }
  }, [isRecording, startRecording, stopRecording]);
  
  // Toggle hand raise
  const handleToggleHandRaise = useCallback(() => {
    if (isHandRaised) {
      lowerHand();
    } else {
      raiseHand();
    }
  }, [isHandRaised, raiseHand, lowerHand]);
  
  // Format call duration
  const formatCallDuration = useCallback((seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);
  
  // Render participant item
  const renderParticipantItem = useCallback(({ item }) => (
    <View style={styles.participantItem}>
      <View style={styles.participantInfo}>
        <Text style={styles.participantName}>{item.name || 'Participant'}</Text>
        {item.isMuted && <MaterialIcons name="mic-off" size={20} color="#FF3B30" />}
      </View>
      {isHost && (
        <View style={styles.participantActions}>
          <TouchableOpacity 
            onPress={() => muteParticipant(item.id, !item.isMuted)}
            style={styles.actionButton}
          >
            <MaterialIcons 
              name={item.isMuted ? 'mic-off' : 'mic'} 
              size={24} 
              color="#007AFF" 
            />
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => removeParticipant(item.id)}
            style={styles.actionButton}
          >
            <MaterialIcons name="person-remove" size={24} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  ), [isHost, muteParticipant, removeParticipant]);
  
  // Render call controls
  const renderCallControls = useCallback(() => (
    <View style={styles.controlsContainer}>
      <TouchableOpacity 
        style={[styles.controlButton, isMutedState && styles.controlButtonActive]}
        onPress={handleToggleMute}
      >
        <MaterialIcons 
          name={isMutedState ? 'mic-off' : 'mic'} 
          size={24} 
          color="white" 
        />
        <Text style={styles.controlButtonText}>{isMutedState ? 'Unmute' : 'Mute'}</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.controlButton, !isVideoOnState && styles.controlButtonActive]}
        onPress={handleToggleVideo}
      >
        <MaterialIcons 
          name={isVideoOnState ? 'videocam' : 'videocam-off'} 
          size={24} 
          color="white" 
        />
        <Text style={styles.controlButtonText}>{isVideoOnState ? 'Video On' : 'Video Off'}</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.controlButton, isSpeakerOnState && styles.controlButtonActive]}
        onPress={handleToggleSpeaker}
      >
        <Ionicons 
          name={isSpeakerOnState ? 'volume-high' : 'volume-mute'} 
          size={24} 
          color="white" 
        />
        <Text style={styles.controlButtonText}>Speaker</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.controlButton, styles.endCallButton]}
        onPress={handleEndCall}
      >
        <MaterialIcons name="call-end" size={24} color="white" />
        <Text style={[styles.controlButtonText, styles.endCallText]}>End</Text>
      </TouchableOpacity>
    </View>
  ), [
    isMutedState, 
    isVideoOnState, 
    isSpeakerOnState, 
    handleToggleMute, 
    handleToggleVideo, 
    handleToggleSpeaker, 
    handleEndCall
  ]);
  
  // Render call info
  const renderCallInfo = useCallback(() => (
    <View style={styles.callInfoContainer}>
      <Text style={styles.callStatus}>
        {callStatus === 'connecting' 
          ? 'Connecting...' 
          : callStatus === 'connected'
          ? 'Connected'
          : 'Disconnected'}
      </Text>
      {callDuration > 0 && (
        <Text style={styles.callDuration}>
          {formatCallDuration(callDuration)}
        </Text>
      )}
    </View>
  ), [callStatus, callDuration, formatCallDuration]);
  
  // Render local video preview
  const renderLocalVideo = useCallback(() => (
    <View style={styles.localVideoContainer}>
      <Video
        ref={localVideoRef}
        style={styles.localVideo}
        useNativeControls={false}
        resizeMode={ResizeMode.CONTAIN}
        isMuted={true}
        isLooping
        shouldPlay={isVideoOnState}
        source={{ uri: 'local' }}
      />
    </View>
  ), [isVideoOnState]);
  
  // Render remote videos
  const renderRemoteVideos = useCallback(() => {
    if (participants.length === 0) {
      return (
        <View style={styles.noParticipantsContainer}>
          <MaterialIcons name="people" size={64} color="#666" />
          <Text style={styles.noParticipantsText}>
            {isGroupCall ? 'Waiting for participants...' : 'Connecting...'}
          </Text>
        </View>
      );
    }
    
    return (
      <FlatList
        data={participants}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.remoteVideoContainer}>
            {item.videoTrack ? (
              <Video
                style={styles.remoteVideo}
                useNativeControls={false}
                resizeMode={ResizeMode.CONTAIN}
                source={{ uri: item.videoTrack }}
              />
            ) : (
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {item.name ? item.name.charAt(0).toUpperCase() : 'U'}
                </Text>
              </View>
            )}
            <Text style={styles.participantNameOverlay}>
              {item.name || 'Participant'}
              {item.isMuted && <MaterialIcons name="mic-off" size={16} color="white" />}
            </Text>
          </View>
        )}
        numColumns={participants.length > 1 ? 2 : 1}
        contentContainerStyle={styles.remoteVideosContainer}
      />
    );
  }, [participants, isGroupCall]);
  
  // Render the main call screen
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Main video/content area */}
      <View style={styles.contentContainer}>
        {renderRemoteVideos()}
        {isVideoOnState && renderLocalVideo()}
        {renderCallInfo()}
      </View>

      {/* Call controls */}
      {renderCallControls()}

      {/* Participants list modal */}
      <Modal
        visible={showParticipantsList}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowParticipantsList(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Participants ({participants.length + 1})
              </Text>
              <TouchableOpacity onPress={() => setShowParticipantsList(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={[{ id: 'local', name: 'You (Me)', isMuted: isMutedState }, ...participants]}
              keyExtractor={(item) => item.id}
              renderItem={renderParticipantItem}
              style={styles.participantsList}
            />
          </View>
        </View>
      </Modal>

      {/* Chat modal */}
      <Modal
        visible={showChat}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowChat(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Chat
              </Text>
              <TouchableOpacity onPress={() => setShowChat(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.chatContainer}>
              <Text style={[styles.chatPlaceholder, { color: colors.text }]}>
                Chat feature coming soon!
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* More options modal */}
      <Modal
        visible={showMoreOptions}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowMoreOptions(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                More Options
              </Text>
              <TouchableOpacity onPress={() => setShowMoreOptions(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.optionsContainer}>
              <TouchableOpacity 
                style={styles.optionButton}
                onPress={handleSwitchCamera}
              >
                <MaterialIcons 
                  name="flip-camera-ios" 
                  size={24} 
                  color={colors.text} 
                />
                <Text style={[styles.optionText, { color: colors.text }]}>
                  Switch Camera
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.optionButton}
                onPress={handleToggleScreenShare}
              >
                <MaterialIcons 
                  name={isScreenSharing ? 'stop-screen-share' : 'screen-share'} 
                  size={24} 
                  color={colors.text} 
                />
                <Text style={[styles.optionText, { color: colors.text }]}>
                  {isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.optionButton}
                onPress={handleToggleRecording}
              >
                <MaterialIcons 
                  name={isRecording ? 'fiber-manual-record' : 'radio-button-off'} 
                  size={24} 
                  color={isRecording ? '#FF3B30' : colors.text} 
                />
                <Text style={[
                  styles.optionText, 
                  { color: isRecording ? '#FF3B30' : colors.text }
                ]}>
                  {isRecording ? 'Stop Recording' : 'Record Call'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.optionButton}
                onPress={handleToggleHandRaise}
              >
                <MaterialIcons 
                  name={isHandRaised ? 'back-hand' : 'back-hand'} 
                  size={24} 
                  color={isHandRaised ? '#FF9500' : colors.text} 
                />
                <Text style={[
                  styles.optionText, 
                  { color: isHandRaised ? '#FF9500' : colors.text }
                ]}>
                  {isHandRaised ? 'Lower Hand' : 'Raise Hand'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  contentContainer: {
    flex: 1,
    position: 'relative',
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 8,
  },
  controlButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  endCallButton: {
    backgroundColor: '#FF3B30',
  },
  controlButtonText: {
    color: 'white',
    fontSize: 12,
    marginTop: 4,
  },
  endCallText: {
    color: 'white',
    fontWeight: 'bold',
  },
  callInfoContainer: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  callStatus: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  callDuration: {
    color: 'white',
    fontSize: 14,
    marginTop: 4,
  },
  localVideoContainer: {
    position: 'absolute',
    bottom: 100,
    right: 16,
    width: 120,
    height: 160,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: '#333',
  },
  localVideo: {
    flex: 1,
  },
  remoteVideosContainer: {
    flexGrow: 1,
    padding: 8,
  },
  remoteVideoContainer: {
    flex: 1,
    aspectRatio: 3/4,
    margin: 4,
    backgroundColor: '#1C1C1E',
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  remoteVideo: {
    flex: 1,
    width: '100%',
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3A3A3C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
  },
  participantNameOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    color: 'white',
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 4,
    borderRadius: 4,
    fontSize: 12,
    textAlign: 'center',
  },
  noParticipantsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noParticipantsText: {
    marginTop: 16,
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  participantsList: {
    flex: 1,
  },
  participantItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  participantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  participantName: {
    color: 'white',
    marginRight: 8,
  },
  participantActions: {
    flexDirection: 'row',
  },
  actionButton: {
    marginLeft: 12,
    padding: 8,
  },
  chatContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  chatPlaceholder: {
    fontSize: 16,
    opacity: 0.7,
  },
  optionsContainer: {
    paddingVertical: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  optionText: {
    marginLeft: 16,
    fontSize: 16,
  },
});

export default CallScreen;
  const [activeTab, setActiveTab] = useState('participants'); // 'participants' or 'permissions'
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [callTypeState, setCallTypeState] = useState(callType); // 'audio' | 'video' | 'screen'
  const [isAudioOnly, setIsAudioOnly] = useState(callType === 'audio');
  const [isVideoOnly, setIsVideoOnly] = useState(callType === 'video');
  
  const videoRef = useRef(null);
  const localVideoRef = useRef(null);
  const screenShareRef = useRef(null);
  
  // Available filters for video calls
  const videoFilters = [
    { id: 'blur', name: 'Blur', icon: 'blur' },
    { id: 'sepia', name: 'Sepia', icon: 'image-filter-vintage' },
    { id: 'grayscale', name: 'Grayscale', icon: 'image-filter-black-white' },
  ];

  // Format call duration (MM:SS)
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Render call status message
  const renderStatusMessage = () => {
    switch (callStatus) {
      case CALL_STATUS.CALLING:
        return isGroupCall ? 'Starting group call...' : 'Calling...';
      case CALL_STATUS.RINGING:
        return isGroupCall ? 'Ringing group...' : 'Ringing...';
      case CALL_STATUS.IN_PROGRESS:
        return isGroupCall 
          ? `In call with ${participants.length - 1} ${participants.length === 2 ? 'person' : 'people'}`
          : formatDuration(callDuration);
      case CALL_STATUS.ENDED:
        return 'Call ended';
      default:
        return '';
    }
  };
  
  // Video container styles
  const videoContainerStyle = {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  };
  
  // Participants strip for group calls
  const participantsStripStyle = {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingVertical: 10,
  };

  // Group participants by their state
  const localParticipant = participants.find(p => p.isLocal);
  const remoteParticipants = participants.filter(p => !p.isLocal);
  const activeSpeaker = participants.find(p => p.id === activeSpeakerId) || remoteParticipants[0];

  // Render participant video or avatar with call type awareness
  const renderParticipant = (participant, { isLarge = false, isInGrid = false } = {}) => {
    const isLocal = participant.id === 'local';
    const isSpeaking = activeSpeakerId === participant.id;
    const isHost = participant.isHost;
    const isMuted = participant.isMuted;
    const isVideoOn = participant.isVideoOn;
    
    // Determine container style based on call type and participant state
    const containerStyle = [
      styles.participantContainer,
      isLarge && styles.largeParticipantContainer,
      isInGrid && styles.gridParticipantContainer,
      isSpeaking && styles.speakingContainer,
      isLocal && styles.localParticipantContainer
    ];
    
    // Determine video/avatar container style
    const mediaContainerStyle = [
      styles.mediaContainer,
      isLarge ? styles.largeMediaContainer : styles.smallMediaContainer,
      isSpeaking && styles.speakingMediaContainer
    ];
    
    // Determine name/status container style
    const infoContainerStyle = [
      styles.infoContainer,
      isLarge && styles.largeInfoContainer,
      isInGrid && styles.gridInfoContainer
    ];

    // Get appropriate avatar or video content
    const renderMediaContent = () => {
      if (isVideoOn) {
        return (
          <VideoTrackView 
            style={styles.videoTrack}
            trackId={participant.videoTrackId}
            mirror={isLocal}
          />
        );
      }
      
      // Fallback avatar
      return (
        <View style={[styles.avatarContainer, isLarge && styles.largeAvatarContainer]}>
          <Text style={[styles.avatarText, isLarge && styles.largeAvatarText]}>
            {participant.name?.[0]?.toUpperCase() || 'U'}
          </Text>
        </View>
      );
    };

    // Render action buttons for host controls
    const renderActionButtons = () => {
      if (isLocal || !isCurrentUserHost) return null;
      
      return (
        <View style={styles.participantActions}>
          <TouchableOpacity
            style={[styles.actionButton, isMuted && styles.actionButtonActive]}
            onPress={() => handleParticipantAction(participant.id, 'mute')}
          >
            <Ionicons 
              name={isMuted ? 'mic-off' : 'mic'}
              size={16}
              color={isMuted ? '#FF3B30' : '#FFFFFF'}
            />
          </TouchableOpacity>
          
          {!isHost && (
            <>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleParticipantAction(participant.id, 'makeHost')}
              >
                <Ionicons name="crown" size={16} color="#FFCC00" />
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.actionButton, styles.removeButton]}
                onPress={() => handleParticipantAction(participant.id, 'remove')}
              >
                <Ionicons name="person-remove" size={16} color="#FF3B30" />
              </TouchableOpacity>
            </>
          )}
        </View>
      );
    };

    return (
      <View style={containerStyle}>
        <View style={mediaContainerStyle}>
          {renderMediaContent()}
          
          {/* Overlay for participant info */}
          <View style={styles.participantOverlay}>
            <View style={styles.participantInfo}>
              <Text 
                style={[styles.participantName, isLarge && styles.largeParticipantName]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {isLocal ? 'You' : participant.name}
                {isHost && ' '}
              </Text>
              
              {/* Status indicators */}
              <View style={styles.statusIndicators}>
                {isMuted && (
                  <View style={styles.statusIndicator}>
                    <Ionicons name="mic-off" size={12} color="#FF3B30" />
                  </View>
                )}
                {!isVideoOn && (
                  <View style={styles.statusIndicator}>
                    <Ionicons name="videocam-off" size={12} color="#FFFFFF" />
                  </View>
                )}
                {isSpeaking && (
                  <View style={[styles.statusIndicator, styles.speakingIndicator]}>
                    <Ionicons name="volume-high" size={12} color="#4CD964" />
                  </View>
                )}
              </View>
            </View>
            
            {renderActionButtons()}
          </View>
        </View>
        
        {/* Additional info for large participant view */}
        {isLarge && (
          <View style={infoContainerStyle}>
            <Text style={styles.participantRole}>
              {isHost ? 'Host' : 'Participant'}
              {isLocal && ' (You)'}
            </Text>
            
            {participant.permissions && (
              <View style={styles.permissionsContainer}>
                <Text style={styles.permissionsTitle}>Permissions:</Text>
                <View style={styles.permissionsList}>
                  <Text style={styles.permissionItem}>
                    {participant.permissions.canPublishVideo ? ' Video' : ' Video'}
                  </Text>
                  <Text style={styles.permissionItem}>
                    {participant.permissions.canShareScreen ? ' Screen' : ' Screen'}
                  </Text>
                  <Text style={styles.permissionItem}>
                    {participant.permissions.canPublishAudio ? ' Audio' : ' Audio'}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  // Render the main call UI based on call type
  const renderCallUI = () => {
    switch (currentCallType) {
      case CALL_TYPES.ONE_TO_ONE:
        return renderOneOnOneUI();
      case CALL_TYPES.GROUP:
        return renderGroupCallUI();
      case CALL_TYPES.WORLD_CHAT:
        return renderWorldChatUI();
      default:
        return null;
    }
  };

  // 1:1 Call UI
  const renderOneOnOneUI = () => {
    const remoteParticipant = participants.find(p => p.id !== 'local');
    
    return (
      <View style={styles.oneOnOneContainer}>
        {/* Remote participant */}
        {remoteParticipant ? (
          renderParticipant(remoteParticipant, { isLarge: true })
        ) : (
          <View style={styles.waitingForParticipant}>
            <Ionicons name="person" size={48} color="#666" />
            <Text style={styles.waitingText}>Waiting for participant to join...</Text>
          </View>
        )}
        
        {/* Local participant preview */}
        <View style={styles.localPreviewContainer}>
          {renderParticipant(participants.find(p => p.id === 'local'), { isLarge: false })}
        </View>
      </View>
    );
  };

  // Group Call UI
  const renderGroupCallUI = () => {
    const localParticipant = participants.find(p => p.id === 'local');
    const remoteParticipants = participants.filter(p => p.id !== 'local');
    
    return (
      <View style={styles.groupCallContainer}>
        {/* Active speaker or grid view */}
        {activeSpeakerId ? (
          <View style={styles.activeSpeakerContainer}>
            {renderParticipant(
              participants.find(p => p.id === activeSpeakerId) || remoteParticipants[0],
              { isLarge: true }
            )}
          </View>
        ) : (
          <FlatList
            data={remoteParticipants}
            keyExtractor={item => item.id}
            numColumns={2}
            contentContainerStyle={styles.participantsGrid}
            renderItem={({ item }) => renderParticipant(item, { isInGrid: true })}
          />
        )}
        
        {/* Local participant strip */}
        <View style={styles.participantsStrip}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.participantsStripContent}
          >
            {localParticipant && (
              <View style={styles.participantStripItem}>
                {renderParticipant(localParticipant, { isLarge: false })}
              </View>
            )}
            {remoteParticipants
              .filter(p => p.id !== activeSpeakerId)
              .map(participant => (
                <View key={participant.id} style={styles.participantStripItem}>
                  {renderParticipant(participant, { isLarge: false })}
                </View>
              ))}
          </ScrollView>
        </View>
      </View>
    );
  };

  // World Chat UI
  const renderWorldChatUI = () => {
    const featuredParticipant = participants.find(p => p.isFeatured) || participants[0];
    const otherParticipants = participants.filter(
      p => p.id !== featuredParticipant?.id && p.id !== 'local'
    );
    
    return (
      <View style={styles.worldChatContainer}>
        {/* Featured participant */}
        {featuredParticipant && (
          <View style={styles.featuredParticipant}>
            {renderParticipant(featuredParticipant, { isLarge: true })}
          </View>
        )}
        
        {/* Participants grid */}
        <View style={styles.worldChatGrid}>
          {otherParticipants.map(participant => (
            <View key={participant.id} style={styles.worldChatParticipant}>
              {renderParticipant(participant, { isLarge: false })}
            </View>
          ))}
        </View>
        
        {/* Local participant preview */}
        <View style={styles.worldChatLocalPreview}>
          {renderParticipant(participants.find(p => p.id === 'local'), { isLarge: false })}
        </View>
      </View>
    );
  };

  // Add these styles to your StyleSheet
  const styles = StyleSheet.create({
    // Base participant styles
    participantContainer: {
      backgroundColor: '#1E1E1E',
      borderRadius: 12,
      overflow: 'hidden',
      margin: 4,
    },
    largeParticipantContainer: {
      flex: 1,
      margin: 0,
    },
    gridParticipantContainer: {
      width: '48%',
      aspectRatio: 1,
    },
    localParticipantContainer: {
      borderWidth: 2,
      borderColor: '#4A90E2',
    },
    speakingContainer: {
      borderWidth: 2,
      borderColor: '#4CD964',
    },
    
    // Media container styles
    mediaContainer: {
      width: '100%',
      height: '100%',
      position: 'relative',
    },
    largeMediaContainer: {
      aspectRatio: 16/9,
    },
    smallMediaContainer: {
      aspectRatio: 1,
    },
    speakingMediaContainer: {
      borderBottomWidth: 4,
      borderBottomColor: '#4CD964',
    },
    
    // Avatar styles
    avatarContainer: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: '#2D2D2D',
      justifyContent: 'center',
      alignItems: 'center',
    },
    largeAvatarContainer: {
      backgroundColor: '#1A1A1A',
    },
    avatarText: {
      color: '#FFFFFF',
      fontSize: 24,
      fontWeight: 'bold',
    },
    largeAvatarText: {
      fontSize: 48,
    },
    
    // Participant info overlay
    participantOverlay: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'flex-end',
      padding: 8,
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    participantInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    participantName: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
      marginRight: 8,
      flexShrink: 1,
    },
    largeParticipantName: {
      fontSize: 16,
    },
    
    // Status indicators
    statusIndicators: {
      flexDirection: 'row',
    },
    statusIndicator: {
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 4,
    },
    speakingIndicator: {
      backgroundColor: 'rgba(76, 217, 100, 0.8)',
    },
    
    // Action buttons
    participantActions: {
      flexDirection: 'row',
      marginLeft: 'auto',
    },
    actionButton: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      marginLeft: 4,
    },
    actionButtonActive: {
      backgroundColor: 'rgba(255, 59, 48, 0.3)',
    },
    removeButton: {
      backgroundColor: 'rgba(255, 59, 48, 0.6)',
    },
    
    // Call type specific containers
    oneOnOneContainer: {
      flex: 1,
      backgroundColor: '#000000',
    },
    groupCallContainer: {
      flex: 1,
      backgroundColor: '#121212',
    },
    worldChatContainer: {
      flex: 1,
      backgroundColor: '#0A0A0A',
    },
    
    // Local preview containers
    localPreviewContainer: {
      position: 'absolute',
      bottom: 20,
      right: 20,
      width: 100,
      height: 150,
      borderRadius: 8,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: '#4A90E2',
    },
    worldChatLocalPreview: {
      position: 'absolute',
      bottom: 20,
      right: 20,
      width: 80,
      height: 120,
      borderRadius: 8,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: '#4A90E2',
    },
    
    // Group call specific
    activeSpeakerContainer: {
      flex: 1,
      backgroundColor: '#000000',
    },
    participantsGrid: {
      padding: 8,
      justifyContent: 'space-between',
    },
    participantsStrip: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 120,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      paddingVertical: 8,
    },
    participantsStripContent: {
      paddingHorizontal: 8,
    },
    participantStripItem: {
      width: 80,
      height: 100,
      marginHorizontal: 4,
    },
    
    // World chat specific
    featuredParticipant: {
      height: '40%',
      backgroundColor: '#1A1A1A',
    },
    worldChatGrid: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      padding: 8,
    },
    worldChatParticipant: {
      width: '32%',
      aspectRatio: 1,
      marginBottom: 8,
    },
    
    // Empty states
    waitingForParticipant: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#1A1A1A',
    },
    waitingText: {
      color: '#666666',
      marginTop: 16,
      textAlign: 'center',
      paddingHorizontal: 32,
    },
    
    // Info container for large participant view
    infoContainer: {
      padding: 12,
    },
    largeInfoContainer: {
      backgroundColor: '#1E1E1E',
    },
    gridInfoContainer: {
      padding: 8,
    },
    participantRole: {
      color: '#888888',
      fontSize: 12,
      marginBottom: 8,
    },
    
    // Permissions
    permissionsContainer: {
      marginTop: 8,
    },
    permissionsTitle: {
      color: '#888888',
      fontSize: 12,
      marginBottom: 4,
    },
    permissionsList: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    permissionItem: {
      color: '#CCCCCC',
      fontSize: 12,
      marginRight: 12,
      marginBottom: 4,
    },
  });

  // Video track styles
  const videoStyle = [
    styles.videoTrack,
    isLarge ? styles.largeVideoTrack : styles.smallVideoTrack,
    {
        backgroundColor: colors.surface,
        borderColor: isSpeaking ? colors.primary : 'transparent',
        borderWidth: isSpeaking ? 2 : 0,
      },
      isLocal && styles.localVideo
    ];

    return (
      <View key={participant.id} style={videoStyle}>
        {participant.stream ? (
          <Video
            ref={isLocal ? localVideoRef : videoRef}
            style={styles.videoElement}
            source={{ uri: participant.stream.toURL() }}
            useNativeControls={false}
            resizeMode={ResizeMode.CONTAIN}
            isLooping
            shouldPlay
            isMuted={isLocal || participant.isMuted}
          />
        ) : (
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={isLarge ? 80 : 40} color={colors.text} />
            <Text style={[styles.participantName, { color: colors.text }]}>
              {isLocal ? 'You' : participant.name || 'Participant'}
            </Text>
            {participant.isMuted && (
              <View style={styles.mutedIndicator}>
                <MaterialIcons name="mic-off" size={16} color="white" />
              </View>
            )}
          </View>
        )}
        {!isLocal && isHost && (
          <View style={styles.participantActions}>
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={() => muteParticipant(participant.id, !participant.isMuted)}
            >
              <MaterialIcons 
                name={participant.isMuted ? 'mic-off' : 'mic'} 
                size={16} 
                color="white" 
              />
            </TouchableOpacity>
            {isGroupCall && (
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: colors.error }]}
                onPress={() => removeParticipant(participant.id)}
              >
                <MaterialIcons name="person-remove" size={16} color="white" />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  // Handle call type changes
  const handleCallTypeChange = async (type) => {
    try {
      // If switching to/from screen share
      if (type === 'screen' && !isScreenSharing) {
        const hasPermission = await requestScreenSharingPermission();
        if (!hasPermission) return;
        await startScreenSharing();
      } else if (currentCallType === 'screen' && type !== 'screen') {
        await stopScreenSharing();
      }
      
      // Update call type in state
      setCurrentCallType(type);
      
      // Update video/audio states based on call type
      if (type === 'audio') {
        await toggleVideo(false);
      } else if (type === 'video' && !isVideoOn) {
        await toggleVideo(true);
      }
      
      // Notify parent component of call type change
      setCallType(type);
      
    } catch (error) {
      console.error('Error changing call type:', error);
      Alert.alert('Error', 'Failed to change call type. Please try again.');
    }
  };
  
  // Toggle chat visibility
  const toggleChat = () => {
    setShowChat(!showChat);
    if (showParticipantsList) setShowParticipantsList(false);
  };
  
  // Handle raise hand action
  const handleRaiseHand = () => {
    if (isHandRaised) {
      lowerHand();
    } else {
      raiseHand();
    }
  };
  
  // Handle pinning a participant
  const handlePinParticipant = (participantId) => {
    if (pinnedParticipantId === participantId) {
      pinParticipant(null);
    } else {
      pinParticipant(participantId);
    }
  };
  
  // Handle sending chat message
  const handleSendMessage = () => {
    if (chatMessage.trim()) {
      sendChatMessage({
        id: Date.now().toString(),
        senderId: currentUser.id,
        senderName: currentUser.name,
        text: chatMessage,
        timestamp: new Date().toISOString(),
      });
      setChatMessage('');
    }
  };

  const requestScreenSharingPermission = async () => {
    // Implementation for requesting screen sharing permissions
    // This would typically use expo-screen-capture or similar
    try {
      const { status } = await ScreenCapture.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting screen sharing permission:', error);
      return false;
    }
  };

  const startScreenSharing = async () => {
    try {
      setIsScreenSharing(true);
      // Additional logic to start screen sharing
      // This would typically use expo-screen-capture or similar
      await ScreenCapture.startScreenCaptureAsync();
    } catch (error) {
      console.error('Error starting screen sharing:', error);
      throw error;
    }
  };

  const stopScreenSharing = async () => {
    try {
      setIsScreenSharing(false);
      // Additional logic to stop screen sharing
      await ScreenCapture.stopScreenCaptureAsync();
    } catch (error) {
      console.error('Error stopping screen sharing:', error);
      throw error;
    }
  };

  const toggleFilter = (filterId) => {
    setActiveFilters(prev => 
      prev.includes(filterId)
        ? prev.filter(id => id !== filterId)
        : [...prev, filterId]
    );
  };

  const handleParticipantAction = (participantId, action) => {
    switch (action) {
      case 'mute':
        muteParticipant(participantId, !isMutedState);
        break;
      case 'remove':
        removeParticipant(participantId);
        break;
      case 'makeHost':
        // Implement make host logic
        break;
      default:
        break;
    }
  };

  const handleEndCall = async () => {
    try {
      const auth = getAuth();
      const currentUserId = auth.currentUser?.uid;
      const durationInSeconds = callDuration;
      const durationInMinutes = Math.floor(durationInSeconds / 60);
      
      // Only show confirmation if call was significant
      if (durationInSeconds > 30) {
        const userConfirmed = await new Promise(resolve => {
          Alert.alert(
            'End Call',
            'Are you sure you want to end the call?',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { 
                text: 'End Call', 
                onPress: () => resolve(true),
                style: 'destructive' 
              },
            ]
          );
        });
        
        if (!userConfirmed) return;
      }
      
      // End the call first to ensure clean disconnection
      if (endCall) {
        await endCall();
      }
      
      // Award XP for call participation if call was long enough
      if (durationInSeconds >= 30 && currentUserId) {
        try {
          const xpEarned = await awardCallXp(
            durationInSeconds,
            currentCallType,
            participants.length,
            addXP,
            currentUserId
          );
          
          // Show call ended feedback with XP earned
          const message = xpEarned > 0
            ? `Call duration: ${formatTime(durationInSeconds)}\n\nYou earned ${xpEarned} XP!`
            : `Call duration: ${formatTime(durationInSeconds)}`;
            
          Alert.alert(
            'Call Ended',
            message,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
          
        } catch (error) {
          console.error('Error awarding call XP:', error);
          // Still show call ended feedback even if XP fails
          Alert.alert(
            'Call Ended',
            `Call duration: ${formatTime(durationInSeconds)}`,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        }
      } else {
        // Short call, just show duration
        Alert.alert(
          'Call Ended',
          `Call duration: ${formatTime(durationInSeconds)}`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
      
      // Navigate back after showing the alert
      navigation.goBack();
    setParticipants(prev => 
      prev.map(p => 
        p.id === participantId 
          ? { ...p, permissions: { ...p.permissions, ...permissions } } 
          : p
      )
    );
    // Update server with new permissions
  };

  // Handle participant action (mute, remove, etc.)
  const handleParticipantAction = (participantId, action) => {
    switch (action) {
      case 'mute':
        toggleParticipantMute(participantId);
        break;
    }
  };

  // Render participant list modal with enhanced controls
  const renderParticipantList = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showParticipantsList}
      onRequestClose={() => setShowParticipantsList(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {isGroupCall ? 'Participants' : 'Call Info'}
            </Text>
            <TouchableOpacity onPress={() => setShowParticipantsList(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'participants' && styles.activeTab]}
              onPress={() => setActiveTab('participants')}
            >
              <Text style={[styles.tabText, { color: colors.text }]}>
                Participants ({participants.length})
              </Text>
            </TouchableOpacity>
            {isHost && (
              <TouchableOpacity
                style={[styles.tab, activeTab === 'controls' && styles.activeTab]}
                onPress={() => setActiveTab('controls')}
              >
                <Text style={[styles.tabText, { color: colors.text }]}>Controls</Text>
              </TouchableOpacity>
            )}
          </View>
          
          <ScrollView style={styles.participantList}>
            {activeTab === 'participants' ? (
              participants.map(participant => (
                <View key={participant.id} style={styles.participantItem}>
                  <View style={styles.participantInfo}>
                    <Text style={[styles.participantName, { color: colors.text }]}>
                      {participant.name}
                    </Text>
                    {participant.isHost && (
                      <Text style={styles.hostLabel}>Host</Text>
                    )}
                    {participant.isMuted && (
                      <Ionicons name="mic-off" size={16} color="#ff3b30" style={styles.statusIcon} />
                    )}
                  </View>
                  {isHost && participant.id !== currentUser?.id && (
                    <View style={styles.participantActions}>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleParticipantAction(participant.id, 'mute')}
                      >
                        <Ionicons 
                          name={participant.isMuted ? 'mic' : 'mic-off'} 
                          size={20} 
                          color={colors.text} 
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleParticipantAction(participant.id, 'makeHost')}
                      >
                        <Ionicons 
                          name="shield" 
                          size={20} 
                          color={colors.primary} 
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleParticipantAction(participant.id, 'remove')}
                      >
                        <Ionicons 
                          name="person-remove" 
                          size={20} 
                          color="#ff3b30" 
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleParticipantAction(participant.id, 'allowVideo')}
                      >
                        <Ionicons 
                          name="videocam" 
                          size={20} 
                          color={colors.text} 
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleParticipantAction(participant.id, 'allowScreenShare')}
                      >
                        <Ionicons 
                          name="desktop" 
                          size={20} 
                          color={colors.text} 
                        />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            ) : (
              <View style={styles.controlsTab}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Call Settings
                </Text>
                <View style={styles.settingItem}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>
                    Allow participants to unmute themselves
                  </Text>
                  <Switch
                    value={true} // This would come from your state
                    onValueChange={(value) => {}}
                  />
                </View>
                <View style={styles.settingItem}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>
                    Allow screen sharing
                  </Text>
                  <Switch
                    value={isScreenSharingEnabled} // This would come from your state
                    onValueChange={(value) => {}}
                  />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 20 }]}>
                  Advanced
                </Text>
                <TouchableOpacity style={styles.advancedButton}>
                  <Text style={{ color: colors.primary }}>Configure Waiting Room</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // Participant Management Styles
  const participantStyles = StyleSheet.create({
    participantItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    participantInfo: {
      flex: 1,
      marginLeft: 12,
    },
    participantName: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '500',
    },
    participantStatus: {
      color: 'rgba(255,255,255,0.6)',
      fontSize: 14,
      marginTop: 2,
    },
    hostBadge: {
      backgroundColor: 'rgba(255, 204, 0, 0.2)',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
      marginLeft: 8,
    },
    hostText: {
      color: '#FFCC00',
      fontSize: 12,
      fontWeight: '600',
    },
    actionButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.1)',
      justifyContent: 'center',
      alignItems: 'center',
      marginLeft: 8,
    },
    actionButtonDisabled: {
      opacity: 0.5,
    },
    permissionBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    permissionText: {
      fontSize: 12,
      color: 'rgba(255,255,255,0.6)',
      marginLeft: 4,
    },
  });

  // Add these styles to your StyleSheet
  const styles = StyleSheet.create({
    // ...

    // Call Type Specific Styles
    oneOnOneContainer: {
      flex: 1,
      backgroundColor: '#000',
    },
    mainParticipantVideo: {
      flex: 1,
      backgroundColor: '#000',
    },
    videoGrid: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 8,
    },
    localVideoContainer: {
      position: 'absolute',
      bottom: 20,
      right: 20,
      width: 120,
      height: 180,
      borderRadius: 10,
      overflow: 'hidden',
      backgroundColor: 'rgba(0,0,0,0.5)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.3)',
    },
    statusBar: {
      position: 'absolute',
      top: Platform.OS === 'ios' ? 50 : 30,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 20,
      zIndex: 10,
    },
    statusText: {
      fontSize: 16,
      fontWeight: '600',
      backgroundColor: 'rgba(0,0,0,0.5)',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      overflow: 'hidden',
    },
    raisedHandBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      marginLeft: 8,
    },
    raisedHandText: {
      color: '#fff',
      fontSize: 12,
      marginLeft: 4,
      fontWeight: '500',
    },
    participantListButton: {
      position: 'absolute',
      top: Platform.OS === 'ios' ? 50 : 30,
      right: 20,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10,
    },
    participantCountBadge: {
      position: 'absolute',
      top: -4,
      right: -4,
      backgroundColor: '#ff3b30',
      width: 18,
      height: 18,
      borderRadius: 9,
      justifyContent: 'center',
      alignItems: 'center',
    },
    participantCountText: {
      color: '#fff',
      fontSize: 10,
      fontWeight: 'bold',
    },
    chatButton: {
      position: 'absolute',
      top: Platform.OS === 'ios' ? 110 : 90,
      right: 20,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10,
    },
    chatContainer: {
      position: 'absolute',
      bottom: 180,
      right: 20,
      width: 300,
      height: 400,
      borderRadius: 12,
      overflow: 'hidden',
      zIndex: 20,
      elevation: 5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
    chatHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    chatTitle: {
      fontSize: 18,
      fontWeight: '600',
    },
    chatMessages: {
      flex: 1,
      padding: 16,
    },
    noMessagesText: {
      textAlign: 'center',
      marginTop: 20,
      color: '#888',
    },
    chatInputContainer: {
      flexDirection: 'row',
      padding: 12,
      borderTopWidth: 1,
      alignItems: 'center',
    },
    chatInput: {
      flex: 1,
      borderWidth: 1,
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 10,
      marginRight: 8,
      fontSize: 16,
    },
    sendButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
    },
    filtersContainer: {
      position: 'absolute',
      bottom: 180,
      left: 20,
      right: 20,
      borderRadius: 12,
      padding: 16,
      zIndex: 20,
      elevation: 5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
    filtersTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 12,
    },
    filterButton: {
      width: 80,
      height: 100,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.1)', 
      marginRight: 12,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: 'transparent',
    },
    filterText: {
      marginTop: 8,
      fontSize: 12,
      textAlign: 'center',
    },
    // Participant list styles
    participantList: {
      // ...
    },
  });

  // Toggle mute for a participant with permission check and XP rewards
  const toggleParticipantMute = async (participantId, forceMute = null) => {
    try {
      const participant = participants.find(p => p.id === participantId);
      if (!participant) {
        console.log('Participant not found:', participantId);
        return;
      }
      
      const newMuteState = forceMute !== null ? forceMute : !participant.isMuted;
      
      try {
        // Update participant mute state
        await muteParticipant(participantId, newMuteState);
        
        // Log the mute action
        logEvent('call_participant_mute_toggled', {
          participant_id: participantId,
          is_muted: newMuteState,
          call_type: currentCallType,
          is_host: isHost,
          user_id: currentUser?.uid,
          timestamp: new Date().toISOString()
        });
        
        // If muting someone, show feedback and award XP for moderation
        if (newMuteState && isHost) {
          try {
            const xpEarned = await awardModerationXp(
              'mute',
              participantId,
              currentCallType,
              addXP
            );
            
            // Show feedback with XP earned if any
            Alert.alert(
              'Participant Muted',
              xpEarned > 0 
                ? `${participant.name || 'Participant'} has been muted.\n\n+${xpEarned} XP for moderation`
                : `${participant.name || 'Participant'} has been muted`,
              [{ text: 'OK' }]
            );
          } catch (xpError) {
            console.error('Error awarding moderation XP:', xpError);
            // Fallback to basic feedback if XP fails
            Alert.alert(
              'Participant Muted',
              `${participant.name || 'Participant'} has been muted`,
              [{ text: 'OK' }]
            );
          }
        } else if (!newMuteState) {
          // Participant was unmuted
          Alert.alert(
            'Participant Unmuted',
            `${participant.name || 'Participant'} can now speak`,
            [{ text: 'OK' }]
          );
        }
      } catch (muteError) {
        console.error('Error updating mute state:', muteError);
        throw new Error('Failed to update mute status');
      }
    } catch (error) {
      console.error('Error in toggleParticipantMute:', error);
      Alert.alert(
        'Error', 
        error.message || 'Failed to update participant mute status'
      );
    }
  };

  // Handle call end with XP rewards
  const handleEndCall = useCallback(async () => {
    try {
      // Calculate call duration in minutes
      const endTime = new Date();
      const durationInSeconds = callDuration;
      const durationInMinutes = Math.floor(durationInSeconds / 60);

      // Only show confirmation if call was significant
      if (durationInSeconds > 30) {
        const userConfirmed = await new Promise(resolve => {
          Alert.alert(
            'End Call',
            'Are you sure you want to end the call?',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { 
                text: 'End Call', 
                onPress: () => resolve(true),
                style: 'destructive' 
              },
            ]
          );
        });
        
        if (!userConfirmed) return;
      }

      // Award XP for call participation if call was long enough
      if (durationInSeconds >= 30 && currentUser?.uid) {
        try {
          const xpEarned = await awardCallXp(
            durationInSeconds,
            currentCallType,
            participants.length,
            addXP,
            currentUser.uid
          );
          
          // Show call ended feedback with XP earned
          const message = xpEarned > 0
            ? `Call duration: ${formatTime(durationInSeconds)}\n\nYou earned ${xpEarned} XP!`
            : `Call duration: ${formatTime(durationInSeconds)}`;
            
          Alert.alert(
            'Call Ended',
            message,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
          
        } catch (error) {
          console.error('Error awarding call XP:', error);
          // Still show call ended feedback even if XP fails
          Alert.alert(
            'Call Ended',
            `Call duration: ${formatTime(durationInSeconds)}`,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        }
      } else {
        // Short call, just show duration
        Alert.alert(
          'Call Ended',
          `Call duration: ${formatTime(durationInSeconds)}`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
      
      // End the call
      if (endCall) {
        await endCall();
      }
      
      // Navigate back
      navigation.goBack();
      
    } catch (error) {
      console.error('Error ending call:', error);
      Alert.alert('Error', 'Failed to end call. Please try again.');
    }
  }, [callDuration, currentCallType, participants.length, currentUser?.uid, addXP, navigation, endCall]);

  return (
    // ...
  );
};

const styles = StyleSheet.create({
  localVideoContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 120,
    height: 180,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  statusBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    overflow: 'hidden',
  },
  raisedHandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  raisedHandText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  participantListButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  participantCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ff3b30',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  participantCountText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  chatButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 110 : 90,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  chatContainer: {
    position: 'absolute',
    bottom: 180,
    right: 20,
    width: 300,
    height: 400,
    borderRadius: 12,
    overflow: 'hidden',
    zIndex: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  chatTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  chatMessages: {
    flex: 1,
    padding: 16,
  },
  noMessagesText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#888',
  },
  chatInputContainer: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    fontSize: 16,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filtersContainer: {
    position: 'absolute',
    bottom: 180,
    left: 20,
    right: 20,
    borderRadius: 12,
    padding: 16,
    zIndex: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  filterButton: {
    width: 80,
    height: 100,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)', 
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  filterText: {
    marginTop: 8,
    fontSize: 12,
    textAlign: 'center',
  },
  // Participant list styles
  participantList: {
    flex: 1,
    padding: 16,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  participantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  participantStatus: {
    fontSize: 12,
    opacity: 0.7,
  },
  participantIcon: {
    marginRight: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  participantActions: {
    flexDirection: 'row',
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  
  // Call Controls Container
  callControlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 30,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 15,
  },
  controlButtonContainer: {
    alignItems: 'center',
    marginHorizontal: 4,
    width: 60,
  },
  controlButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  controlButtonActive: {
    // Active state styles are now inline for better theming
  },
  controlText: {
    fontSize: 12,
    color: 'white',
    textAlign: 'center',
  },
  endCallButton: {
    backgroundColor: '#FF3B30',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  blurContainer: {
    padding: 15,
    paddingBottom: 0,
  },
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 30,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 15,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 10,
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 5,
  },
  controlButtonActive: {
    backgroundColor: 'rgba(255, 59, 48, 0.3)',
  },
  endCallButton: {
    backgroundColor: '#ff3b30',
  },
  controlText: {
    color: 'white',
    fontSize: 12,
    marginTop: 5,
  },
  
  // Call type selector styles
  callTypeSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 20,
    padding: 4,
    marginHorizontal: 20,
  },
  callTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 16,
    marginHorizontal: 2,
  },
  activeCallType: {
    backgroundColor: 'rgba(0, 122, 255, 0.8)',
  },
  callTypeText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '500',
  },
  
  // Call controls styles
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 30,
  },
  blurContainer: {
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 4,
  },
  controlButtonActive: {
    backgroundColor: 'rgba(255, 59, 48, 0.8)',
  },
  endCallButton: {
    backgroundColor: '#ff3b30',
  },
  controlText: {
    fontSize: 12,
    marginTop: 4,
  },
    // Existing styles...
    // ... existing styles ...
    // Call type indicator styles
    callTypeIndicator: {
      position: 'absolute',
      top: Platform.OS === 'ios' ? 50 : 30,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10,
    },
    callTypeText: {
      fontSize: 16,
      fontWeight: '600',
      textAlign: 'center',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      overflow: 'hidden',
    },
    hostBadge: {
      position: 'absolute',
      right: 20,
      backgroundColor: '#007AFF',
      color: 'white',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
      fontSize: 12,
      fontWeight: 'bold',
    },
    
    // Chat panel styles
    chatContainer: {
      position: 'absolute',
      bottom: 100,
      right: 20,
      width: 300,
      height: 400,
      borderRadius: 12,
      overflow: 'hidden',
      zIndex: 20,
      elevation: 5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
    chatHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    chatTitle: {
      fontSize: 16,
      fontWeight: '600',
    },
    chatMessages: {
      flex: 1,
      padding: 12,
    },
    chatInputContainer: {
      flexDirection: 'row',
      padding: 12,
      borderTopWidth: 1,
      borderTopColor: 'rgba(0,0,0,0.1)',
    },
    chatInput: {
      flex: 1,
      borderWidth: 1,
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 8,
      marginRight: 8,
    },
    sendButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
    },
    
    // Modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      maxHeight: '80%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
    },
    tabContainer: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(0,0,0,0.1)',
      marginBottom: 15,
    },
    tab: {
      paddingVertical: 10,
      marginRight: 20,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    activeTab: {
      borderBottomColor: '#007AFF',
    },
    tabText: {
      fontSize: 16,
      fontWeight: '500',
    },
    participantList: {
      maxHeight: 300,
    },
    participantItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    participantInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    participantName: {
      marginRight: 8,
      fontSize: 16,
    },
    hostLabel: {
      backgroundColor: 'rgba(0, 122, 255, 0.1)',
      color: '#007AFF',
      fontSize: 12,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
      marginRight: 8,
    },
    statusIcon: {
      marginRight: 8,
    },
    participantActions: {
      flexDirection: 'row',
    },
    actionButton: {
      padding: 8,
      marginLeft: 8,
    },
    controlsTab: {
      paddingVertical: 10,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 15,
    },
    settingItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    settingLabel: {
      flex: 1,
      marginRight: 10,
    },
    advancedButton: {
      paddingVertical: 12,
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    container: {
      flex: 1,
      position: 'relative',
      backgroundColor: '#000',
    },
    controlsContainer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      padding: 16,
      paddingBottom: Platform.OS === 'ios' ? 30 : 16,
    },
    callTypeContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: 16,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: 20,
      padding: 4,
    },
    callTypeButton: {
      padding: 8,
      marginHorizontal: 4,
      borderRadius: 16,
      minWidth: 40,
      alignItems: 'center',
    },
    activeCallType: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    mainControls: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
      marginBottom: 16,
    },
    controlButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      position: 'relative',
    },
    controlButtonActive: {
      backgroundColor: '#ef4444',
    },
    endCallButton: {
      backgroundColor: '#ef4444',
      width: 56,
      height: 56,
      borderRadius: 28,
    },
    participantCountBadge: {
      position: 'absolute',
      top: 0,
      right: 0,
      backgroundColor: '#ef4444',
      borderRadius: 10,
      width: 20,
      height: 20,
      justifyContent: 'center',
      alignItems: 'center',
    },
    participantCountText: {
      color: 'white',
      fontSize: 12,
      fontWeight: 'bold',
    },
    filtersContainer: {
      flexDirection: 'row',
      paddingVertical: 8,
    },
    filterButton: {
      padding: 8,
      marginRight: 12,
      alignItems: 'center',
    },
    activeFilter: {
      borderBottomWidth: 2,
      borderBottomColor: '#3b82f6',
    },
    filterText: {
      marginTop: 4,
      fontSize: 12,
    },
    videoContainer: {
      flex: 1,
      position: 'relative',
      backgroundColor: '#000',
    },
    participantListOverlay: {
      position: 'absolute',
      bottom: 100,
      left: 0,
      right: 0,
      height: 120,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      paddingVertical: 10,
    },
    participantThumbnail: {
      width: 100,
      height: 100,
      marginHorizontal: 5,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: '#1a1a1a',
    },
    largeVideo: {
      flex: 1,
      borderRadius: 12,
      margin: 8,
      overflow: 'hidden',
      borderWidth: 2,
    },
    smallVideo: {
      width: 120,
      height: 160,
      borderRadius: 8,
      margin: 4,
      overflow: 'hidden',
      borderWidth: 1,
    },
    localVideo: {
      position: 'absolute',
      bottom: 100,
      right: 20,
      width: 100,
      height: 150,
      zIndex: 10,
      borderWidth: 2,
      borderColor: '#4CAF50',
    },
    videoElement: {
      width: '100%',
      height: '100%',
      backgroundColor: '#000',
    },
    avatarContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#1a1a1a',
      position: 'relative',
    },
    mutedIndicator: {
      position: 'absolute',
      bottom: 10,
      right: 10,
      backgroundColor: 'rgba(0,0,0,0.7)',
      borderRadius: 12,
      padding: 4,
    },
    participantName: {
      marginTop: 8,
      fontSize: 12,
      fontWeight: '500',
      color: '#fff',
    },
    statusBar: {
      position: 'absolute',
      bottom: 20,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 10,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    statusText: {
      fontSize: 16,
      color: '#fff',
    },
    participantsButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(30, 30, 30, 0.7)',
    },
    participantsCount: {
      fontSize: 14,
      marginLeft: 5,
    },
    controlsContainer: {
      position: 'absolute',
      bottom: 20,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'center',
      flexWrap: 'wrap',
      paddingHorizontal: 10,
    },
    controlButton: {
      width: 70,
      height: 70,
      borderRadius: 35,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(30, 30, 30, 0.7)',
      margin: 8,
      padding: 10,
    },
    endCallButton: {
      backgroundColor: '#FF3B30',
    },
    controlText: {
      fontSize: 12,
      marginTop: 4,
      color: '#fff',
    },
    modalOverlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
      backgroundColor: 'rgba(30, 30, 30, 0.9)', 
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      paddingBottom: 40,
    },
    modalOption: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    modalOptionText: {
      marginLeft: 15,
      fontSize: 16,
    },
    participantsModal: {
      flex: 1,
      backgroundColor: '#121212',
      marginTop: 50,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
    },
    participantsHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    participantsTitle: {
      fontSize: 18,
      fontWeight: 'bold',
    },
    participantsList: {
      flex: 1,
      padding: 10,
    },
    participantItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 15,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    participantInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    participantIcon: {
      marginRight: 15,
      opacity: 0.7,
    },
    participantActions: {
      flexDirection: 'row',
    },
    actionButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
