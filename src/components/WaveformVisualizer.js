import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Dimensions, Easing } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const WAVEFORM_WIDTH = SCREEN_WIDTH * 0.6;
const BAR_WIDTH = 3;
const BAR_MARGIN = 2;
const MAX_BAR_HEIGHT = 24;

export const WaveformVisualizer = ({
  isRecording = false,
  isPlaying = false,
  duration = 0,
  currentTime = 0,
  waveformData = null,
  style,
}) => {
  const animation = useRef(new Animated.Value(0)).current;
  const [bars, setBars] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Generate random bars if no waveform data is provided
  useEffect(() => {
    if (waveformData && waveformData.length > 0) {
      setBars(waveformData);
      setIsInitialized(true);
    } else if (!isInitialized) {
      // Generate random waveform data
      const barCount = Math.floor(WAVEFORM_WIDTH / (BAR_WIDTH + BAR_MARGIN * 2));
      const randomBars = Array(barCount).fill(0).map(() => 
        Math.random() * 0.6 + 0.4 // Random height between 0.4 and 1.0
      );
      setBars(randomBars);
      setIsInitialized(true);
    }
  }, [waveformData, isInitialized]);

  // Animate the waveform when recording or playing
  useEffect(() => {
    if (isRecording || isPlaying) {
      animation.setValue(0);
      Animated.loop(
        Animated.timing(animation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.linear,
        })
      ).start();
    } else {
      animation.setValue(0);
    }

    return () => {
      animation.stopAnimation();
    };
  }, [isRecording, isPlaying]);

  // Calculate progress for seekable waveform
  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;
  const progressWidth = WAVEFORM_WIDTH * progress;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.waveformContainer}>
        {bars.map((height, index) => {
          const barHeight = height * MAX_BAR_HEIGHT;
          const isActive = (index / bars.length) < progress;
          
          return (
            <View 
              key={`bar-${index}`}
              style={[
                styles.bar,
                {
                  height: barHeight,
                  marginLeft: index === 0 ? 0 : BAR_MARGIN * 2,
                  backgroundColor: isActive ? '#8A2BE2' : '#E0E0E0',
                },
                (isRecording || isPlaying) && {
                  transform: [
                    {
                      scaleY: animation.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [1, 1.2, 1],
                      }),
                    },
                  ],
                },
              ]}
            />
          );
        })}
      </View>
      
      {/* Progress indicator */}
      <View style={[styles.progressIndicator, { width: progressWidth }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: WAVEFORM_WIDTH,
    height: MAX_BAR_HEIGHT + 4,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  bar: {
    width: BAR_WIDTH,
    borderRadius: BAR_WIDTH / 2,
    backgroundColor: '#E0E0E0',
  },
  progressIndicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
});

export default WaveformVisualizer;
