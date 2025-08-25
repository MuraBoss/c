import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';

const LevelUpNotification = ({ level, onClose, visible }) => {
  const scale = useRef(new Animated.Value(0.8)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (visible) {
      // Trigger haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      
      // Animation sequence
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          bounciness: 10,
        }),
        Animated.spring(opacity, {
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 10,
        }),
      ]).start();

      // Auto-hide after 3 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 3000);

      return () => clearTimeout(timer);
    } else {
      // Reset animations when hiding
      scale.setValue(0.8);
      opacity.setValue(0);
      translateY.setValue(20);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
      <Animated.View 
        style={[
          styles.container,
          {
            opacity,
            transform: [
              { scale },
              { translateY }
            ]
          }
        ]}
      >
        <LinearGradient
          colors={['#6C5CE7', '#A55EEA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <Text style={styles.levelText}>Level Up!</Text>
            <View style={styles.levelContainer}>
              <Text style={styles.oldLevel}>{level - 1}</Text>
              <Text style={styles.arrow}>→</Text>
              <Text style={styles.newLevel}>{level}</Text>
            </View>
            <View style={styles.confettiContainer}>
              {[...Array(12)].map((_, i) => (
                <Text 
                  key={i} 
                  style={[
                    styles.confetti, 
                    {
                      transform: [
                        { rotate: `${i * 30}deg` },
                        { translateX: 60 }
                      ]
                    }
                  ]}
                >
                  🎉
                </Text>
              ))}
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  container: {
    width: 280,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  gradient: {
    padding: 2,
    borderRadius: 24,
  },
  content: {
    backgroundColor: '#1A1A2E',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    fontFamily: 'Inter-Bold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  levelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  oldLevel: {
    fontSize: 48,
    color: '#A0A0A0',
    fontFamily: 'Inter-Bold',
    minWidth: 80,
    textAlign: 'center',
  },
  newLevel: {
    fontSize: 64,
    color: '#6C5CE7',
    fontFamily: 'Inter-Bold',
    minWidth: 80,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 255, 255, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  arrow: {
    fontSize: 36,
    color: '#FFFFFF',
    marginHorizontal: 8,
  },
  confettiContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: -1,
  },
  confetti: {
    position: 'absolute',
    fontSize: 24,
    opacity: 0.8,
  },
});

export default LevelUpNotification;
