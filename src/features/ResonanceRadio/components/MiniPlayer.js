import React, { useCallback } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Animated,
  Easing,
  Dimensions,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const MiniPlayer = ({
  track,
  isPlaying = false,
  isLoading = false,
  onExpand,
  onPlayPause,
  onNext,
  onPrevious,
  isFavorite = false,
  onFavorite,
  showControls = true,
  style
}) => {
  // Handle press on the mini player
  const handlePress = useCallback(() => {
    if (onExpand) {
      onExpand();
    }
  }, [onExpand]);

  // Handle play/pause press
  const handlePlayPause = useCallback((e) => {
    e?.stopPropagation();
    if (onPlayPause) {
      onPlayPause();
    }
  }, [onPlayPause]);

  // Handle favorite press
  const handleFavorite = useCallback((e) => {
    e?.stopPropagation();
    if (onFavorite) {
      onFavorite();
    }
  }, [onFavorite]);

  if (!track) return null;

  return (
    <TouchableOpacity 
      activeOpacity={0.9}
      onPress={handlePress}
      style={[styles.container, style]}
    >
      <LinearGradient
        colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.9)']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          {/* Track Info */}
          <View style={styles.trackInfo}>
            {track.artwork ? (
              <Image 
                source={{ uri: track.artwork }} 
                style={styles.artwork} 
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.artwork, styles.artworkPlaceholder]}>
                <Ionicons name="musical-notes" size={24} color="#666" />
              </View>
            )}
            
            <View style={styles.trackTextContainer}>
              <Text 
                style={styles.trackTitle} 
                numberOfLines={1} 
                ellipsizeMode="tail"
              >
                {track.title || 'Unknown Track'}
              </Text>
              <Text 
                style={styles.artistText} 
                numberOfLines={1} 
                ellipsizeMode="tail"
              >
                {track.artist || 'Unknown Artist'}
              </Text>
            </View>
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            {showControls && (
              <>
                <TouchableOpacity 
                  style={styles.controlButton}
                  onPress={handleFavorite}
                  hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                >
                  <Ionicons 
                    name={isFavorite ? "heart" : "heart-outline"} 
                    size={24} 
                    color={isFavorite ? "#ff4d4f" : "#fff"} 
                  />
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.playButton}
                  onPress={handlePlayPause}
                  disabled={isLoading}
                  hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#8a2be2" />
                  ) : (
                    <Ionicons 
                      name={isPlaying ? "pause" : "play"} 
                      size={28} 
                      color="#fff" 
                    />
                  )}
                </TouchableOpacity>
              </>
            )}
            
            <TouchableOpacity 
              onPress={onExpand}
              style={styles.expandButton}
              hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
            >
              <Ionicons 
                name="chevron-up" 
                size={24} 
                color="#fff" 
              />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#1a1a1a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 1000,
  },
  gradient: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 16,
    height: 70,
  },
  trackInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  artwork: {
    width: 50,
    height: 50,
    borderRadius: 6,
    backgroundColor: '#2a2a2a',
  },
  artworkPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackTextContainer: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  trackTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  artistText: {
    color: '#aaa',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  controlButton: {
    padding: 8,
  },
  playButton: {
    padding: 8,
    marginHorizontal: 4,
  },
  expandButton: {
    padding: 8,
    marginLeft: 4,
  },
  // Animation styles
  progressBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#8a2be2',
  },
});

export default React.memo(MiniPlayer);
