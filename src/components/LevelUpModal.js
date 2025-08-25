import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';

const { width, height } = Dimensions.get('window');

const LevelUpModal = ({ visible, level, onClose }) => {
  const scaleValue = new Animated.Value(0.5);
  const opacityValue = new Animated.Value(0);
  
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleValue, {
          toValue: 1,
          useNativeDriver: true,
          friction: 5,
        }),
        Animated.timing(opacityValue, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
      
      // Auto-hide after 3 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      
      return () => clearTimeout(timer);
    } else {
      scaleValue.setValue(0.5);
      opacityValue.setValue(0);
    }
  }, [visible]);
  
  if (!visible) return null;
  
  return (
    <Animated.View style={[styles.overlay, { opacity: opacityValue }]}>
      <Animated.View 
        style={[
          styles.container, 
          { 
            transform: [{ scale: scaleValue }],
            opacity: opacityValue,
          }
        ]}
      >
        <LinearGradient
          colors={['#8E2DE2', '#4A00E0']}
          style={styles.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.animationContainer}>
            <LottieView
              source={require('../assets/animations/level-up.json')}
              autoPlay
              loop={false}
              style={styles.animation}
            />
          </View>
          
          <Text style={styles.title}>Level Up!</Text>
          <View style={styles.levelContainer}>
            <Text style={styles.levelText}>{level - 1}</Text>
            <MaterialIcons name="arrow-forward" size={32} color="#FFF" style={styles.arrowIcon} />
            <Text style={[styles.levelText, styles.newLevelText]}>{level}</Text>
          </View>
          
          <Text style={styles.congratsText}>
            You've reached level {level}!
          </Text>
        </LinearGradient>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  container: {
    width: width * 0.8,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  gradient: {
    padding: 24,
    alignItems: 'center',
  },
  animationContainer: {
    width: 150,
    height: 150,
    marginBottom: -30,
  },
  animation: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 16,
    fontFamily: 'Inter-Bold',
  },
  levelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  levelText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFD700',
    fontFamily: 'Inter-Black',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  newLevelText: {
    fontSize: 56,
    color: '#FFF',
  },
  arrowIcon: {
    marginHorizontal: 16,
  },
  congratsText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'Inter-Medium',
  },
});

export default LevelUpModal;
