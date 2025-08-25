import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Dimensions, ScrollView, Image } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useGroupCall } from '../contexts/GroupCallContext';
import { useTheme } from '../contexts/ThemeContext';

const { width, height } = Dimensions.get('window');

const GroupCallScreen = ({ navigation }) => {
  const {
    isInGroupCall,
    roomId,
    participants,
    localParticipant,
    isMuted,
    isVideoOn,
    isScreenSharing,
    callStatus,
    startGroupCall,
    joinGroupCall,
    leaveGroupCall,
    toggleMute,
    toggleVideo,
    toggleScreenShare,
    removeParticipant,
    error,
  } = useGroupCall();
  
  const { colors } = useTheme();
  const [activeSpeaker, setActiveSpeaker] = useState(null);
  const [layout, setLayout] = useState({ width, height });
  const videoRefs = useRef({});
  
  // Format call duration (would be managed by a timer in a real implementation)
  const [callDuration, setCallDuration] = useState(0);
  
  // Handle layout changes
  const onLayout = (event) => {
    const { width, height } = event.nativeEvent.layout;
    setLayout({ width, height });
  };
  
  // Format duration as MM:SS
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Handle end call
  const handleEndCall = () => {
    leaveGroupCall();
    navigation.goBack();
  };
  
  // Render participant video or avatar
  const renderParticipant = (participant, index, isLocal = false) => {
    const isActiveSpeaker = activeSpeaker === participant.id;
    const videoAspectRatio = 16 / 9;
    
    // Calculate grid layout based on number of participants
    const participantCount = participants.size + (localParticipant ? 1 : 0);
    let gridStyle = {};
    
    if (participantCount <= 2) {
      gridStyle = { width: '100%', height: '100%' };
    } else if (participantCount <= 4) {
      gridStyle = { width: '50%', height: '50%' };
    } else {
      gridStyle = { width: '33.33%', height: '33.33%' };
    }
    
    return (
      <View 
        key={participant.id} 
        style={[
          styles.participantContainer,
          gridStyle,
          isActiveSpeaker && styles.activeSpeaker,
          { borderColor: isActiveSpeaker ? colors.primary : 'transparent' }
        ]}
      >
        {participant.stream ? (
          <Video
            ref={(ref) => {
              if (ref) videoRefs.current[participant.id] = ref;
            }}
            style={styles.videoElement}
            source={{ uri: participant.stream.toURL() }}
            useNativeControls={false}
            resizeMode={ResizeMode.COVER}
            isLooping
            shouldPlay
            isMuted={isLocal}
          />
        ) : (
          <View style={[styles.avatarContainer, { backgroundColor: colors.surface }]}>
            <Ionicons 
              name="person" 
              size={gridStyle.width === '100%' ? 60 : 40} 
              color={colors.text} 
            />
            <Text style={[styles.participantName, { color: colors.text }]}>
              {isLocal ? 'You' : participant.name || `Participant ${index + 1}`}
            </Text>
          </View>
        )}
        
        {/* Participant status bar */}
        <View style={[styles.participantStatus, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          <Text style={[styles.statusText, { color: 'white' }]}>
            {isLocal ? 'You' : participant.name || `Participant ${index + 1}`}
          </Text>
          <View style={styles.statusIcons}>
            {!isLocal && participant.isMuted && (
              <Ionicons name="mic-off" size={16} color="white" style={styles.statusIcon} />
            )}
            {!isLocal && !participant.stream?.getVideoTracks()?.[0]?.enabled && (
              <Ionicons name="videocam-off" size={16} color="white" style={styles.statusIcon} />
            )}
          </View>
        </View>
      </View>
    );
  };
  
  // Render call controls
  const renderControls = () => {
    if (callStatus === 'ended') return null;
    
    return (
      <View style={[styles.controlsContainer, { backgroundColor: colors.surface }]}>
        {/* Mute button */}
        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: isMuted ? colors.error : colors.surfaceVariant }]}
          onPress={toggleMute}
        >
          <Ionicons
            name={isMuted ? 'mic-off' : 'mic'}
            size={24}
            color={isMuted ? 'white' : colors.text}
          />
          <Text style={[styles.controlText, { color: isMuted ? 'white' : colors.text }]}>
            {isMuted ? 'Unmute' : 'Mute'}
          </Text>
        </TouchableOpacity>
        
        {/* Video toggle */}
        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: isVideoOn ? colors.surfaceVariant : colors.error }]}
          onPress={toggleVideo}
        >
          <Ionicons
            name={isVideoOn ? 'videocam' : 'videocam-off'}
            size={24}
            color={isVideoOn ? colors.text : 'white'}
          />
          <Text style={[styles.controlText, { color: isVideoOn ? colors.text : 'white' }]}>
            {isVideoOn ? 'Video On' : 'Video Off'}
          </Text>
        </TouchableOpacity>
        
        {/* Screen share */}
        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: isScreenSharing ? colors.primary : colors.surfaceVariant }]}
          onPress={toggleScreenShare}
        >
          <Ionicons
            name="share"
            size={24}
            color={isScreenSharing ? 'white' : colors.text}
          />
          <Text style={[styles.controlText, { color: isScreenSharing ? 'white' : colors.text }]}>
            {isScreenSharing ? 'Stop Share' : 'Share'}
          </Text>
        </TouchableOpacity>
        
        {/* End call button */}
        <TouchableOpacity
          style={[styles.controlButton, styles.endCallButton]}
          onPress={handleEndCall}
        >
          <Ionicons name="call" size={24} color="white" />
          <Text style={[styles.controlText, { color: 'white' }]}>
            End
          </Text>
        </TouchableOpacity>
      </View>
    );
  };
  
  // If not in a call, show connecting/error state
  if (!isInGroupCall) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={[styles.statusText, { color: colors.text }]}>
          {error || 'Connecting to call...'}
        </Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.error, marginTop: 20 }]}
          onPress={handleEndCall}
        >
          <Text style={[styles.buttonText, { color: 'white' }]}>Leave</Text>
        </TouchableOpacity>
      </View>
    );
  }
  
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]} onLayout={onLayout}>
      {/* Participants grid */}
      <ScrollView contentContainerStyle={styles.participantsGrid}>
        {localParticipant && renderParticipant(localParticipant, 0, true)}
        
        {Array.from(participants.values()).map((participant, index) => (
          renderParticipant(participant, index + 1, false)
        ))}
      </ScrollView>
      
      {/* Call status bar */}
      <View style={[styles.statusBar, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
        <Text style={[styles.callStatus, { color: 'white' }]}>
          {callStatus === 'connected' ? `Call time: ${formatDuration(callDuration)}` : callStatus}
        </Text>
        <Text style={[styles.participantCount, { color: 'white' }]}>
          {participants.size + 1} participants
        </Text>
      </View>
      
      {/* Call controls */}
      {renderControls()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  participantsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  participantContainer: {
    aspectRatio: 16/9,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    position: 'relative',
  },
  activeSpeaker: {
    borderWidth: 3,
    zIndex: 10,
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
    backgroundColor: '#2a2a2a',
  },
  participantName: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: '500',
  },
  participantStatus: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    marginLeft: 4,
  },
  statusIcons: {
    flexDirection: 'row',
  },
  statusIcon: {
    marginLeft: 4,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    marginHorizontal: 8,
  },
  controlText: {
    fontSize: 10,
    marginTop: 4,
  },
  endCallButton: {
    backgroundColor: '#ff3b30',
  },
  statusBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  participantCount: {
    fontSize: 14,
    opacity: 0.8,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 10,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default GroupCallScreen;
