import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Dimensions, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { secretAnimations, getRarityColor } from '../data/chiChiSecrets';

const { width, height } = Dimensions.get('window');

const SecretUnlockAnimation = ({ secret, onComplete, visible }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const particleAnims = useRef([]).current;

  useEffect(() => {
    if (visible && secret) {
      // Initialize particle animations
      const animConfig = secretAnimations[secret.reward.animation] || secretAnimations.sparkle;
      
      // Clear previous animations
      particleAnims.length = 0;
      
      // Create particle animations
      for (let i = 0; i < animConfig.particles; i++) {
        particleAnims.push({
          x: new Animated.Value(width / 2),
          y: new Animated.Value(height / 2),
          opacity: new Animated.Value(1),
          scale: new Animated.Value(0.5)
        });
      }

      // Start main animation sequence
      Animated.sequence([
        // Fade in and scale up
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          })
        ]),
        
        // Hold for a moment
        Animated.delay(1000),
        
        // Start particle animation
        Animated.parallel(
          particleAnims.map((particle, index) => 
            createParticleAnimation(particle, index, animConfig)
          )
        ),
        
        // Fade out
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        })
      ]).start(() => {
        if (onComplete) onComplete();
      });
    }
  }, [visible, secret]);

  const createParticleAnimation = (particle, index, config) => {
    const angle = (index / config.particles) * 2 * Math.PI;
    const radius = 100 + Math.random() * 50;
    const targetX = width / 2 + Math.cos(angle) * radius;
    const targetY = height / 2 + Math.sin(angle) * radius;

    return Animated.parallel([
      Animated.timing(particle.x, {
        toValue: targetX,
        duration: config.duration,
        useNativeDriver: false,
      }),
      Animated.timing(particle.y, {
        toValue: targetY,
        duration: config.duration,
        useNativeDriver: false,
      }),
      Animated.sequence([
        Animated.timing(particle.scale, {
          toValue: 1,
          duration: config.duration * 0.3,
          useNativeDriver: true,
        }),
        Animated.timing(particle.opacity, {
          toValue: 0,
          duration: config.duration * 0.7,
          useNativeDriver: true,
        })
      ])
    ]);
  };

  if (!visible || !secret) return null;

  const animConfig = secretAnimations[secret.reward.animation] || secretAnimations.sparkle;
  const rarityColor = getRarityColor(secret.rarity);

  return (
    <View style={styles.container}>
      <View style={styles.overlay} />
      
      {/* Particles */}
      {particleAnims.map((particle, index) => (
        <Animated.View
          key={index}
          style={[
            styles.particle,
            {
              left: particle.x,
              top: particle.y,
              opacity: particle.opacity,
              transform: [{ scale: particle.scale }],
              backgroundColor: animConfig.colors[index % animConfig.colors.length]
            }
          ]}
        />
      ))}

      {/* Main unlock card */}
      <Animated.View
        style={[
          styles.unlockCard,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
          style={styles.cardGradient}
        >
          <View style={[styles.rarityBorder, { borderColor: rarityColor }]}>
            <Text style={styles.secretIcon}>{secret.icon}</Text>
            <Text style={styles.secretTitle}>{secret.name}</Text>
            <Text style={styles.unlockText}>SECRET UNLOCKED!</Text>
            <Text style={styles.rewardText}>{secret.reward.title}</Text>
            
            {secret.reward.type === 'gems' && (
              <Text style={styles.gemReward}>+{secret.reward.amount} 💎</Text>
            )}
            
            <View style={[styles.rarityIndicator, { backgroundColor: rarityColor }]}>
              <Text style={styles.rarityText}>{secret.rarity.toUpperCase()}</Text>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  particle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  unlockCard: {
    width: width * 0.8,
    maxWidth: 320,
    borderRadius: 20,
    overflow: 'hidden',
  },
  cardGradient: {
    padding: 30,
    alignItems: 'center',
  },
  rarityBorder: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '100%',
  },
  secretIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  secretTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  unlockText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#FFD700',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 2,
  },
  rewardText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginBottom: 16,
  },
  gemReward: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: '#FFD700',
    textAlign: 'center',
    marginBottom: 16,
  },
  rarityIndicator: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
  },
  rarityText: {
    fontSize: 12,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
});

export default SecretUnlockAnimation;
