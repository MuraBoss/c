import React from 'react';
import { View, TouchableOpacity, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useChiChiState } from '../contexts/ChiChiStateContext';

const ChiChiStatusIndicator = ({ onPress }) => {
  const { mood, energy } = useChiChiState();
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  
  // Get color based on mood
  const getMoodColor = () => {
    switch(mood) {
      case 'happy': return '#4caf50';
      case 'hype': return '#ff4081';
      case 'shy': return '#2196f3';
      case 'salty': return '#ff9800';
      case 'tired': return '#9e9e9e';
      default: return '#6e45e2';
    }
  };
  
  // Get icon based on mood
  const getMoodIcon = () => {
    switch(mood) {
      case 'happy': return 'happy-outline';
      case 'hype': return 'flame-outline';
      case 'shy': return 'eye-off-outline';
      case 'salty': return 'flame-outline';
      case 'tired': return 'moon-outline';
      default: return 'happy-outline';
    }
  };
  
  // Pulsing animation for low energy
  React.useEffect(() => {
    if (energy < 20) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.7,
            duration: 1000,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease)
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease)
          })
        ])
      );
      
      pulse.start();
      return () => pulse.stop();
    }
  }, [energy]);

  return (
    <TouchableOpacity 
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Animated.View 
        style={[
          styles.statusDot, 
          { 
            backgroundColor: getMoodColor(),
            opacity: energy < 20 ? pulseAnim : 1,
            transform: [{ scale: energy < 20 ? pulseAnim : 1 }]
          }
        ]}
      >
        <Ionicons 
          name={getMoodIcon()} 
          size={18} 
          color="#fff" 
          style={styles.icon} 
        />
      </Animated.View>
      
      {/* Energy bar */}
      <View style={styles.energyBar}>
        <View 
          style={[
            styles.energyFill, 
            { 
              width: `${energy}%`,
              backgroundColor: energy > 70 ? '#4caf50' : energy > 30 ? '#ff9800' : '#f44336'
            }
          ]} 
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    alignItems: 'flex-end',
    zIndex: 100,
  },
  statusDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#6e45e2',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  icon: {
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  energyBar: {
    width: 36,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    marginTop: 4,
    overflow: 'hidden',
  },
  energyFill: {
    height: '100%',
    borderRadius: 2,
  },
});

export default ChiChiStatusIndicator;
