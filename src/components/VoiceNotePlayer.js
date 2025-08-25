import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

const VoiceNotePlayer = ({ 
  voiceNoteUri, 
  duration, 
  isFromCurrentUser = false, 
  hasBeenListened = false,
  onListenComplete 
}) => {
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(duration * 1000 || 0);
  const [hasStartedPlaying, setHasStartedPlaying] = useState(false);
  
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  const playVoiceNote = async () => {
    try {
      if (sound) {
        if (isPlaying) {
          await sound.pauseAsync();
          setIsPlaying(false);
          return;
        } else {
          await sound.playAsync();
          setIsPlaying(true);
          return;
        }
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: voiceNoteUri },
        { shouldPlay: true }
      );
      
      setSound(newSound);
      setIsPlaying(true);
      setHasStartedPlaying(true);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          setPlaybackPosition(status.positionMillis || 0);
          setPlaybackDuration(status.durationMillis || playbackDuration);
          
          // Update progress animation
          const progress = status.durationMillis ? 
            (status.positionMillis / status.durationMillis) : 0;
          
          Animated.timing(progressAnim, {
            toValue: progress,
            duration: 100,
            useNativeDriver: false,
          }).start();

          if (status.didJustFinish) {
            setIsPlaying(false);
            setPlaybackPosition(0);
            progressAnim.setValue(0);
            
            // Mark as listened if not from current user
            if (!isFromCurrentUser && onListenComplete) {
              onListenComplete();
            }
          }
        }
      });

    } catch (error) {
      console.error('Failed to play voice note', error);
    }
  };

  const seekToPosition = async (position) => {
    if (sound) {
      const seekPosition = position * playbackDuration;
      await sound.setPositionAsync(seekPosition);
      setPlaybackPosition(seekPosition);
    }
  };

  const formatTime = (milliseconds) => {
    const seconds = Math.floor(milliseconds / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Determine colors based on state
  const getColors = () => {
    if (isFromCurrentUser) {
      return ['rgba(255, 255, 255, 0.3)', 'rgba(255, 255, 255, 0.1)'];
    }
    
    if (hasBeenListened || hasStartedPlaying) {
      return ['#DA1F62', '#8A2BE2']; // Listened state color
    }
    
    return ['rgba(255, 255, 255, 0.3)', 'rgba(255, 255, 255, 0.1)'];
  };

  const getProgressColor = () => {
    if (isFromCurrentUser) {
      return hasBeenListened ? '#DA1F62' : 'rgba(255, 255, 255, 0.6)';
    }
    return isPlaying ? '#DA1F62' : 'rgba(255, 255, 255, 0.6)';
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={getColors()}
        style={styles.voiceNoteContainer}
      >
        {/* Play/Pause Button */}
        <TouchableOpacity style={styles.playButton} onPress={playVoiceNote}>
          <Animated.View style={[
            styles.playButtonInner,
            isPlaying && { transform: [{ scale: pulseAnim }] }
          ]}>
            <Ionicons 
              name={isPlaying ? "pause" : "play"} 
              size={20} 
              color="white" 
            />
          </Animated.View>
        </TouchableOpacity>

        {/* Waveform/Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <Animated.View 
              style={[
                styles.progressFill,
                {
                  backgroundColor: getProgressColor(),
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                    extrapolate: 'clamp',
                  }),
                }
              ]} 
            />
          </View>
          
          {/* Waveform visualization (simplified) */}
          <View style={styles.waveformContainer}>
            {Array.from({ length: 20 }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.waveformBar,
                  {
                    height: Math.random() * 20 + 10,
                    backgroundColor: progressAnim.interpolate({
                      inputRange: [0, index / 20, (index + 1) / 20, 1],
                      outputRange: [
                        'rgba(255, 255, 255, 0.3)',
                        'rgba(255, 255, 255, 0.3)',
                        getProgressColor(),
                        getProgressColor()
                      ],
                      extrapolate: 'clamp',
                    }),
                  }
                ]}
              />
            ))}
          </View>
        </View>

        {/* Duration */}
        <Text style={styles.durationText}>
          {isPlaying ? formatTime(playbackPosition) : formatTime(playbackDuration)}
        </Text>

        {/* Listened indicator for sender */}
        {isFromCurrentUser && hasBeenListened && (
          <View style={styles.listenedIndicator}>
            <Ionicons name="checkmark-circle" size={16} color="#DA1F62" />
          </View>
        )}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  voiceNoteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 200,
    gap: 10,
  },
  playButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    flex: 1,
    height: 30,
    justifyContent: 'center',
    position: 'relative',
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 1.5,
    position: 'absolute',
    width: '100%',
    top: '50%',
    marginTop: -1.5,
  },
  progressFill: {
    height: 3,
    borderRadius: 1.5,
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 30,
    paddingHorizontal: 2,
  },
  waveformBar: {
    width: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  durationText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: 'rgba(255, 255, 255, 0.8)',
    minWidth: 35,
    textAlign: 'right',
  },
  listenedIndicator: {
    marginLeft: 4,
  },
});

export default VoiceNotePlayer;
