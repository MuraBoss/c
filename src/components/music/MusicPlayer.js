import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';

const MusicPlayer = ({ currentTrack, isPlaying, onPlayPause, onNext, onPrevious, progress = 0, duration = 0 }) => {
  const [rotateAnim] = useState(new Animated.Value(0));
  
  // Animation for the vinyl rotation
  useEffect(() => {
    const rotateRecord = () => {
      rotateAnim.setValue(0);
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && isPlaying) {
          rotateRecord();
        }
      });
    };

    if (isPlaying) {
      rotateRecord();
    } else {
      rotateAnim.stopAnimation();
    }

    return () => {
      rotateAnim.stopAnimation();
    };
  }, [isPlaying]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const formatTime = (timeInSeconds) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.artworkContainer}>
        <Animated.View 
          style={[
            styles.vinyl, 
            { transform: [{ rotate }] },
            !isPlaying && styles.vinylPaused
          ]}
        >
          <View style={styles.vinylInner}>
            <View style={styles.vinylHole} />
          </View>
        </Animated.View>
        
        {currentTrack?.artwork ? (
          <Image 
            source={{ uri: currentTrack.artwork }} 
            style={styles.artwork}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.artwork, styles.artworkPlaceholder]}>
            <Ionicons name="musical-notes" size={50} color="#fff" />
          </View>
        )}
      </View>

      <View style={styles.trackInfo}>
        <Text style={styles.trackName} numberOfLines={1}>
          {currentTrack?.title || 'No track selected'}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {currentTrack?.artist || 'Unknown Artist'}
        </Text>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.timeContainer}>
          <Text style={styles.timeText}>{formatTime(progress)}</Text>
          <Text style={styles.timeText}>{formatTime(duration)}</Text>
        </View>
        <Slider
          style={styles.progressBar}
          minimumValue={0}
          maximumValue={duration || 1}
          value={progress}
          minimumTrackTintColor="#9F7AEA"
          maximumTrackTintColor="#4A4A4A"
          thumbTintColor="#9F7AEA"
          onSlidingComplete={(value) => {
            // Handle seek
          }}
        />
      </View>

      <View style={styles.controls}>
        <TouchableOpacity onPress={onPrevious} style={styles.controlButton}>
          <Ionicons name="play-skip-back" size={32} color="#fff" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          onPress={onPlayPause} 
          style={[styles.controlButton, styles.playButton]}
        >
          <Ionicons 
            name={isPlaying ? 'pause' : 'play'} 
            size={36} 
            color="#fff" 
          />
        </TouchableOpacity>
        
        <TouchableOpacity onPress={onNext} style={styles.controlButton}>
          <Ionicons name="play-skip-forward" size={32} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.extraControls}>
        <TouchableOpacity style={styles.extraButton}>
          <Ionicons name="heart-outline" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.extraButton}>
          <Ionicons name="share-social-outline" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.extraButton}>
          <Ionicons name="ellipsis-horizontal" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: 'center',
    width: '100%',
  },
  artworkContainer: {
    width: 250,
    height: 250,
    marginBottom: 30,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  artwork: {
    width: 180,
    height: 180,
    borderRadius: 12,
    position: 'absolute',
    zIndex: 2,
  },
  artworkPlaceholder: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  vinyl: {
    width: '100%',
    height: '100%',
    borderRadius: 125,
    borderWidth: 10,
    borderColor: '#333',
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
  },
  vinylInner: {
    width: '60%',
    height: '60%',
    borderRadius: 100,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  vinylHole: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#444',
  },
  vinylPaused: {
    opacity: 0.7,
  },
  trackInfo: {
    alignItems: 'center',
    marginBottom: 30,
    width: '100%',
  },
  trackName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 5,
    fontFamily: 'Inter-Bold',
    maxWidth: '90%',
    textAlign: 'center',
  },
  artistName: {
    color: '#aaa',
    fontSize: 16,
    fontFamily: 'Inter-Medium',
  },
  progressContainer: {
    width: '100%',
    marginBottom: 30,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  timeText: {
    color: '#aaa',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  progressBar: {
    width: '100%',
    height: 4,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    width: '100%',
  },
  controlButton: {
    marginHorizontal: 15,
    padding: 10,
  },
  playButton: {
    backgroundColor: '#9F7AEA',
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  extraControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '80%',
  },
  extraButton: {
    marginHorizontal: 15,
    padding: 10,
  },
});

export default MusicPlayer;
