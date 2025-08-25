import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';

const { width, height } = Dimensions.get('window');

const DailyRewardModal = ({ visible, reward, onClaim, onClose }) => {
  const [show, setShow] = useState(false);
  const [claimed, setClaimed] = useState(false);
  
  useEffect(() => {
    if (visible) {
      setShow(true);
      setClaimed(false);
    }
  }, [visible]);

  const handleClaim = async () => {
    if (claimed) return;
    
    setClaimed(true);
    await onClaim();
    
    // Auto-close after animation
    setTimeout(() => {
      setShow(false);
      onClose();
    }, 1500);
  };

  if (!show) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        <LinearGradient
          colors={['#4A148C', '#7B1FA2']}
          style={styles.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.animationContainer}>
            <LottieView
              source={require('../assets/animations/confetti.json')}
              autoPlay
              loop={false}
              style={styles.animation}
            />
          </View>
          
          <Text style={styles.title}>Daily Reward!</Text>
          
          <View style={styles.rewardContainer}>
            <View style={styles.rewardBadge}>
              <MaterialIcons name="card-giftcard" size={48} color="#FFD700" />
            </View>
            <Text style={styles.rewardText}>+{reward.xp} XP</Text>
            <Text style={styles.streakText}>Day {reward.streak} Streak!</Text>
          </View>
          
          <TouchableOpacity 
            style={[styles.claimButton, claimed && styles.claimedButton]}
            onPress={handleClaim}
            disabled={claimed}
          >
            <Text style={styles.buttonText}>
              {claimed ? 'Claimed! 🎉' : 'Claim Reward'}
            </Text>
          </TouchableOpacity>
          
          {claimed && (
            <View style={styles.claimedOverlay}>
              <MaterialIcons name="check-circle" size={64} color="#4CAF50" />
            </View>
          )}
        </LinearGradient>
      </View>
    </View>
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
    width: width * 0.85,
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
    width: '100%',
    height: 150,
    position: 'absolute',
    top: -50,
  },
  animation: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 20,
    marginBottom: 16,
    fontFamily: 'Inter-Bold',
  },
  rewardContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  rewardBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#FFD700',
  },
  rewardText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 8,
  },
  streakText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  claimButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 25,
    marginTop: 16,
    width: '100%',
    alignItems: 'center',
  },
  claimedButton: {
    backgroundColor: '#4CAF50',
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  claimedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
});

export default DailyRewardModal;
