import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Vibration, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCall } from '../contexts/CallContext';
import { useGroupCall } from '../contexts/GroupCallContext';
import { useTheme } from '../contexts/ThemeContext';
import { CALL_TYPES } from '../contexts/CallContext';

const IncomingCallScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const { 
    caller, 
    callType = CALL_TYPES.VIDEO, 
    isGroupCall = false, 
    participants = [],
    callId,
    onAccept,
    onReject,
  } = route.params || {};
  
  const call = useCall();
  const groupCall = useGroupCall();
  const [isLoading, setIsLoading] = useState(false);

  // Start vibration pattern
  useEffect(() => {
    const vibrationPattern = [0, 1000, 500, 1000];
    Vibration.vibrate(vibrationPattern, true);
    
    return () => {
      Vibration.cancel();
      // Auto-decline if screen is unmounted
      if (!isLoading) {
        handleDecline();
      }
    };
  }, []);

  const handleAnswer = async (videoEnabled = false) => {
    try {
      setIsLoading(true);
      Vibration.cancel();
      
      if (onAccept) {
        await onAccept(videoEnabled);
      } else if (isGroupCall) {
        await groupCall.joinGroupCall(callId, videoEnabled);
        navigation.navigate('Calls', {
          screen: 'GroupCall',
          params: { isIncoming: true },
        });
      } else {
        await call.answerCall(videoEnabled);
        navigation.navigate('Calls', {
          screen: 'Call',
          params: { 
            callId: call.callState?.callId,
            callType,
            isIncoming: true
          },
        });
      }
    } catch (error) {
      console.error('Error accepting call:', error);
      // Handle error (show alert, etc.)
    } finally {
      setIsLoading(false);
    }
  };

  const handleDecline = async () => {
    try {
      setIsLoading(true);
      Vibration.cancel();
      
      if (onReject) {
        await onReject();
      } else if (isGroupCall) {
        // Group call reject logic if needed
      } else {
        await call.declineCall();
      }
      
      navigation.goBack();
    } catch (error) {
      console.error('Error declining call:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {isGroupCall ? (
          <View style={styles.groupCallContainer}>
            <View style={[styles.avatarPlaceholder, styles.groupAvatar, { backgroundColor: colors.primary }]}>
              <Ionicons name="people" size={60} color="white" />
            </View>
            <Text style={[styles.callerName, { color: colors.text, marginTop: 20 }]}>
              Group Call
            </Text>
            <Text style={[styles.participantCount, { color: colors.textSecondary }]}>
              {participants.length + 1} participants
            </Text>
            
            <ScrollView style={styles.participantsList}>
              <View style={styles.participantItem}>
                <Text style={[styles.participantName, { color: colors.text }]}>
                  You (Me)
                </Text>
              </View>
              {participants.map((p, i) => (
                <View key={i} style={styles.participantItem}>
                  <Text style={[styles.participantName, { color: colors.text }]}>
                    {p.name || `Participant ${i + 1}`}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : (
          <View>
            <View style={styles.avatarContainer}>
              {caller?.avatar ? (
                <Image source={{ uri: caller.avatar }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                  <Text style={styles.avatarText}>
                    {caller?.name ? caller.name.charAt(0).toUpperCase() : 'U'}
                  </Text>
                </View>
              )}
            </View>

            <Text style={[styles.callerName, { color: colors.text }]}>
              {caller?.name || 'Unknown Caller'}
            </Text>
            <Text style={[styles.callType, { color: colors.textSecondary }]}>
              {callType === CALL_TYPES.VIDEO ? 'Video Call' : 'Voice Call'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.declineButton]}
          onPress={handleDecline}
          disabled={isLoading}
        >
          <Ionicons name="call" size={30} color="white" />
          <Text style={styles.buttonText}>Decline</Text>
        </TouchableOpacity>

        {callType === CALL_TYPES.VIDEO ? (
          <>
            <TouchableOpacity
              style={[styles.button, styles.answerButton, { marginRight: 10 }]}
              onPress={() => handleAnswer(false)}
              disabled={isLoading}
            >
              <Ionicons name="call" size={30} color="white" />
              <Text style={styles.buttonText}>Audio</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.answerButton]}
              onPress={() => handleAnswer(true)}
              disabled={isLoading}
            >
              <Ionicons name="videocam" size={30} color="white" />
              <Text style={styles.buttonText}>Video</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={[styles.button, styles.answerButton]}
            onPress={() => handleAnswer(false)}
            disabled={isLoading}
          >
            <Ionicons name="call" size={30} color="white" />
            <Text style={styles.buttonText}>Answer</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  groupCallContainer: {
    alignItems: 'center',
    width: '100%',
  },
  groupAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  participantsList: {
    maxHeight: 200,
    width: '100%',
    marginTop: 20,
  },
  participantItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  participantName: {
    fontSize: 16,
  },
  participantCount: {
    fontSize: 16,
    marginBottom: 10,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: 60,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  avatarContainer: {
    marginBottom: 30,
  },
  avatar: {
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  avatarPlaceholder: {
    width: 150,
    height: 150,
    borderRadius: 75,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 60,
    fontWeight: 'bold',
  },
  callerName: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  callType: {
    fontSize: 18,
    marginBottom: 20,
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 30,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    height: 80,
    borderRadius: 40,
    marginHorizontal: 10,
  },
  answerButton: {
    backgroundColor: '#4CAF50',
  },
  declineButton: {
    backgroundColor: '#F44336',
  },
  buttonText: {
    color: 'white',
    marginTop: 5,
    fontWeight: '500',
  },
});

export default IncomingCallScreen;
