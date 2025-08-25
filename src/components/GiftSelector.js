import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GiftAnimations } from './GiftAnimations';
import { sendGift, updateUserGemDrops } from '../services/firebaseService';

const GiftSelector = ({ visible, onClose, recipientId, currentUserGemDrops, onGiftSent }) => {
  const [selectedGift, setSelectedGift] = useState(null);
  const [showAnimation, setShowAnimation] = useState(false);

  // Gift definitions from global prompts
  const gifts = [
    {
      id: 'sweetie_pop',
      name: 'Sweetie Pop',
      icon: '🍬',
      cost: 1,
      animation: 'SweetiePopAnimation',
      colors: ['#FF6B9D', '#DA1F62']
    },
    {
      id: 'flower_burst',
      name: 'Flower Burst',
      icon: '💐',
      cost: 5,
      animation: 'FlowerBurstAnimation',
      colors: ['#4ECDC4', '#44A08D']
    },
    {
      id: 'boba_love',
      name: 'Boba Love',
      icon: '🧋',
      cost: 10,
      animation: 'BobaLoveAnimation',
      colors: ['#FF6B35', '#F7931E']
    },
    {
      id: 'chi_paw_hug',
      name: 'Chi-Paw Hug',
      icon: '🐾',
      cost: 15,
      animation: 'ChiPawHugAnimation',
      colors: ['#8A2BE2', '#DA1F62']
    },
    {
      id: 'cake_smash',
      name: 'Cake Smash',
      icon: '🎂',
      cost: 25,
      animation: 'CakeSmashAnimation',
      colors: ['#f093fb', '#f5576c']
    },
    {
      id: 'mini_dragon',
      name: 'Mini Dragon',
      icon: '🐉',
      cost: 40,
      animation: 'MiniDragonAnimation',
      colors: ['#667eea', '#764ba2']
    },
    {
      id: 'cherry_drift',
      name: 'Cherry Drift',
      icon: '🌸',
      cost: 50,
      animation: 'CherryDriftAnimation',
      colors: ['#FF6B9D', '#DA1F62']
    },
    {
      id: 'gem_rocket',
      name: 'Gem Rocket',
      icon: '🚀',
      cost: 75,
      animation: 'GemRocketAnimation',
      colors: ['#4776E6', '#8E54E9']
    },
    {
      id: 'chimmi_crown',
      name: 'ChiMMi Crown',
      icon: '👑',
      cost: 100,
      animation: 'ChiMMiCrownAnimation',
      colors: ['#FFD700', '#FFA500']
    },
    {
      id: 'firework_fiesta',
      name: 'Firework Fiesta',
      icon: '🎆',
      cost: 150,
      animation: 'FireworkFiestaAnimation',
      colors: ['#f093fb', '#f5576c']
    },
    {
      id: 'epic_unicorn',
      name: 'Epic Unicorn',
      icon: '🦄',
      cost: 200,
      animation: 'EpicUnicornAnimation',
      colors: ['#667eea', '#764ba2']
    },
    {
      id: 'legend_castle',
      name: 'Legend Castle',
      icon: '🏰',
      cost: 500,
      animation: 'LegendCastleAnimation',
      colors: ['#4776E6', '#8E54E9']
    },
    {
      id: 'galaxy_gift',
      name: 'Galaxy Gift',
      icon: '🌌',
      cost: 750,
      animation: 'GalaxyGiftAnimation',
      colors: ['#2C3E50', '#4A569D']
    },
    {
      id: 'diamond_rain',
      name: 'Diamond Rain',
      icon: '💎',
      cost: 1000,
      animation: 'DiamondRainAnimation',
      colors: ['#667eea', '#764ba2']
    }
  ];

  const handleGiftSelect = async (gift) => {
    if (currentUserGemDrops < gift.cost) {
      Alert.alert(
        'Insufficient Gem Drops',
        `You need ${gift.cost} Gem Drops to send this gift. You currently have ${currentUserGemDrops}.`
      );
      return;
    }

    Alert.alert(
      'Send Gift',
      `Send ${gift.name} for ${gift.cost} Gem Drops?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Send', 
          onPress: () => sendGiftAnimation(gift),
          style: 'default'
        }
      ]
    );
  };

  const sendGiftAnimation = async (gift) => {
    try {
      // Deduct gems from sender
      const newGemCount = currentUserGemDrops - gift.cost;
      await updateUserGemDrops('current-user-id', newGemCount);

      // Credit gems to recipient (in real app, you'd get recipient's current gems first)
      // await updateUserGemDrops(recipientId, recipientGems + gift.cost);

      // Record gift transaction
      await sendGift({
        giftId: gift.id,
        giftName: gift.name,
        cost: gift.cost,
        senderId: 'current-user-id',
        recipientId: recipientId,
        animation: gift.animation
      });

      // Show animation
      setSelectedGift(gift);
      setShowAnimation(true);
      onClose();

      // Notify parent component
      if (onGiftSent) {
        onGiftSent(gift, newGemCount);
      }

    } catch (error) {
      Alert.alert('Error', 'Failed to send gift. Please try again.');
      console.error('Gift sending error:', error);
    }
  };

  const renderGiftCard = (gift) => {
    const canAfford = currentUserGemDrops >= gift.cost;
    
    return (
      <TouchableOpacity
        key={gift.id}
        style={[styles.giftCard, !canAfford && styles.disabledGiftCard]}
        onPress={() => handleGiftSelect(gift)}
        disabled={!canAfford}
      >
        <LinearGradient
          colors={canAfford ? gift.colors : ['#333', '#444']}
          style={styles.giftGradient}
        >
          <Text style={styles.giftIcon}>{gift.icon}</Text>
          <Text style={[styles.giftName, !canAfford && styles.disabledText]}>
            {gift.name}
          </Text>
          <View style={styles.costContainer}>
            <Ionicons name="diamond" size={12} color={canAfford ? "white" : "#666"} />
            <Text style={[styles.giftCost, !canAfford && styles.disabledText]}>
              {gift.cost}
            </Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const AnimationComponent = selectedGift && GiftAnimations[selectedGift.animation];

  return (
    <>
      <Modal
        visible={visible}
        transparent={true}
        animationType="slide"
        onRequestClose={onClose}
      >
        <BlurView intensity={50} style={styles.modalContainer}>
          <View style={styles.giftSelectorContainer}>
            <LinearGradient
              colors={['#1a1a2e', '#16213e', '#0f3460']}
              style={styles.giftSelectorGradient}
            >
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.headerTitle}>Send Gift</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#DA1F62" />
                </TouchableOpacity>
              </View>

              {/* Gem Drops Balance */}
              <View style={styles.balanceContainer}>
                <LinearGradient
                  colors={['rgba(218, 31, 98, 0.2)', 'rgba(138, 43, 226, 0.2)']}
                  style={styles.balanceGradient}
                >
                  <Ionicons name="diamond" size={20} color="#DA1F62" />
                  <Text style={styles.balanceText}>
                    {currentUserGemDrops} Gem Drops
                  </Text>
                </LinearGradient>
              </View>

              {/* Gift Grid */}
              <ScrollView style={styles.giftsContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.giftsGrid}>
                  {gifts.map(gift => renderGiftCard(gift))}
                </View>
              </ScrollView>

              {/* Footer Info */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  Gifts create amazing animations and support your favorite creators!
                </Text>
              </View>
            </LinearGradient>
          </View>
        </BlurView>
      </Modal>

      {/* Gift Animation Overlay */}
      {showAnimation && selectedGift && AnimationComponent && (
        <Modal
          visible={showAnimation}
          transparent={true}
          animationType="none"
        >
          <View style={styles.animationOverlay}>
            <AnimationComponent
              onComplete={() => {
                setShowAnimation(false);
                setSelectedGift(null);
              }}
            />
          </View>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  giftSelectorContainer: {
    height: '70%',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: 'hidden',
  },
  giftSelectorGradient: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  closeButton: {
    padding: 5,
  },
  balanceContainer: {
    marginBottom: 20,
  },
  balanceGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  balanceText: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  giftsContainer: {
    flex: 1,
  },
  giftsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  giftCard: {
    width: '48%',
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
  },
  disabledGiftCard: {
    opacity: 0.5,
  },
  giftGradient: {
    padding: 15,
    alignItems: 'center',
    minHeight: 100,
    justifyContent: 'space-between',
  },
  giftIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  giftName: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 8,
  },
  costContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  giftCost: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: 'white',
  },
  disabledText: {
    color: '#666',
  },
  footer: {
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  footerText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
    textAlign: 'center',
    lineHeight: 18,
  },
  animationOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    pointerEvents: 'none',
  },
});

export default GiftSelector;
