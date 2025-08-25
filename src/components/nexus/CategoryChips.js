import React, { useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const CHIP_HEIGHT = 36;
const CHIP_MARGIN = 6;
const SCREEN_PADDING = 16;

// Default categories
const DEFAULT_CATEGORIES = [
  { id: 'all', name: 'For You', icon: 'flame' },
  { id: 'asia', name: 'Asia', icon: 'globe' },
  { id: 'anime', name: 'Anime', icon: 'game-controller' },
  { id: 'kpop', name: 'K-Pop', icon: 'musical-notes' },
  { id: 'kdrama', name: 'K-Drama', icon: 'film' },
  { id: 'jpop', name: 'J-Pop', icon: 'musical-note' },
  { id: 'japan', name: 'Japan', icon: 'location' },
  { id: 'korea', name: 'Korea', icon: 'location' },
  { id: 'china', name: 'China', icon: 'location' },
  { id: 'trending', name: 'Trending', icon: 'trending-up' },
];

// Category colors
const CATEGORY_COLORS = {
  all: ['#FF6B6B', '#FF8E53'],
  asia: ['#4ECDC4', '#45B7D1'],
  anime: ['#A78BFA', '#8B5CF6'],
  kpop: ['#F472B6', '#EC4899'],
  kdrama: ['#F59E0B', '#F97316'],
  jpop: ['#60A5FA', '#3B82F6'],
  japan: ['#F43F5E', '#E11D48'],
  korea: ['#8B5CF6', '#7C3AED'],
  china: ['#10B981', '#059669'],
  trending: ['#F59E0B', '#F97316'],
  default: ['#6B7280', '#4B5563'],
};

const CategoryChips = ({
  categories = DEFAULT_CATEGORIES,
  selectedCategory = 'all',
  onCategoryChange,
  showIcons = true,
  showAllOption = true,
  style,
  contentContainerStyle,
  chipStyle,
  activeChipStyle,
  textStyle,
  activeTextStyle,
  iconSize = 16,
  iconColor = '#FFF',
  activeIconColor = '#FFF',
  showScrollIndicator = false,
  scrollEnabled = true,
}) => {
  // Filter out 'all' category if showAllOption is false
  const filteredCategories = showAllOption 
    ? categories 
    : categories.filter(cat => cat.id !== 'all');

  // Handle category press with haptic feedback
  const handleCategoryPress = useCallback((categoryId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onCategoryChange) {
      onCategoryChange(categoryId);
    }
  }, [onCategoryChange]);

  // Render a single category chip
  const renderChip = (category) => {
    const isActive = selectedCategory === category.id;
    const colors = CATEGORY_COLORS[category.id] || CATEGORY_COLORS.default;
    
    return (
      <TouchableOpacity
        key={category.id}
        activeOpacity={0.8}
        onPress={() => handleCategoryPress(category.id)}
        style={[
          styles.chip,
          chipStyle,
          isActive && styles.activeChip,
          isActive && activeChipStyle,
        ]}
      >
        {isActive ? (
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradient}
          >
            {renderChipContent(category, isActive)}
          </LinearGradient>
        ) : (
          <View style={styles.chipContent}>
            {renderChipContent(category, isActive)}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // Render chip content (icon + text)
  const renderChipContent = (category, isActive) => (
    <>
      {showIcons && category.icon && (
        <Ionicons
          name={category.icon}
          size={iconSize}
          color={isActive ? activeIconColor : iconColor}
          style={styles.icon}
        />
      )}
      <Text
        style={[
          styles.chipText,
          textStyle,
          isActive && styles.activeChipText,
          isActive && activeTextStyle,
        ]}
        numberOfLines={1}
      >
        {category.name}
      </Text>
    </>
  );

  return (
    <View style={[styles.container, style]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={showScrollIndicator}
        scrollEnabled={scrollEnabled}
        contentContainerStyle={[
          styles.scrollContent,
          contentContainerStyle,
        ]}
        keyboardShouldPersistTaps="always"
      >
        {filteredCategories.map(renderChip)}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: SCREEN_PADDING - CHIP_MARGIN,
    paddingVertical: 4,
  },
  chip: {
    height: CHIP_HEIGHT,
    borderRadius: CHIP_HEIGHT / 2,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginRight: CHIP_MARGIN,
    marginBottom: CHIP_MARGIN,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  activeChip: {
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  gradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  chipContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 6,
  },
  activeChipText: {
    color: '#FFF',
    fontWeight: '700',
  },
  icon: {
    marginRight: 4,
  },
});

export default React.memo(CategoryChips);
