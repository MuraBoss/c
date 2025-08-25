// Rarity tiers with XP values
const RARITY = {
  COMMON: {
    name: 'Common',
    xpValue: 10,
    color: '#6B7280', // Gray
  },
  RARE: {
    name: 'Rare',
    xpValue: 25,
    color: '#3B82F6', // Blue
  },
  EPIC: {
    name: 'Epic',
    xpValue: 50,
    color: '#8B5CF6', // Purple
  },
  LEGENDARY: {
    name: 'Legendary',
    xpValue: 100,
    color: '#F59E0B', // Gold
  }
};

// Gift data with rarity tiers
export const GIFTS = [
  // Common gifts (1-10 gems)
  { id: 'heart', name: 'Heart', cost: 1, emoji: '❤️', rarity: RARITY.COMMON },
  { id: 'smile', name: 'Smile', cost: 2, emoji: '😊', rarity: RARITY.COMMON },
  { id: 'thumbs_up', name: 'Thumbs Up', cost: 3, emoji: '👍', rarity: RARITY.COMMON },
  { id: 'star', name: 'Star', cost: 5, emoji: '⭐', rarity: RARITY.COMMON },
  { id: 'coffee', name: 'Coffee', cost: 8, emoji: '☕', rarity: RARITY.COMMON },
  { id: 'pizza', name: 'Pizza', cost: 10, emoji: '🍕', rarity: RARITY.COMMON },

  // Rare gifts (15-50 gems)
  { id: 'flower', name: 'Flower', cost: 15, emoji: '🌸', rarity: RARITY.RARE },
  { id: 'cake', name: 'Cake', cost: 20, emoji: '🎂', rarity: RARITY.RARE },
  { id: 'gift_box', name: 'Gift Box', cost: 25, emoji: '🎁', rarity: RARITY.RARE },
  { id: 'diamond', name: 'Diamond', cost: 30, emoji: '💎', rarity: RARITY.RARE },
  { id: 'crown', name: 'Crown', cost: 40, emoji: '👑', rarity: RARITY.RARE },
  { id: 'rainbow', name: 'Rainbow', cost: 50, emoji: '🌈', rarity: RARITY.RARE },

  // Epic gifts (75-200 gems)
  { id: 'unicorn', name: 'Unicorn', cost: 75, emoji: '🦄', rarity: RARITY.EPIC },
  { id: 'rocket', name: 'Rocket', cost: 100, emoji: '🚀', rarity: RARITY.EPIC },
  { id: 'trophy', name: 'Trophy', cost: 125, emoji: '🏆', rarity: RARITY.EPIC },
  { id: 'fireworks', name: 'Fireworks', cost: 150, emoji: '🎆', rarity: RARITY.EPIC },
  { id: 'castle', name: 'Castle', cost: 200, emoji: '🏰', rarity: RARITY.EPIC },

  // Legendary gifts (300-1000 gems)
  { id: 'sports_car', name: 'Sports Car', cost: 300, emoji: '🏎️', rarity: RARITY.LEGENDARY },
  { id: 'yacht', name: 'Yacht', cost: 500, emoji: '🛥️', rarity: RARITY.LEGENDARY },
  { id: 'mansion', name: 'Mansion', cost: 750, emoji: '🏛️', rarity: RARITY.LEGENDARY },
  { id: 'private_jet', name: 'Private Jet', cost: 1000, emoji: '✈️', rarity: RARITY.LEGENDARY }
];

// Helper functions
export const getGiftById = (id) => {
  return GIFTS.find(gift => gift.id === id);
};

export const getGiftsByPriceRange = (minCost, maxCost) => {
  return GIFTS.filter(gift => gift.cost >= minCost && gift.cost <= maxCost);
};

export const getAffordableGifts = (userGems) => {
  return GIFTS.filter(gift => gift.cost <= userGems);
};

export const getGiftsByRarity = (rarity) => {
  return GIFTS.filter(gift => gift.rarity.name === rarity);
};

export const getRarityInfo = (rarityName) => {
  return Object.values(RARITY).find(r => r.name === rarityName) || RARITY.COMMON;
};

export const getGiftXPValue = (giftId) => {
  const gift = getGiftById(giftId);
  return gift ? gift.rarity.xpValue : 0;
};

export const getGiftRarity = (giftId) => {
  const gift = getGiftById(giftId);
  return gift ? gift.rarity : RARITY.COMMON;
};

// Export rarity constants
export { RARITY };
