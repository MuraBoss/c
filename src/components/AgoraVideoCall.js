import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import RtcEngine, {
  RtcLocalView,
  RtcRemoteView,
  VideoRenderMode,
} from 'react-native-agora';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';

const APP_ID = 'YOUR_AGORA_APP_ID';
const TOKEN = '007eJxTYMjL1LimYO0Tnbzmw+3iSxMZvP9tUTEodi5YIb9ndt2zY3EKDCmJySlJBpZpaRZmZiaWyZZJBokmycmmKeamaQYGRkZJXZdXZDQEMjKk2RWxMDKwMjACIYivwpCSbGyWZGJhoGueZmmma2iYZqBrYWRoomuYYppqkWRmYGhpbggAnfInQA==';
const CHANNEL_NAME = 'chiMMi_lobby';
const UID = 895;

const AgoraVideoCall = ({
  isMuted,
  isVideoOn,
  isSpeakerOn,
  onMutePress,
  onVideoToggle,
  onSpeakerToggle,
  onCallEnd,
  localParticipant,
  remoteParticipants,
  activeSpeakerId,
}) => {
  const { colors } = useTheme();
  const [engine, setEngine] = useState(null);
  const [remoteUids, setRemoteUids] = useState([]);
  const [isJoined, setIsJoined] = useState(false);
  const isInitialized = useRef(false);

  useEffect(() => {
    const init = async () => {
      if (isInitialized.current) return;
      isInitialized.current = true;

      try {
        const eng = await RtcEngine.create(APP_ID);
        setEngine(eng);

        // Enable video
        await eng.enableVideo();
        await eng.setChannelProfile(1); // Communication profile
        await eng.setClientRole(1); // Broadcaster role

        // Event listeners
        eng.addListener('UserJoined', (uid, elapsed) => {
          console.log('User joined:', uid);
          setRemoteUids(prev => [...new Set([...prev, uid])]);
        });

        eng.addListener('UserOffline', (uid, reason) => {
          console.log('User left:', uid);
          setRemoteUids(prev => prev.filter(id => id !== uid));
        });

        eng.addListener('JoinChannelSuccess', (channel, uid, elapsed) => {
          console.log('Join channel success');
          setIsJoined(true);
        });

        // Join channel
        await eng.joinChannel(TOKEN, CHANNEL_NAME, null, UID);
      } catch (error) {
        console.error('Agora initialization error:', error);
      }
    };

    init();

    return () => {
      const cleanup = async () => {
        if (engine) {
          try {
            await engine.leaveChannel();
            await engine.destroy();
          } catch (error) {
            console.error('Error cleaning up Agora:', error);
          }
        }
      };
      cleanup();
    };
  }, []);

  // Update local audio/video states
  useEffect(() => {
    if (!engine) return;
    
    const updateMediaState = async () => {
      try {
        await engine.muteLocalAudioStream(isMuted);
        await engine.muteLocalVideoStream(!isVideoOn);
      } catch (error) {
        console.error('Error updating media state:', error);
      }
    };
    
    updateMediaState();
  }, [engine, isMuted, isVideoOn]);

  // Update speaker state
  useEffect(() => {
    if (!engine) return;
    
    const updateSpeakerState = async () => {
      try {
        await engine.setEnableSpeakerphone(!isSpeakerOn);
      } catch (error) {
        console.error('Error updating speaker state:', error);
      }
    };
    
    updateSpeakerState();
  }, [engine, isSpeakerOn]);

  // Map remote participants to Agora UIDs
  useEffect(() => {
    // This is where you'd map your remote participants to Agora UIDs
    // For now, we're just using the UIDs from Agora's events
  }, [remoteParticipants]);

  if (!isJoined) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: colors.text }}>Connecting to call...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Remote Video Streams */}
      {remoteUids.map(uid => (
        <View 
          key={uid} 
          style={[
            styles.remoteVideoContainer,
            activeSpeakerId === uid && styles.activeSpeaker
          ]}
        >
          <RtcRemoteView.SurfaceView
            style={styles.remoteVideo}
            uid={uid}
            channelId={CHANNEL_NAME}
            renderMode={VideoRenderMode.Hidden}
          />
        </View>
      ))}

      {/* Local Video */}
      <View style={styles.localVideoContainer}>
        <RtcLocalView.SurfaceView
          style={styles.localVideo}
          channelId={CHANNEL_NAME}
          renderMode={VideoRenderMode.Hidden}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  remoteVideoContainer: {
    flex: 1,
    margin: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    overflow: 'hidden',
  },
  activeSpeaker: {
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  remoteVideo: {
    flex: 1,
    width: '100%',
  },
  localVideoContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 100,
    height: 150,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: '#333',
  },
  localVideo: {
    flex: 1,
    width: '100%',
  },
});

export default AgoraVideoCall;
