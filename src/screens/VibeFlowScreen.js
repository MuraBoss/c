import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, PanGestureHandler, Animated, TouchableOpacity, Alert, Image, useRef } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { mockClips, formatDuration, formatNumber } from '../data/vibeFlowClips';
import { getGifts } from '../data/gifts';
import { spendGems, sendGift } from '../services/firebaseService';
import { useChiChiState } from '../contexts/ChiChiStateContext';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

const VibeFlowScreen = () => {
  const { addStatus: triggerStatus } = useChiChiState();
  const [currentIndex, setCurrentIndex] = useState(0);
  const lastScrollTime = useRef(0);
  const scrollCount = useRef(0);
  const scrollTimeout = useRef(null);
  const [clips, setClips] = useState(mockClips);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState(null);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showGiftSelector, setShowGiftSelector] = useState(false);
  const [userGems, setUserGems] = useState(500); // Mock user gems
  
  const translateY = useRef(new Animated.Value(0)).current;
  const panGestureRef = useRef(null);

  const currentClip = clips[currentIndex];
  const gifts = getGifts();

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  useEffect(() => {
    // Auto-play when clip changes
    if (currentClip && currentClip.type === 'audio') {
      loadAndPlayAudio();
    }
  }, [currentIndex]);

  const loadAndPlayAudio = async () => {
    try {
      if (sound) {
        await sound.unloadAsync();
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: currentClip.audioUrl },
        { shouldPlay: true, isLooping: true }
      );
      
      setSound(newSound);
      setIsPlaying(true);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          setPosition(status.positionMillis || 0);
          setDuration(status.durationMillis || 0);
        }
      });
    } catch (error) {
      console.error('Error loading audio:', error);
    }
  };

  const togglePlayPause = async () => {
    if (!sound) return;

    try {
      if (isPlaying) {
        await sound.pauseAsync();
        setIsPlaying(false);
      } else {
        await sound.playAsync();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('Error toggling play/pause:', error);
    }
  };

  const handleSwipe = (direction) => {
    const now = Date.now();
    const timeSinceLastScroll = now - lastScrollTime.current;
    
    // Detect rapid scrolling (less than 500ms between swipes)
    if (timeSinceLastScroll < 500) {
      scrollCount.current += 1;
      
      // Clear any existing timeout
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }
      
      // Set a new timeout
      scrollTimeout.current = setTimeout(() => {
        // If user scrolled rapidly 3 or more times
        if (scrollCount.current >= 3) {
          triggerStatus('VIBE_SURFER', {
            scrollCount: scrollCount.current,
            timestamp: new Date().toISOString()
          });
        }
        // Reset counter after a short delay
        scrollCount.current = 0;
      }, 1000);
    } else {
      scrollCount.current = 1;
    }
    
    lastScrollTime.current = now;
    
    if (direction === 'up' && currentIndex < clips.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (direction === 'down' && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationY: translateY } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event) => {
    if (event.nativeEvent.state === 5) { // END state
      const { translationY, velocityY } = event.nativeEvent;
      
      if (Math.abs(translationY) > 50 || Math.abs(velocityY) > 500) {
        if (translationY < 0) {
          handleSwipe('up');
        } else {
          handleSwipe('down');
        }
      }
      
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleLike = () => {
    setClips(prevClips => 
      prevClips.map((clip, index) => 
        index === currentIndex 
          ? { ...clip, likes: clip.likes + 1 }
          : clip
      )
    );
  };

  const handleGiftPress = () => {
    setShowGiftSelector(true);
  };

  const handleSendGift = async (gift) => {
    try {
      if (userGems < gift.cost) {
        Alert.alert('Insufficient Gems', `You need ${gift.cost} gems to send this gift.`);
        return;
      }

      // Mock spending gems and sending gift
      setUserGems(prev => prev - gift.cost);
      
      setClips(prevClips => 
        prevClips.map((clip, index) => 
          index === currentIndex 
            ? { ...clip, gifts: clip.gifts + 1 }
            : clip
        )
      );

      Alert.alert('Gift Sent!', `You sent a ${gift.name} ${gift.emoji} to ${currentClip.creator.username}!`);
      setShowGiftSelector(false);
    } catch (error) {
      console.error('Error sending gift:', error);
      Alert.alert('Error', 'Failed to send gift. Please try again.');
    }
  };

  const ClipContent = ({ clip }) => (
    <View style={styles.clipContainer}>
      {/* Background/Thumbnail */}
      <Image 
        source={{ uri: clip.thumbnail }}
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      
      {/* Overlay Gradient */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
        style={styles.overlay}
      />

      {/* Play/Pause Button for Audio */}
      {clip.type === 'audio' && (
        <TouchableOpacity style={styles.playButton} onPress={togglePlayPause}>
          <LinearGradient
            colors={['#DA1F62', '#8A2BE2']}
            style={styles.playButtonGradient}
          >
            <Ionicons 
              name={isPlaying ? 'pause' : 'play'} 
              size={40} 
              color="white" 
            />
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Progress Bar for Audio */}
      {clip.type === 'audio' && duration > 0 && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${(position / duration) * 100}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            {formatDuration(position)} / {formatDuration(duration)}
          </Text>
        </View>
      )}

      {/* Creator Info */}
      <View style={styles.creatorInfo}>
        <View style={styles.creatorHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{clip.creator.avatar}</Text>
          </View>
          <View style={styles.creatorDetails}>
            <View style={styles.usernameRow}>
              <Text style={styles.username}>{clip.creator.username}</Text>
              {clip.creator.isVerified && (
                <Ionicons name="checkmark-circle" size={16} color="#4ECDC4" />
              )}
            </View>
            <Text style={styles.level}>Level {clip.creator.level}</Text>
          </View>
        </View>
        
        <Text style={styles.title}>{clip.title}</Text>
        <Text style={styles.description}>{clip.description}</Text>
        
        <View style={styles.hashtags}>
          {clip.hashtags.map((tag, index) => (
            <Text key={index} style={styles.hashtag}>{tag}</Text>
          ))}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <Ionicons name="heart" size={28} color="#FF6B6B" />
          <Text style={styles.actionText}>{formatNumber(clip.likes)}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="chatbubble" size={28} color="#45B7D1" />
          <Text style={styles.actionText}>{formatNumber(clip.comments)}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="share" size={28} color="#96CEB4" />
          <Text style={styles.actionText}>{formatNumber(clip.shares)}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleGiftPress}>
          <LinearGradient
            colors={['#FFD700', '#FFA500']}
            style={styles.giftButton}
          >
            <Ionicons name="gift" size={28} color="white" />
          </LinearGradient>
          <Text style={styles.actionText}>{formatNumber(clip.gifts)}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const GiftSelector = () => (
    <View style={styles.giftSelector}>
      <LinearGradient
        colors={['rgba(26, 26, 46, 0.95)', 'rgba(22, 33, 62, 0.95)']}
        style={styles.giftSelectorGradient}
      >
        <View style={styles.giftHeader}>
          <Text style={styles.giftTitle}>Send a Gift</Text>
          <TouchableOpacity onPress={() => setShowGiftSelector(false)}>
            <Ionicons name="close" size={24} color="#DA1F62" />
          </TouchableOpacity>
        </View>
        
        <Text style={styles.gemsBalance}>Your Gems: {userGems} 💎</Text>
        
        <View style={styles.giftsGrid}>
          {gifts.slice(0, 6).map((gift) => (
            <TouchableOpacity
              key={gift.id}
              style={[
                styles.giftItem,
                userGems < gift.cost && styles.giftItemDisabled
              ]}
              onPress={() => handleSendGift(gift)}
              disabled={userGems < gift.cost}
            >
              <Text style={styles.giftEmoji}>{gift.emoji}</Text>
              <Text style={styles.giftName}>{gift.name}</Text>
              <Text style={styles.giftCost}>{gift.cost} 💎</Text>
            </TouchableOpacity>
          ))}
        </View>
      </LinearGradient>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <PanGestureHandler
        ref={panGestureRef}
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
      >
        <Animated.View 
          style={[
            styles.clipWrapper,
            {
              transform: [{ translateY }]
            }
          ]}
        >
          <ClipContent clip={currentClip} />
        </Animated.View>
      </PanGestureHandler>

      {/* Clip Indicators */}
      <View style={styles.indicators}>
        {clips.map((_, index) => (
          <View
            key={index}
            style={[
              styles.indicator,
              index === currentIndex && styles.activeIndicator
            ]}
          />
        ))}
      </View>

      {/* Gift Selector Modal */}
      {showGiftSelector && <GiftSelector />}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  clipWrapper: {
    height: SCREEN_HEIGHT,
    width: SCREEN_WIDTH,
  },
  clipContainer: {
    flex: 1,
    position: 'relative',
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -40,
    marginLeft: -40,
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
  },
  playButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    position: 'absolute',
    bottom: 200,
    left: 20,
    right: 20,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#DA1F62',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  creatorInfo: {
    position: 'absolute',
    bottom: 80,
    left: 20,
    right: 100,
  },
  creatorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(218, 31, 98, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#DA1F62',
  },
  avatarText: {
    fontSize: 20,
  },
  creatorDetails: {
    flex: 1,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  username: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
  },
  level: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
  },
  title: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#CCCCCC',
    lineHeight: 20,
    marginBottom: 8,
  },
  hashtags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hashtag: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#4ECDC4',
  },
  actionButtons: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    alignItems: 'center',
    gap: 20,
  },
  actionButton: {
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#FFFFFF',
  },
  giftButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicators: {
    position: 'absolute',
    right: 8,
    top: '50%',
    alignItems: 'center',
    gap: 8,
  },
  indicator: {
    width: 4,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
  },
  activeIndicator: {
    backgroundColor: '#DA1F62',
    height: 30,
  },
  giftSelector: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  giftSelectorGradient: {
    flex: 1,
    padding: 20,
  },
  giftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  giftTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
  },
  gemsBalance: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  giftsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  giftItem: {
    width: '30%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  giftItemDisabled: {
    opacity: 0.5,
  },
  giftEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  giftName: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 4,
  },
  giftCost: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    color: '#FFD700',
    textAlign: 'center',
  },
});

export default VibeFlowScreen;
