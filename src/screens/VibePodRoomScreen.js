import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getPodById, generateMockSpeakingActivity } from '../data/vibePods';

const { width } = Dimensions.get('window');

const VibePodRoomScreen = ({ route, navigation }) => {
  const { podId } = route.params;
  const [pod, setPod] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    const podData = getPodById(podId);
    if (podData) {
      setPod(podData);
      setParticipants(generateMockSpeakingActivity());
    }

    // Simulate real-time speaking activity updates
    const interval = setInterval(() => {
      setParticipants(generateMockSpeakingActivity());
    }, 3000);

    return () => clearInterval(interval);
  }, [podId]);

  const handleMuteToggle = () => {
    setIsMuted(!isMuted);
    Alert.alert(
      isMuted ? 'Unmuted' : 'Muted',
      isMuted ? 'Your microphone is now on' : 'Your microphone is now off'
    );
  };

  const handleLeavePod = () => {
    Alert.alert(
      'Leave Pod',
      'Are you sure you want to leave this voice room?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Leave', 
          style: 'destructive',
          onPress: () => navigation.goBack()
        }
      ]
    );
  };

  const ParticipantAvatar = ({ participant, size = 80 }) => {
    const isCurrentUser = participant.id === '1'; // Mock current user
    
    return (
      <View style={[styles.participantContainer, { width: size + 20 }]}>
        <View style={[styles.participantAvatar, { width: size, height: size }]}>
          <Text style={[styles.participantEmoji, { fontSize: size * 0.5 }]}>
            {participant.avatar}
          </Text>
          
          {/* Speaking indicator */}
          {participant.isSpeaking && (
            <View style={[styles.speakingRing, { width: size + 8, height: size + 8 }]}>
              <View style={[styles.speakingRingInner, { width: size + 4, height: size + 4 }]} />
            </View>
          )}
          
          {/* Muted indicator */}
          {participant.isMuted && (
            <View style={styles.mutedBadge}>
              <Ionicons name="mic-off" size={size * 0.2} color="#FF4444" />
            </View>
          )}
          
          {/* Current user indicator */}
          {isCurrentUser && (
            <View style={styles.currentUserBadge}>
              <Text style={styles.currentUserText}>You</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.participantName} numberOfLines={1}>
          {isCurrentUser ? 'You' : participant.name}
        </Text>
      </View>
    );
  };

  if (!pod) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.background}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading pod...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>
          
          <View style={styles.headerInfo}>
            <Text style={styles.podTitle}>{pod.name}</Text>
            <Text style={styles.participantCountText}>
              {participants.length} participants
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.settingsButton}
            onPress={() => Alert.alert('Settings', 'Pod settings coming soon!')}
          >
            <Ionicons name="settings-outline" size={24} color="#DA1F62" />
          </TouchableOpacity>
        </View>

        {/* Pod Info Card */}
        <View style={styles.podInfoContainer}>
          <LinearGradient
            colors={pod.colors}
            style={styles.podInfoCard}
          >
            <View style={styles.podInfoContent}>
              <Text style={styles.podInfoTitle}>{pod.name}</Text>
              <Text style={styles.podInfoDescription}>{pod.description}</Text>
              <View style={styles.podInfoStats}>
                <View style={styles.statItem}>
                  <Ionicons name="people" size={16} color="white" />
                  <Text style={styles.statText}>{participants.length} active</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="mic" size={16} color="white" />
                  <Text style={styles.statText}>
                    {participants.filter(p => p.isSpeaking).length} speaking
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Participants Grid */}
        <ScrollView style={styles.participantsContainer} showsVerticalScrollIndicator={false}>
          <Text style={styles.participantsTitle}>Participants</Text>
          <View style={styles.participantsGrid}>
            {participants.map((participant) => (
              <ParticipantAvatar key={participant.id} participant={participant} />
            ))}
          </View>
        </ScrollView>

        {/* Bottom Controls */}
        <View style={styles.controlsContainer}>
          <LinearGradient
            colors={['rgba(26, 26, 46, 0.95)', 'rgba(22, 33, 62, 0.95)']}
            style={styles.controlsGradient}
          >
            <View style={styles.controlsRow}>
              {/* Mute Button */}
              <TouchableOpacity
                style={[styles.controlButton, isMuted && styles.mutedButton]}
                onPress={handleMuteToggle}
              >
                <LinearGradient
                  colors={isMuted ? ['#FF4444', '#CC3333'] : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                  style={styles.controlButtonGradient}
                >
                  <Ionicons 
                    name={isMuted ? "mic-off" : "mic"} 
                    size={24} 
                    color="white" 
                  />
                </LinearGradient>
              </TouchableOpacity>

              {/* Leave Button */}
              <TouchableOpacity
                style={styles.leaveButton}
                onPress={handleLeavePod}
              >
                <LinearGradient
                  colors={['#FF4444', '#CC3333']}
                  style={styles.leaveButtonGradient}
                >
                  <Ionicons name="call" size={24} color="white" />
                  <Text style={styles.leaveButtonText}>Leave</Text>
                </LinearGradient>
              </TouchableOpacity>

              {/* Settings Button */}
              <TouchableOpacity
                style={styles.controlButton}
                onPress={() => Alert.alert('Audio Settings', 'Audio settings coming soon!')}
              >
                <LinearGradient
                  colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                  style={styles.controlButtonGradient}
                >
                  <Ionicons name="volume-high" size={24} color="white" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: 'white',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(218, 31, 98, 0.2)',
  },
  backButton: {
    padding: 8,
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center',
  },
  podTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  participantCountText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    marginTop: 2,
  },
  settingsButton: {
    padding: 8,
  },
  podInfoContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  podInfoCard: {
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  podInfoContent: {
    alignItems: 'center',
  },
  podInfoTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 6,
  },
  podInfoDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 12,
  },
  podInfoStats: {
    flexDirection: 'row',
    gap: 20,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: 'white',
  },
  participantsContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  participantsTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 15,
  },
  participantsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 120,
  },
  participantContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  participantAvatar: {
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 8,
  },
  participantEmoji: {
    textAlign: 'center',
  },
  speakingRing: {
    position: 'absolute',
    top: -4,
    left: -4,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#00FF88',
  },
  speakingRingInner: {
    position: 'absolute',
    top: -2,
    left: -2,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: 'rgba(0, 255, 136, 0.5)',
  },
  mutedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#1a1a2e',
    borderWidth: 2,
    borderColor: '#FF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentUserBadge: {
    position: 'absolute',
    top: -8,
    left: '50%',
    transform: [{ translateX: -15 }],
    backgroundColor: '#DA1F62',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  currentUserText: {
    fontSize: 10,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  participantName: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: 'white',
    textAlign: 'center',
    maxWidth: 80,
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 40,
  },
  controlsGradient: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  mutedButton: {
    // Additional styles for muted state
  },
  controlButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leaveButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  leaveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 24,
    gap: 8,
  },
  leaveButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
});

export default VibePodRoomScreen;
