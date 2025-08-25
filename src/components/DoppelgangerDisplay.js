import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const DoppelgangerDisplay = ({ doppelganger, size = 'normal', showStats = false }) => {
  const bounceAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (doppelganger?.appearance?.animation) {
      startAnimation(doppelganger.appearance.animation);
    }
  }, [doppelganger?.appearance?.animation]);

  const startAnimation = (animationType) => {
    switch (animationType) {
      case 'talking':
        Animated.loop(
          Animated.sequence([
            Animated.timing(bounceAnim, {
              toValue: 1.1,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(bounceAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            })
          ])
        ).start();
        break;
        
      case 'celebrating':
        Animated.loop(
          Animated.sequence([
            Animated.timing(rotateAnim, {
              toValue: 1,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.timing(rotateAnim, {
              toValue: 0,
              duration: 500,
              useNativeDriver: true,
            })
          ]),
          { iterations: 3 }
        ).start();
        break;
        
      case 'dancing':
        Animated.loop(
          Animated.sequence([
            Animated.timing(bounceAnim, {
              toValue: 1.2,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(bounceAnim, {
              toValue: 0.9,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(bounceAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            })
          ])
        ).start();
        break;
        
      default:
        // Idle animation
        Animated.loop(
          Animated.sequence([
            Animated.timing(glowAnim, {
              toValue: 1,
              duration: 2000,
              useNativeDriver: true,
            }),
            Animated.timing(glowAnim, {
              toValue: 0.5,
              duration: 2000,
              useNativeDriver: true,
            })
          ])
        ).start();
    }
  };

  const getMoodColor = (mood) => {
    switch (mood) {
      case 'happy':
        return '#FFD700';
      case 'excited':
        return '#FF6347';
      case 'sad':
        return '#4169E1';
      case 'calm':
        return '#32CD32';
      case 'mischievous':
        return '#9370DB';
      default:
        return '#8A2BE2';
    }
  };

  const getSizeMultiplier = () => {
    switch (size) {
      case 'small':
        return 0.7;
      case 'large':
        return 1.5;
      default:
        return 1;
    }
  };

  if (!doppelganger) return null;

  const moodColor = getMoodColor(doppelganger.personality?.mood);
  const sizeMultiplier = getSizeMultiplier();
  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  return (
    <View style={[styles.container, { transform: [{ scale: sizeMultiplier }] }]}>
      <Animated.View
        style={[
          styles.doppelgangerContainer,
          {
            transform: [
              { scale: bounceAnim },
              { rotate: rotation }
            ],
            opacity: glowAnim
          }
        ]}
      >
        <LinearGradient
          colors={[moodColor + '40', moodColor + '20', 'transparent']}
          style={styles.glowEffect}
        >
          <View style={[styles.avatarContainer, { borderColor: moodColor }]}>
            <Text style={[styles.avatar, { color: moodColor }]}>
              {doppelganger.appearance?.avatar || '🤖'}
            </Text>
          </View>
        </LinearGradient>
      </Animated.View>

      {showStats && (
        <View style={styles.statsContainer}>
          <View style={styles.statBar}>
            <Text style={styles.statLabel}>Energy</Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    width: `${doppelganger.personality?.energy || 50}%`,
                    backgroundColor: moodColor
                  }
                ]} 
              />
            </View>
          </View>
          
          <View style={styles.statBar}>
            <Text style={styles.statLabel}>Mood</Text>
            <Text style={[styles.moodText, { color: moodColor }]}>
              {doppelganger.personality?.mood || 'neutral'}
            </Text>
          </View>
        </View>
      )}

      {doppelganger.behaviors?.lastAction && (
        <View style={styles.actionBubble}>
          <Text style={styles.actionText}>
            {getActionEmoji(doppelganger.behaviors.lastAction)}
          </Text>
        </View>
      )}
    </View>
  );
};

const getActionEmoji = (action) => {
  switch (action) {
    case 'message':
      return '💬';
    case 'gift_sent':
      return '🎁';
    case 'pod_join':
      return '🎙️';
    case 'level_up':
      return '⬆️';
    default:
      return '✨';
  }
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  doppelgangerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowEffect: {
    borderRadius: 40,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  avatar: {
    fontSize: 28,
  },
  statsContainer: {
    marginTop: 8,
    alignItems: 'center',
  },
  statBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: 'Inter-Medium',
    color: 'rgba(255,255,255,0.7)',
    width: 40,
  },
  progressBar: {
    width: 60,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    marginLeft: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  moodText: {
    fontSize: 10,
    fontFamily: 'Inter-Medium',
    marginLeft: 8,
    textTransform: 'capitalize',
  },
  actionBubble: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 12,
  },
});

export default DoppelgangerDisplay;
