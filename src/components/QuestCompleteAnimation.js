import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const QuestCompleteAnimation = ({ quest, onComplete }) => {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(100)).current;
  
  // Reward icons with animations
  const rewardIcons = [
    { type: 'xp', icon: 'star', color: '#FFD700', value: quest?.rewards?.xp || 0 },
    { type: 'gems', icon: 'diamond', color: '#4FC3F7', value: quest?.rewards?.gems || 0 }
  ].filter(reward => reward.value > 0);

  useEffect(() => {
    // Animation sequence
    Animated.sequence([
      // Scale and fade in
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
        }),
      ]),
      // Slide up rewards
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      })
    ]).start();

    // Auto-dismiss after animation completes
    const timer = setTimeout(() => {
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(onComplete);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  if (!quest) return null;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View 
        style={[
          styles.container,
          {
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        <LinearGradient
          colors={['#6e45e2', '#88d3ce']}
          style={styles.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.header}>
            <MaterialIcons name="emoji-events" size={40} color="#FFD700" />
            <Text style={styles.title}>Quest Complete!</Text>
            <Text style={styles.questName}>{quest.title}</Text>
          </View>

          <Animated.View 
            style={[
              styles.rewardsContainer,
              { transform: [{ translateY: slideAnim }] }
            ]}
          >
            <Text style={styles.rewardsTitle}>You earned:</Text>
            <View style={styles.rewardsList}>
              {rewardIcons.map((reward, index) => (
                <View key={index} style={styles.rewardItem}>
                  <MaterialIcons 
                    name={reward.icon} 
                    size={28} 
                    color={reward.color} 
                    style={styles.rewardIcon}
                  />
                  <Text style={styles.rewardText}>
                    {reward.value} {reward.type.toUpperCase()}
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>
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
    elevation: 10,
  },
  container: {
    width: width * 0.85,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  gradient: {
    padding: 25,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 10,
    fontFamily: 'Inter-Bold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  questName: {
    fontSize: 18,
    color: '#fff',
    marginTop: 5,
    textAlign: 'center',
    fontFamily: 'Inter-SemiBold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)', 
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  rewardsContainer: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.15)', 
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
  },
  rewardsTitle: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 10,
    fontFamily: 'Inter-Medium',
  },
  rewardsList: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  rewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 15,
  },
  rewardIcon: {
    marginRight: 5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  rewardText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
});

export default QuestCompleteAnimation;
