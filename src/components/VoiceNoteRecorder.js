import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import WaveformVisualizer from './WaveformVisualizer';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const VoiceNoteRecorder = ({ onRecordingComplete, onCancel, maxDuration = 120 }) => {
  const [recording, setRecording] = useState(null);
  const [recordingStatus, setRecordingStatus] = useState('idle'); // idle, recording, paused, stopped
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingUri, setRecordingUri] = useState(null);
  const [waveformData, setWaveformData] = useState([]);
  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const durationInterval = useRef(null);
  const recordingStartTime = useRef(0);
  const audioMetering = useRef([]);
  const meteringInterval = useRef(null);

  React.useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    };
  }, [sound]);

  const updateWaveformData = (metering) => {
    // Normalize metering value to 0-1 range
    const normalized = Math.min(Math.max((metering + 60) / 60, 0), 1);
    setWaveformData(prev => {
      const newData = [...prev, normalized];
      // Keep only the last 100 data points for performance
      return newData.slice(-100);
    });
  };

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant microphone permissions to record voice notes.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      // Reset state
      setWaveformData([]);
      audioMetering.current = [];
      
      const { recording } = await Audio.Recording.createAsync(
        {
          ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
          android: {
            ...Audio.RecordingOptionsPresets.HIGH_QUALITY.android,
            extension: '.m4a',
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
          },
          ios: {
            ...Audio.RecordingOptionsPresets.HIGH_QUALITY.ios,
            extension: '.m4a',
            outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
            audioQuality: Audio.IOSAudioQuality.HIGH,
          },
          web: {
            mimeType: 'audio/webm',
            bitsPerSecond: 128000,
          },
        },
        (recordingStatus) => {
          if (recordingStatus.isRecording) {
            // Update waveform with metering data
            if (recordingStatus.metering !== undefined) {
              updateWaveformData(recordingStatus.metering);
            }
          }
        },
        100 // Update interval in ms
      );
      
      setRecording(recording);
      setRecordingStatus('recording');
      setRecordingDuration(0);
      recordingStartTime.current = Date.now();
      
      // Start pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Start duration counter
      durationInterval.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordingStartTime.current) / 1000);
        setRecordingDuration(elapsed);
        
        // Auto-stop if max duration reached
        if (maxDuration > 0 && elapsed >= maxDuration) {
          stopRecording();
        }
      }, 1000);

    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    }
  };

  const pauseRecording = async () => {
    if (recording && recordingStatus === 'recording') {
      await recording.pauseAsync();
      setRecordingStatus('paused');
      pulseAnim.stopAnimation();
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    }
  };

  const resumeRecording = async () => {
    if (recording && recordingStatus === 'paused') {
      await recording.startAsync();
      setRecordingStatus('recording');
      
      // Resume pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Resume duration counter
      durationInterval.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    }
  };

  const stopRecording = async () => {
    if (!recording) return null;

    try {
      // Stop any active animations
      pulseAnim.stopAnimation();
      
      // Stop the recording
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      // Get file info
      const fileInfo = await FileSystem.getInfoAsync(uri);
      
      if (!fileInfo.exists) {
        throw new Error('Recorded file not found');
      }
      
      // Create a new file name with timestamp
      const fileName = `voice_${Date.now()}.m4a`;
      const newUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Move the file to a permanent location
      await FileSystem.moveAsync({
        from: uri,
        to: newUri,
      });
      
      setRecordingUri(newUri);
      setRecordingStatus('stopped');
      
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
        durationInterval.current = null;
      }
      
      // Clean up
      setRecording(null);
      
      // Return the recording data
      const recordingData = {
        uri: newUri,
        duration: recordingDuration,
        waveformData: [...waveformData],
        mimeType: 'audio/m4a',
        size: fileInfo.size,
        name: fileName,
      };
      
      // Load the recording for preview
      await loadSound(newUri);
      
      // Notify parent component
      if (onRecordingComplete) {
        onRecordingComplete(recordingData);
      }
      
      return recordingData;
    } catch (err) {
      console.error('Failed to stop recording', err);
      Alert.alert('Error', 'Failed to save recording. Please try again.');
      return null;
    }
  };

  const playRecording = async () => {
    if (!recordingUri) return;

    try {
      if (sound) {
        await sound.unloadAsync();
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: recordingUri },
        { shouldPlay: true }
      );
      
      setSound(newSound);
      setIsPlaying(true);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          setIsPlaying(false);
        }
      });

    } catch (error) {
      console.error('Failed to play recording', error);
    }
  };

  const stopPlayback = async () => {
    if (sound) {
      await sound.stopAsync();
      setIsPlaying(false);
    }
  };

  const sendRecording = () => {
    if (recordingUri && onRecordingComplete) {
      onRecordingComplete({
        uri: recordingUri,
        duration: recordingDuration
      });
    }
  };

  const cancelRecording = () => {
    if (recording) {
      recording.stopAndUnloadAsync();
    }
    if (sound) {
      sound.unloadAsync();
    }
    if (durationInterval.current) {
      clearInterval(durationInterval.current);
    }
    onCancel && onCancel();
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const renderRecordingUI = () => {
    const remainingTime = maxDuration - recordingDuration;
    const showWarning = maxDuration > 0 && remainingTime <= 10;
    
    return (
      <View style={styles.recordingContainer}>
        {/* Waveform visualization */}
        <View style={styles.waveformContainer}>
          <WaveformVisualizer 
            isRecording={recordingStatus === 'recording'}
            duration={recordingDuration}
            currentTime={recordingDuration}
            waveformData={waveformData}
            style={styles.waveform}
          />
        </View>
        
        {/* Timer and status */}
        <View style={styles.timerContainer}>
          <View style={styles.timeDisplay}>
            <Text style={[styles.timeText, showWarning && styles.warningText]}>
              {formatTime(recordingDuration)}
            </Text>
            {maxDuration > 0 && (
              <Text style={styles.timeRemainingText}>
                -{formatTime(remainingTime)}
              </Text>
            )}
          </View>
          
          {showWarning && (
            <Text style={styles.warningText}>
              {remainingTime}s remaining
            </Text>
          )}
        </View>
        
        {/* Recording indicator */}
        <View style={styles.recordingIndicatorContainer}>
          <Animated.View 
            style={[
              styles.recordingIndicator,
              { transform: [{ scale: pulseAnim }] }
            ]}
          >
            <View style={styles.recordingDot} />
          </Animated.View>
          <Text style={styles.recordingText}>
            {recordingStatus === 'recording' ? 'Recording...' : 'Paused'}
          </Text>
        </View>
        
        {/* Controls */}
        <View style={styles.recordingControls}>
          {/* Pause/Resume button */}
          {recordingStatus === 'recording' ? (
            <TouchableOpacity 
              onPress={pauseRecording} 
              style={[styles.controlButton, styles.pauseButton]}
              accessibilityLabel="Pause recording"
            >
              <Ionicons name="pause" size={24} color="#fff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              onPress={resumeRecording} 
              style={[styles.controlButton, styles.playButton]}
              accessibilityLabel="Resume recording"
            >
              <Ionicons name="play" size={24} color="#fff" />
            </TouchableOpacity>
          )}
          
          {/* Stop/Send button */}
          <TouchableOpacity 
            onPress={stopRecording} 
            style={[styles.controlButton, styles.stopButton]}
            accessibilityLabel={recordingStatus === 'recording' ? 'Stop recording' : 'Send recording'}
          >
            <Ionicons 
              name={recordingStatus === 'recording' ? 'stop' : 'send'} 
              size={24} 
              color="#fff" 
            />
          </TouchableOpacity>
          
          {/* Cancel/Delete button */}
          <TouchableOpacity 
            onPress={onCancel} 
            style={[styles.controlButton, styles.cancelButton]}
            accessibilityLabel="Cancel recording"
          >
            <Ionicons name="trash" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(218, 31, 98, 0.1)', 'rgba(138, 43, 226, 0.1)']}
        style={styles.recorderContainer}
      >
        {renderRecordingUI()}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#1A1A2E',
    borderRadius: 16,
    width: SCREEN_WIDTH * 0.9,
    maxWidth: 400,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  waveformContainer: {
    height: 80,
    justifyContent: 'center',
    marginBottom: 16,
  },
  waveform: {
    height: '100%',
  },
  recordingContainer: {
    alignItems: 'center',
    width: '100%',
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    color: '#E6E6FA',
    fontSize: 24,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  timeRemainingText: {
    color: '#A0A0A0',
    fontSize: 16,
    marginLeft: 8,
    fontVariant: ['tabular-nums'],
  },
  warningText: {
    color: '#FF6B6B',
  },
  recordingIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  recordingIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 59, 48, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  recordingText: {
    color: '#E6E6FA',
    fontWeight: '500',
    fontSize: 16,
  },
  recordingControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    marginTop: 8,
  },
  controlButton: {
    marginHorizontal: 8,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#8A2BE2',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  playButton: {
    backgroundColor: '#4CAF50',
  },
  pauseButton: {
    backgroundColor: '#FFA500',
  },
  stopButton: {
    backgroundColor: '#FF3B30',
    width: 64,
    height: 64,
    borderRadius: 32,
    marginTop: -8,
  },
  cancelButton: {
    backgroundColor: '#FF6B6B',
  },
  recorderContainer: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(218, 31, 98, 0.3)',
    alignItems: 'center',
  },
    borderRadius: 15,
  },
  pausedText: {
    color: '#FF6B35',
    fontFamily: 'Inter-Bold',
    fontSize: 12,
  },
  reviewControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  reviewText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 16,
  },
  sendButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  sendGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  sendText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 16,
  },
  cancelButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    padding: 5,
  },
});

export default VoiceNoteRecorder;
