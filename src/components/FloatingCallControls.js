import React, { useState, useEffect, useRef } from 'react';
import { View, TouchableOpacity, Text, Animated, Easing, StyleSheet } from 'react-native';
import { Ionicons, FontAwesome } from '@expo/vector-icons';

const FloatingCallControls = ({
  isMuted,
  isVideoOn,
  participants = [],
  onMutePress,
  onVideoToggle,
  onEndCall,
  onShowParticipants,
  onRaiseHand,
  colors
}) => {
  const [isHandRaised, setIsHandRaised] = useState(false);
  const handAnimation = useRef(new Animated.Value(0)).current;

  // Handle raise hand animation
  useEffect(() => {
    if (isHandRaised) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(handAnimation, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease)
          }),
          Animated.timing(handAnimation, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease)
          })
        ])
      ).start();
    } else {
      handAnimation.setValue(0);
      Animated.timing(handAnimation).stop();
    }
  }, [isHandRaised]);

  const handleRaiseHand = () => {
    const newState = !isHandRaised;
    setIsHandRaised(newState);
    onRaiseHand?.(newState);
  };

  return (
    <View style={styles.container}>
      {/* Mic Toggle */}
      <Animated.View style={{
    transform: [{
      scale: isMuted ? 0.95 : 1.05
    }]
  }}>
    <TouchableOpacity 
      style={[
        styles.controlButton, 
        { 
          backgroundColor: isMuted ? '#ef4444' : '#10b981',
          shadowColor: isMuted ? '#ef4444' : '#10b981',
        }
      ]}
      onPress={onMutePress}
      activeOpacity={0.7}
    >
      <Ionicons 
        name={isMuted ? 'mic-off' : 'mic'} 
        size={24} 
        color="white" 
      />
    </TouchableOpacity>
  </Animated.View>

      {/* Camera Toggle */}
      <Animated.View style={{
        transform: [{
          scale: !isVideoOn ? 0.95 : 1.05
        }]
      }}>
        <TouchableOpacity 
          style={[
            styles.controlButton, 
            { 
              backgroundColor: !isVideoOn ? '#f59e0b' : '#3b82f6',
              shadowColor: !isVideoOn ? '#f59e0b' : '#3b82f6',
            }
          ]}
          onPress={onVideoToggle}
          activeOpacity={0.7}
        >
          <Ionicons 
            name={!isVideoOn ? 'videocam-off' : 'videocam'} 
            size={24} 
            color="white" 
          />
        </TouchableOpacity>
      </Animated.View>

      {/* Participants */}
      <Animated.View>
        <TouchableOpacity 
          style={[
            styles.controlButton, 
            { 
              backgroundColor: '#8b5cf6',
              shadowColor: '#8b5cf6',
            }
          ]}
          onPress={onShowParticipants}
          activeOpacity={0.7}
        >
        <Ionicons name="people" size={24} color="white" />
        {participants.length > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{participants.length}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Raise Hand */}
      <Animated.View style={{
        transform: [{
          scale: isHandRaised ? 1.1 : 1
        }]
      }}>
        <TouchableOpacity 
          style={[
            styles.controlButton, 
            { 
              backgroundColor: isHandRaised ? '#f97316' : '#6b7280',
              shadowColor: isHandRaised ? '#f97316' : '#6b7280',
            }
          ]}
          onPress={handleRaiseHand}
          activeOpacity={0.7}
        >
        <Animated.View 
          style={{
            transform: [{
              translateY: handAnimation.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, -5, 0]
              })
            }]
          }}
        >
          <FontAwesome 
            name="hand-paper-o" 
            size={24} 
            color="white" 
            style={{ transform: [{ rotate: isHandRaised ? '0deg' : '45deg' }] }}
          />
        </Animated.View>
      </TouchableOpacity>

      {/* End Call */}
      <TouchableOpacity 
        style={[styles.controlButton, { backgroundColor: '#ef4444' }]}
        onPress={onEndCall}
        activeOpacity={0.8}
      >
        <Ionicons name="call" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    transform: [{ scale: 1 }],
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default FloatingCallControls;
