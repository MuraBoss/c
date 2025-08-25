import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Image, 
  Dimensions, 
  Animated,
  Easing,
  TouchableWithoutFeedback
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme';
import { getGems, spendGems } from '../../services/firebaseService';
import { useAuth } from '../../contexts/AuthContext';
import { getGiftsByPriceRange, getGiftsByRarity } from '../../data/gifts';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
const ITEM_WIDTH = (width - spacing.large * 3) / 2;

const GiftSelectionModal = ({ visible, onClose, onSelectGift, recipientId }) => {
  const { user } = useAuth();
  const [gems, setGems] = useState(0);
  const [affordableGifts, setAffordableGifts] = useState([]);
  const [selectedTab, setSelectedTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Animation refs
  const modalScale = useRef(new Animated.Value(0.9)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const [selectedGiftId, setSelectedGiftId] = useState(null);
  
  // Rarity tabs
  const tabs = [
    { id: 'all', label: 'All Gifts' },
    { id: 'common', label: 'Common' },
    { id: 'rare', label: 'Rare' },
    { id: 'epic', label: 'Epic' },
    { id: 'legendary', label: 'Legendary' },
  ];

  // Animation effects
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(modalScale, {
          toValue: 1,
          useNativeDriver: true,
          friction: 8,
        }),
        Animated.timing(modalOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
      
      // Load gems and gifts when modal becomes visible
      loadGemsAndGifts();
    } else {
      // Reset animations when modal is closed
      modalScale.setValue(0.9);
      modalOpacity.setValue(0);
    }
  }, [visible]);
  
  const loadGemsAndGifts = async () => {
    if (!user?.uid) return;
    
    try {
      setLoading(true);
      const userGems = await getGems(user.uid);
      setGems(userGems);
      
      // Get filtered gifts based on tab selection
      let gifts = [];
      if (selectedTab === 'all') {
        gifts = getGiftsByPriceRange(0, userGems);
      } else {
        gifts = getGiftsByRarity(selectedTab).filter(gift => gift.cost <= userGems);
      }
      
      setAffordableGifts(gifts);
      setError(null);
    } catch (err) {
      console.error('Error loading gifts:', err);
      setError('Failed to load gifts. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  // Reload gifts when tab changes
  useEffect(() => {
    if (visible) {
      loadGemsAndGifts();
    }
  }, [selectedTab, visible]);

  const handleGiftSelect = async (gift) => {
    if (!user?.uid) return;
    
    try {
      // Play haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Set selected gift for visual feedback
      setSelectedGiftId(gift.id);
      
      // Check if user has enough gems
      if (gems < gift.cost) {
        setError(`You need ${gift.cost - gems} more gems to send this gift`);
        
        // Shake animation for insufficient gems
        const shake = new Animated.Value(0);
        Animated.sequence([
          Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
          Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
          Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
          Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true })
        ]).start();
        
        return;
      }
      
      // Spend gems
      await spendGems(user.uid, gift.cost);
      
      // Update local gems count
      setGems(prev => prev - gift.cost);
      
      // Call the onSelectGift callback with the selected gift
      onSelectGift(gift);
      onClose();
    } catch (err) {
      console.error('Error sending gift:', err);
      setError('Failed to send gift. Please try again.');
    }
  };

  const renderGiftItem = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.giftItem,
        gems < item.cost && styles.disabledGift
      ]}
      onPress={() => handleGiftSelect(item)}
      disabled={gems < item.cost}
      activeOpacity={0.7}
    >
      <View style={styles.giftEmojiContainer}>
        <Text style={styles.giftEmoji}>{item.emoji}</Text>
        {item.rarity === 'legendary' && (
          <View style={styles.legendaryBadge}>
            <Ionicons name="sparkles" size={12} color="gold" />
          </View>
        )}
      </View>
      <Text style={styles.giftName} numberOfLines={1}>
        {item.name}
      </Text>
      <View style={styles.giftCostContainer}>
        <Ionicons name="diamond" size={16} color={colors.primary} />
        <Text style={styles.giftCost}>{item.cost}</Text>
      </View>
      {item.rarity && item.rarity !== 'common' && (
        <View style={[styles.rarityBadge, { backgroundColor: getRarityColor(item.rarity) }]}>
          <Text style={styles.rarityText}>{item.rarity.charAt(0).toUpperCase() + item.rarity.slice(1)}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const getRarityColor = (rarity) => {
    switch (rarity) {
      case 'rare':
        return '#4CAF50';
      case 'epic':
        return '#9C27B0';
      case 'legendary':
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <TouchableWithoutFeedback>
            <Animated.View 
              style={[
                styles.modalContent,
                { 
                  transform: [{ scale: modalScale }],
                  opacity: modalOpacity 
                }
              ]}
            >
              <LinearGradient
                colors={['#1a1a2e', '#16213e']}
                style={styles.gradientBackground}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Send a Gift</Text>
                  <TouchableOpacity 
                    onPress={onClose} 
                    style={styles.closeButton}
                    hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                  >
                    <Ionicons name="close" size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>
                
                <View style={styles.gemsContainer}>
                  <Ionicons name="diamond" size={20} color="#7C3AED" />
                  <Text style={styles.gemsText}>{gems.toLocaleString()}</Text>
                  <TouchableOpacity 
                    style={styles.addGemsButton}
                    onPress={() => {
                      // TODO: Implement add gems flow
                      Haptics.selectionAsync();
                    }}
                  >
                    <Ionicons name="add-circle" size={16} color="#7C3AED" />
                  </TouchableOpacity>
                </View>
                
                {/* Rarity Tabs */}
                <View style={styles.tabsContainer}>
                  <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={tabs}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.tabItem,
                          selectedTab === item.id && styles.tabItemActive
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelectedTab(item.id);
                        }}
                      >
                        <Text 
                          style={[
                            styles.tabText,
                            selectedTab === item.id && styles.tabTextActive
                          ]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.tabsList}
                  />
                </View>
                
                {error && (
                  <View style={styles.errorContainer}>
                    <Ionicons name="warning" size={16} color="#FF6B6B" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}
                
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <Ionicons name="gift" size={40} color={colors.primary} />
                    <Text style={styles.loadingText}>Loading gifts...</Text>
                  </View>
                ) : affordableGifts.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="sad-outline" size={40} color={colors.textSecondary} />
                    <Text style={styles.emptyStateText}>No gifts available</Text>
                    <Text style={styles.emptyStateSubtext}>You don't have enough gems to send any gifts</Text>
                  </View>
                ) : (
                  <FlatList
                    data={affordableGifts}
                    renderItem={renderGiftItem}
                    keyExtractor={(item) => item.id}
                    numColumns={2}
                    columnWrapperStyle={styles.giftsGrid}
                    contentContainerStyle={styles.giftsGridContent}
                    showsVerticalScrollIndicator={false}
                  />
                )}
              </LinearGradient>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.medium,
  },
  gradientBackground: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalContent: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    borderRadius: 16,
    padding: spacing.medium,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.medium,
  },
  modalTitle: {
    ...typography.h5,
    color: colors.textPrimary,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: spacing.small,
  },
  gemsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    paddingVertical: spacing.small,
    paddingHorizontal: spacing.medium,
    borderRadius: 20,
    marginBottom: spacing.medium,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.3)',
  },
  gemsText: {
    ...typography.body1,
    color: colors.primary,
    fontWeight: '700',
    marginLeft: spacing.small,
    marginRight: spacing.small,
    fontSize: 16,
  },
  addGemsButton: {
    padding: 2,
    borderRadius: 10,
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
  },
  tabsContainer: {
    marginBottom: spacing.medium,
  },
  tabsList: {
    paddingHorizontal: spacing.small,
  },
  tabItem: {
    paddingHorizontal: spacing.medium,
    paddingVertical: spacing.small,
    marginRight: spacing.small,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  tabItemActive: {
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
  },
  tabText: {
    ...typography.body2,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  giftsGrid: {
    paddingHorizontal: spacing.small,
    paddingBottom: spacing.medium,
  },
  giftItem: {
    width: ITEM_WIDTH,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: spacing.medium,
    margin: spacing.small,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    position: 'relative',
    overflow: 'hidden',
  },
  giftItemSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    transform: [{ scale: 0.98 }],
  },
  giftItemDisabled: {
    opacity: 0.6,
  },
  giftEmojiContainer: {
    position: 'relative',
    marginBottom: spacing.small,
  },
  giftEmoji: {
    fontSize: 40,
    lineHeight: 48,
  },
  sparkleIcon: {
    position: 'absolute',
    top: -8,
    right: -8,
  },
  giftName: {
    ...typography.body2,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.small,
    fontWeight: '600',
    maxWidth: '100%',
  },
  giftPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(124, 58, 237, 0.15)', 
    paddingHorizontal: spacing.small,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: spacing.small,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.2)',
  },
  giftPrice: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
    marginLeft: 2,
  },
  giftPriceDisabled: {
    color: '#999',
  },
  rarityBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 24,
    alignItems: 'center',
  },
  rarityText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    padding: spacing.small,
    borderRadius: 8,
    marginBottom: spacing.medium,
    borderLeftWidth: 3,
    borderLeftColor: '#FF6B6B',
  },
  errorText: {
    ...typography.caption,
    color: '#FF6B6B',
    marginLeft: spacing.small,
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xlarge,
  },
  loadingText: {
    ...typography.body1,
    color: colors.textSecondary,
    marginTop: spacing.medium,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xlarge,
    width: '100%',
  },
  emptyIcon: {
    opacity: 0.7,
    marginBottom: spacing.medium,
    marginTop: spacing.small,
  },
  emptySubtext: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.tiny,
  },
});

export default GiftSelectionModal;
