import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  View, 
  Text, 
  Image, 
  TouchableOpacity, 
  StyleSheet, 
  Animated, 
  ActivityIndicator,
  Platform,
  useWindowDimensions,
  AppState,
  AppStateStatus
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { Audio } from 'expo-av';
import * as Notifications from 'expo-notifications';

// Configure audio mode for background playback
const configureAudio = async () => {
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      playThroughEarpieceAndroid: false,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
      playInBackground: true,
    });
  } catch (error) {
    console.error('Failed to set audio mode', error);
  }
};

// Request notification permissions for controls
const requestNotificationPermissions = async () => {
  await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
      allowAnnouncements: true,
    },
  });
};

const MusicPlayer = ({ 
  track, 
  isPlaying, 
  onPlayPause, 
  onNext, 
  onPrevious,
  onSeek,
  position = 0,
  duration = 0,
  isLoading = false,
  onFavorite,
  isFavorite = false,
  showControls = true,
  style
}) => {
  const { width } = useWindowDimensions();
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);
  
  // Refs
  const soundObj = useRef(null);
  const isSeeking = useRef(false);
  const positionUpdateInterval = useRef(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  
  // Memoize track ID for effect dependencies
  const trackId = useMemo(() => track?.id, [track]);
  
  // Initialize audio configuration
  useEffect(() => {
    configureAudio();
    requestNotificationPermissions();
    
    // Set up app state change listener
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    // Clean up on unmount
    return () => {
      subscription.remove();
      stopPositionUpdates();
      unloadSound();
    };
  }, []);
  
  // Handle app state changes (background/foreground)
  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (nextAppState === 'background' && isPlaying) {
      // Show notification with playback controls when app is in background
      showNowPlayingNotification();
    }
    setAppState(nextAppState);
  };
  
  // Show now playing notification
  const showNowPlayingNotification = async () => {
    if (!track) return;
    
    await Notifications.scheduleNotificationAsync({
      content: {
        title: track.title,
        body: track.artist || 'Unknown Artist',
        data: { trackId: track.id },
        sound: true,
        // For Android, we need to set up a channel first
        ...(Platform.OS === 'android' && {
          channelId: 'now-playing',
          priority: Notifications.AndroidImportance.HIGH,
          sticky: false,
        }),
      },
      trigger: null, // Show immediately
    });
  };
  
  // Load and play track
  const loadAndPlayTrack = useCallback(async () => {
    if (!track) return;
    
    try {
      // Unload previous sound if exists
      await unloadSound();
      
      // Load new sound
      const { sound } = await Audio.Sound.createAsync(
        { uri: track.url },
        { shouldPlay: true, progressUpdateIntervalMillis: 500 },
        onPlaybackStatusUpdate
      );
      
      soundObj.current = sound;
      
      // Set volume
      await sound.setVolumeAsync(isMuted ? 0 : volume);
      
      // Start position updates
      startPositionUpdates();
      
      // Notify parent component
      if (onPlayPause) onPlayPause();
      
      // Show now playing notification
      if (appState !== 'active') {
        showNowPlayingNotification();
      }
      
      return sound;
    } catch (error) {
      console.error('Error loading sound', error);
      return null;
    }
  }, [track, isMuted, volume, onPlayPause]);
  
  // Unload sound and clean up
  const unloadSound = async () => {
    stopPositionUpdates();
    
    if (soundObj.current) {
      try {
        await soundObj.current.unloadAsync();
      } catch (error) {
        console.error('Error unloading sound', error);
      } finally {
        soundObj.current = null;
      }
    }
  };
  
  // Handle playback status updates
  const onPlaybackStatusUpdate = (status) => {
    if (!status.isLoaded) return;
    
    // Update position if not seeking
    if (!isSeeking.current && onSeek) {
      onSeek(status.positionMillis);
    }
    
    // Handle end of track
    if (status.didJustFinish) {
      if (onNext) onNext();
    }
  };
  
  // Start position updates
  const startPositionUpdates = () => {
    stopPositionUpdates();
    
    positionUpdateInterval.current = setInterval(async () => {
      if (soundObj.current && !isSeeking.current) {
        try {
          const status = await soundObj.current.getStatusAsync();
          if (status.isLoaded && onSeek) {
            onSeek(status.positionMillis);
          }
        } catch (error) {
          console.error('Error getting playback status', error);
        }
      }
    }, 500); // Update every 500ms
  };
  
  // Stop position updates
  const stopPositionUpdates = () => {
    if (positionUpdateInterval.current) {
      clearInterval(positionUpdateInterval.current);
      positionUpdateInterval.current = null;
    }
  };
  
  // Handle play/pause
  const handlePlayPause = async () => {
    if (!track) return;
    
    try {
      if (soundObj.current) {
        const status = await soundObj.current.getStatusAsync();
        if (status.isLoaded) {
          if (status.isPlaying) {
            await soundObj.current.pauseAsync();
          } else {
            await soundObj.current.playAsync();
          }
          if (onPlayPause) onPlayPause();
        }
      } else {
        await loadAndPlayTrack();
      }
    } catch (error) {
      console.error('Error toggling playback', error);
    }
  };
  
  // Handle seek
  const handleSeek = async (value) => {
    if (!soundObj.current) return;
    
    try {
      isSeeking.current = true;
      await soundObj.current.setPositionAsync(value);
      if (onSeek) onSeek(value);
    } catch (error) {
      console.error('Error seeking', error);
    } finally {
      isSeeking.current = false;
    }
  };
  
  // Handle volume change
  const handleVolumeChange = async (value) => {
    setVolume(value);
    if (soundObj.current) {
      await soundObj.current.setVolumeAsync(value);
    }
  };
  
  // Handle mute toggle
  const toggleMute = async () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (soundObj.current) {
      await soundObj.current.setVolumeAsync(newMuted ? 0 : volume);
    }
  };
  
  // Load track when it changes
  useEffect(() => {
    if (track) {
      loadAndPlayTrack();
    }
    
    return () => {
      // Don't unload sound here to allow background playback
      stopPositionUpdates();
    };
  }, [trackId]);
  
  // Handle play/pause state changes
  useEffect(() => {
    if (!soundObj.current) return;
    
    const updatePlayback = async () => {
      try {
        if (isPlaying) {
          await soundObj.current.playAsync();
        } else {
          await soundObj.current.pauseAsync();
        }
      } catch (error) {
        console.error('Error updating playback state', error);
      }
    };
    
    updatePlayback();
  }, [isPlaying]);
  
  // Animation for the spinning album art when playing
  useEffect(() => {
    if (!isPlaying) {
      Animated.timing(rotation, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).stop();
      return;
    }

    Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [isPlaying, rotation]);

  // Handle expand/collapse animation
  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: isExpanded ? 1 : 0,
      useNativeDriver: true,
      tension: 50,
      friction: 10
    }).start();
  }, [isExpanded, slideAnim]);

  // Format time (seconds to MM:SS)
  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Handle volume change
  const handleVolumeChange = (value) => {
    setVolume(value);
    if (value === 0) {
      setIsMuted(true);
    } else {
      setIsMuted(false);
    }
    // TODO: Implement actual volume change using expo-av
  };

  // Toggle mute
  const toggleMute = () => {
    if (isMuted) {
      setVolume(1);
      setIsMuted(false);
    } else {
      setVolume(0);
      setIsMuted(true);
    }
  };

  // Handle seek
  const handleSeek = (value) => {
    if (onSeek) {
      onSeek(value);
    }
  };

  // Calculate progress percentage
  const progress = duration > 0 ? (position / duration) * 100 : 0;

  // Spin animation for album art
  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  // Slide animation for expanded view
  const slideUp = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -200]
  });

  // If no track is provided, render nothing
  if (!track) return null;

  return (
    <Animated.View 
      style={[
        styles.container, 
        style,
        {
          transform: [{ translateY: slideUp }],
          height: isExpanded ? 'auto' : 80,
          maxHeight: isExpanded ? '90%' : 80,
        }
      ]}
    >
      {/* Track Info */}
      <View style={styles.trackInfo}>
        {/* Album Art with rotation */}
        <Animated.View 
          style={[
            styles.albumArtContainer,
            { transform: [{ rotate: spin }] }
          ]}
        >
          {track.artwork ? (
            <Image 
              source={{ uri: track.artwork }} 
              style={styles.albumArt} 
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.albumArt, styles.artworkPlaceholder]}>
              <Ionicons name="musical-notes" size={32} color="#fff" />
            </View>
          )}
        </Animated.View>
        
        {/* Track Details */}
        <View style={styles.trackDetails}>
          <Text style={styles.trackTitle} numberOfLines={1}>
            {track.title || 'Unknown Track'}
          </Text>
          <Text style={styles.trackArtist} numberOfLines={1}>
            {track.artist || 'Unknown Artist'}
          </Text>
          
          {isExpanded && (
            <View style={styles.extraInfo}>
              <Text style={styles.genre}>
                {track.genre || 'Music'} • {track.mood || 'Mood'}
              </Text>
              {track.explicit && (
                <View style={styles.explicitBadge}>
                  <Text style={styles.explicitText}>E</Text>
                </View>
              )}
            </View>
          )}
        </View>
        
        {/* Expand/Collapse Button */}
        <TouchableOpacity 
          style={styles.expandButton}
          onPress={() => setIsExpanded(!isExpanded)}
        >
          <Ionicons 
            name={isExpanded ? 'chevron-down' : 'chevron-up'} 
            size={24} 
            color="#fff" 
          />
        </TouchableOpacity>
      </View>
      
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Text style={styles.timeText}>
          {formatTime(position)}
        </Text>
        <Slider
          style={styles.progressBar}
          minimumValue={0}
          maximumValue={duration || 1}
          value={position}
          minimumTrackTintColor="#8a2be2"
          maximumTrackTintColor="#555"
          thumbTintColor="#8a2be2"
          onSlidingComplete={handleSeek}
          disabled={isLoading || !duration}
        />
        <Text style={styles.timeText}>
          {formatTime(duration)}
        </Text>
      </View>
      
      {/* Expanded Controls */}
      {isExpanded && (
        <View style={styles.expandedControls}>
          {/* Volume Control */}
          <View style={styles.volumeControl}>
            <TouchableOpacity onPress={toggleMute}>
              <Ionicons 
                name={isMuted ? 'volume-mute' : 'volume-high'} 
                size={24} 
                color="#fff" 
              />
            </TouchableOpacity>
            <Slider
              style={styles.volumeSlider}
              value={volume}
              onValueChange={handleVolumeChange}
              minimumValue={0}
              maximumValue={1}
              minimumTrackTintColor="#8a2be2"
              maximumTrackTintColor="#555"
              thumbTintColor="#8a2be2"
            />
          </View>
          
          {/* Playback Controls */}
          {showControls && (
            <View style={styles.controls}>
              <TouchableOpacity 
                style={styles.controlButton}
                onPress={onPrevious}
                disabled={isLoading}
              >
                <Ionicons name="play-skip-back" size={32} color="#fff" />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.playButton, isLoading && styles.disabledButton]}
                onPress={onPlayPause}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons 
                    name={isPlaying ? 'pause' : 'play'} 
                    size={32} 
                    color="#fff" 
                  />
                )}
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.controlButton}
                onPress={onNext}
                disabled={isLoading}
              >
                <Ionicons name="play-skip-forward" size={32} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
          
          {/* Additional Actions */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={onFavorite}
            >
              <Ionicons 
                name={isFavorite ? 'heart' : 'heart-outline'} 
                size={24} 
                color={isFavorite ? '#ff4081' : '#fff'} 
              />
              <Text style={styles.actionButtonText}>
                {isFavorite ? 'Liked' : 'Like'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="share-social-outline" size={24} color="#fff" />
              <Text style={styles.actionButtonText}>Share</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="add-circle-outline" size={24} color="#fff" />
              <Text style={styles.actionButtonText}>Add to Playlist</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      
      {/* Mini Player Controls (when not expanded) */}
      {!isExpanded && showControls && (
        <View style={styles.miniControls}>
          <TouchableOpacity 
            style={styles.miniPlayButton}
            onPress={onPlayPause}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons 
                name={isPlaying ? 'pause' : 'play'} 
                size={24} 
                color="#fff" 
              />
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.miniFavoriteButton}
            onPress={onFavorite}
          >
            <Ionicons 
              name={isFavorite ? 'heart' : 'heart-outline'} 
              size={20} 
              color={isFavorite ? '#ff4081' : '#fff'} 
            />
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(20, 20, 40, 0.95)',
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    padding: 10,
    paddingBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 10,
    overflow: 'hidden',
  },
  trackInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  albumArtContainer: {
    width: 50,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 10,
  },
  albumArt: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  artworkPlaceholder: {
    backgroundColor: 'rgba(138, 43, 226, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackDetails: {
    flex: 1,
    marginRight: 10,
  },
  trackTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
  trackArtist: {
    color: '#aaa',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  extraInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  genre: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  explicitBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    paddingHorizontal: 4,
    marginLeft: 8,
  },
  explicitText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  expandButton: {
    padding: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressBar: {
    flex: 1,
    height: 4,
    marginHorizontal: 8,
  },
  timeText: {
    color: '#888',
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    minWidth: 40,
    textAlign: 'center',
  },
  expandedControls: {
    paddingBottom: 20,
  },
  volumeControl: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  volumeSlider: {
    flex: 1,
    height: 4,
    marginLeft: 10,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  controlButton: {
    padding: 10,
  },
  playButton: {
    backgroundColor: '#8a2be2',
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#8a2be2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
  },
  disabledButton: {
    opacity: 0.5,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 15,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 5,
    fontFamily: 'Inter-Medium',
  },
  miniControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 10,
  },
  miniPlayButton: {
    backgroundColor: 'rgba(138, 43, 226, 0.3)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  miniFavoriteButton: {
    padding: 8,
  },
});

export default MusicPlayer;
