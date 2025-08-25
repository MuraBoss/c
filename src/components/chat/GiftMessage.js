import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

const RARITY_COLORS = {
  common: '#A0A0A0',
  rare: '#4CAF50',
  epic: '#9C27B0',
  legendary: '#FFC107',
};

const RARITY_NAMES = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

const XP_VALUES = {
  common: 10,
  rare: 25,
  epic: 50,
  legendary: 100,
};

const GiftMessage = ({ message, isCurrentUser, onPress }) => {
  const { 
    giftName, 
    giftEmoji, 
    rarity = 'common', 
    xpValue = 10, 
    senderName, 
    recipientName,
    timestamp,
    isNew = true
  } = message;
  
  // State for interaction
  const [isTapped, setIsTapped] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  
  // Animation values
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(1)).current;
  const detailsHeight = useRef(new Animated.Value(0)).current;

  // Handle tap animation
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsTapped(true);
    setShowDetails(prev => !prev);
    
    Animated.sequence([
      Animated.timing(bounceAnim, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(bounceAnim, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      })
    ]).start(() => {
      setIsTapped(false);
      if (onPress) onPress();
    });
  };

  // Animate details height
  useEffect(() => {
    Animated.spring(detailsHeight, {
      toValue: showDetails ? 1 : 0,
      tension: 40,
      friction: 8,
      useNativeDriver: false,
    }).start();
  }, [showDetails]);

  useEffect(() => {
    // Initial delay for staggered animations
    const initialDelay = isNew ? 100 : 0;
    
    // Scale and fade in with bounce effect
    Animated.sequence([
      Animated.delay(initialDelay),
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1.05,
          friction: 5,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Rarity-based glow effect
    if (rarity === 'legendary' || rarity === 'epic' || rarity === 'rare') {
      const glowSequence = rarity === 'legendary' ? [1, 0.3] : 
                         rarity === 'epic' ? [0.8, 0.2] : [0.6, 0.1];
      
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: glowSequence[0],
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: glowSequence[1],
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      ).start();
    }
    
    // Sparkle animation for rare+ gifts
    if (rarity === 'legendary' || rarity === 'epic' || rarity === 'rare') {
      const sparkleConfig = {
        legendary: { duration: 1500, scale: 1.5 },
        epic: { duration: 2000, scale: 1.3 },
        rare: { duration: 2500, scale: 1.1 }
      };
      
      const { duration, scale } = sparkleConfig[rarity] || { duration: 2000, scale: 1 };
      
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(sparkleAnim, {
              toValue: 1,
              duration: duration,
              useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
              toValue: scale,
              friction: 3,
              useNativeDriver: true,
            })
          ]),
          Animated.parallel([
            Animated.timing(sparkleAnim, {
              toValue: 0,
              duration: duration,
              useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
              toValue: 1,
              friction: 3,
              useNativeDriver: true,
            })
          ])
        ])
      ).start();
    }
  }, []);

  // Rarity configurations with enhanced visual effects
  const rarityConfig = {
    common: {
      color: '#6B7280',
      bgColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E5E7EB',
      glowColor: 'rgba(156, 163, 175, 0.7)',
      label: 'Common',
      icon: 'gift',
      gradient: ['#FFFFFF', '#F3F4F6'],
    },
    rare: {
      color: '#2563EB',
      bgColor: 'rgba(239, 246, 255, 0.95)',
      borderColor: '#60A5FA',
      glowColor: 'rgba(37, 99, 235, 0.7)',
      label: 'Rare',
      icon: 'gift',
      gradient: ['#EFF6FF', '#DBEAFE'],
    },
    epic: {
      color: '#7C3AED',
      bgColor: 'rgba(245, 243, 255, 0.95)',
      borderColor: '#A78BFA',
      glowColor: 'rgba(124, 58, 237, 0.7)',
      label: 'Epic',
      icon: 'gift',
      gradient: ['#F5F3FF', '#EDE9FE'],
    },
    legendary: {
      color: '#D97706',
      bgColor: 'rgba(255, 247, 237, 0.95)',
      borderColor: '#FBBF24',
      glowColor: 'rgba(217, 119, 6, 0.7)',
      label: 'Legendary',
      icon: 'star',
      gradient: ['#FFFBEB', '#FEF3C7'],
    },
  };
  
  const config = rarityConfig[rarity] || rarityConfig.common;
  const isLegendary = rarity === 'legendary';

  // Interpolate sparkle animation
  const sparkleScale = sparkleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.8, 1.2, 0.8],
  });
  
  const sparkleRotate = sparkleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Interpolate details height
  const detailsInterpolatedHeight = detailsHeight.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 80], // Adjust based on your content height
  });

  return (
    <TouchableOpacity 
      activeOpacity={0.8}
      onPress={handlePress}
      style={[styles.container, isCurrentUser ? styles.sent : styles.received]}
    >
      <Animated.View 
        style={[
          styles.giftContainer,
          {
            opacity: opacityAnim,
            transform: [
              { scale: Animated.multiply(scaleAnim, bounceAnim) },
              { 
                translateY: isTapped ? 
                  Animated.multiply(bounceAnim, new Animated.Value(-5)) : 
                  new Animated.Value(0) 
              }
            ],
          },
          rarity === 'legendary' && styles.legendaryGift,
          rarity === 'epic' && styles.epicGift,
          rarity === 'rare' && styles.rareGift,
        ]}
      >
        {/* Glow effect for rare+ gifts */}
        {(rarity === 'legendary' || rarity === 'epic' || rarity === 'rare') && (
          <Animated.View 
            style={[
              styles.glow,
              {
                opacity: glowAnim,
                backgroundColor: RARITY_COLORS[rarity],
              }
            ]} 
          />
        )}
        
        {/* Gift content */}
        <View style={styles.giftContent}>
          <View style={styles.giftHeader}>
            <Text style={styles.senderText} numberOfLines={1}>
              {isCurrentUser ? `To ${recipientName}` : `From ${senderName}`}
            </Text>
            <Text style={styles.timestamp}>{new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>
          
          <View style={styles.giftBody}>
            <View style={styles.giftEmojiContainer}>
              <Animated.Text 
                style={[
                  styles.giftEmoji,
                  {
                    transform: [
                      { scale: scaleAnim },
                      { 
                        rotate: sparkleAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['-10deg', '10deg']
                        }) 
                      }
                    ]
                  }
                ]}
              >
                {giftEmoji}
              </Animated.Text>
              
              {(rarity === 'legendary' || rarity === 'epic' || rarity === 'rare') && (
                <Animated.View 
                  style={[
                    styles.sparkle,
                    { 
                      opacity: sparkleAnim,
                      transform: [{
                        rotate: sparkleAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0deg', '360deg']
                        })
                      }]
                    }
                  ]}
                >
                  <Ionicons 
                    name="sparkles" 
                    size={rarity === 'legendary' ? 24 : rarity === 'epic' ? 20 : 16} 
                    color={RARITY_COLORS[rarity]} 
                  />
                </Animated.View>
              )}
            </View>
            
            <View style={styles.giftInfo}>
              <Text style={styles.giftName} numberOfLines={1}>
                {giftName}
              </Text>
              <View style={styles.xpBadge}>
                <Ionicons 
                  name="star" 
                  size={14} 
                  color={rarity === 'legendary' ? '#FFD700' : RARITY_COLORS[rarity] || '#FFD700'} 
                />
                <Text style={[
                  styles.xpText,
                  { color: RARITY_COLORS[rarity] || '#FFD700' }
                ]}>
                  +{xpValue} XP
                </Text>
              </View>
            </View>
          </View>
          
          {/* Animated details section */}
          <Animated.View 
            style={[
              styles.detailsContainer,
              { height: detailsInterpolatedHeight }
            ]}
          >
            <View style={styles.detailsContent}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Rarity:</Text>
                <View style={[styles.rarityBadge, { backgroundColor: RARITY_COLORS[rarity] }]}>
                  <Text style={styles.rarityText}>
                    {RARITY_NAMES[rarity] || 'Common'}
                  </Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Sent:</Text>
                <Text style={styles.detailValue}>
                  {new Date(timestamp).toLocaleString()}
                </Text>
              </View>
            </View>
          </Animated.View>
          
          <View style={styles.giftFooter}>
            <View style={styles.rarityIndicator}>
              {['common', 'rare', 'epic', 'legendary'].map((r) => (
                <View 
                  key={r}
                  style={[
                    styles.rarityDot,
                    { 
                      backgroundColor: r === rarity ? 
                        RARITY_COLORS[rarity] : 
                        `${RARITY_COLORS[rarity]}40`
                    }
                  ]} 
                />
              ))}
            </View>
            <Text style={styles.tapHint}>
              {showDetails ? 'Tap to collapse' : 'Tap for details'}
            </Text>
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    maxWidth: '85%',
    overflow: 'visible',
  },
  sent: {
    alignSelf: 'flex-end',
  },
  received: {
    alignSelf: 'flex-start',
  },
  giftContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
    width: '100%',
  },
  legendaryGift: {
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  epicGift: {
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  rareGift: {
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  glow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    zIndex: 0,
  },
  giftContent: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  giftHeader: {
    marginBottom: 12,
    zIndex: 2,
  },
  senderText: {
    ...typography.caption,
    fontWeight: '500',
    textAlign: 'center',
  },
  timestamp: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
  },
  giftBody: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  giftEmojiContainer: {
    position: 'relative',
    marginRight: 12,
  },
  giftEmoji: {
    fontSize: 40,
    lineHeight: 48,
  },
  giftInfo: {
    flex: 1,
  },
  giftName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  xpText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  sparkle: {
    position: 'absolute',
    top: -8,
    right: -8,
    zIndex: 1,
  },
  detailsContainer: {
    overflow: 'hidden',
  },
  detailsContent: {
    padding: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginRight: 8,
  },
  detailValue: {
    ...typography.caption,
    color: colors.text,
  },
  rarityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 4,
  },
  rarityText: {
    ...typography.caption,
    color: 'white',
    fontWeight: '700',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  giftFooter: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rarityIndicator: {
    flexDirection: 'row',
  },
  rarityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  tapHint: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
  },
});

export default GiftMessage;
