import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const EMOJI_MAP = {
  '👀': 'eye',
  '😏': 'happy',
  '🤫': 'happy',
  '😜': 'happy',
  '🚀': 'rocket',
  '🎢': 'happy',
  '🎉': 'happy',
  '🧠': 'happy',
  '💃': 'happy',
  '🔥': 'flame',
  '🎧': 'headset',
};

const ChiChiStatus = ({ message, style }) => {
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  
  // Extract emoji from message
  const emojiMatch = message?.match(/\p{Emoji}/u);
  const emoji = emojiMatch ? emojiMatch[0] : '💭';
  const emojiType = EMOJI_MAP[emoji] || 'happy';
  
  // Animation on mount
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.quad),
      }),
    ]).start();
    
    return () => {
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
    };
  }, [message]);
  
  // Get appropriate gradient colors based on emoji type
  const getGradientColors = () => {
    switch (emojiType) {
      case 'eye':
        return ['#8A2BE2', '#4B0082'];
      case 'rocket':
        return ['#FF6B6B', '#FF8E53'];
      case 'flame':
        return ['#FF9500', '#FF2D55'];
      case 'headset':
        return ['#5AC8FA', '#007AFF'];
      case 'happy':
      default:
        return ['#34C759', '#30D158'];
    }
  };
  
  return (
    <Animated.View 
      style={[
        styles.container,
        style,
        {
          opacity: opacityAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <LinearGradient
        colors={getGradientColors()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <Text style={styles.emoji}>
            {emoji}
          </Text>
          <Text style={styles.text}>
            {message}
          </Text>
        </View>
        <View style={styles.tail} />
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    alignSelf: 'flex-start',
    maxWidth: '85%',
  },
  gradient: {
    borderRadius: 18,
    padding: 12,
    paddingBottom: 14,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 20,
    marginRight: 8,
  },
  text: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  tail: {
    position: 'absolute',
    bottom: -8,
    left: 20,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#34C759', // Default color, will be overridden by gradient
  },
});

export default ChiChiStatus;
