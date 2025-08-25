import React, { memo, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

// Types
import { NexusBytesCategory } from '../../types/nexusBytes';

// Constants
const { width } = Dimensions.get('window');
const ITEM_HEIGHT = 40;
const ITEM_MARGIN = 8;
const CONTAINER_PADDING = 16;

interface CategoryItem {
  id: string;
  name: string;
  icon: string;
  category: NexusBytesCategory | 'all';
}

const CATEGORIES: CategoryItem[] = [
  { id: 'all', name: 'All', icon: 'globe', category: 'all' },
  { id: 'asia', name: 'Asia', icon: 'earth', category: 'asia' },
  { id: 'anime', name: 'Anime', icon: 'game-controller', category: 'anime' },
  { id: 'western', name: 'Western', icon: 'film', category: 'western' },
];

interface CategoryFilterProps {
  selectedCategory: NexusBytesCategory | 'all';
  onSelectCategory: (category: NexusBytesCategory | 'all') => void;
  showIcons?: boolean;
  showAllOption?: boolean;
  style?: object;
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({
  selectedCategory = 'all',
  onSelectCategory,
  showIcons = true,
  showAllOption = true,
  style,
}) => {
  const filteredCategories = showAllOption 
    ? CATEGORIES 
    : CATEGORIES.filter(cat => cat.id !== 'all');

  const renderItem = useCallback(({ item }: { item: CategoryItem }) => {
    const isSelected = selectedCategory === item.category;
    
    const handlePress = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSelectCategory(item.category);
    };

    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[
          styles.categoryItem,
          isSelected && styles.categoryItemSelected,
        ]}
      >
        {isSelected && (
          <LinearGradient
            colors={['#8b5cf6', '#6d28d9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        {showIcons && (
          <Text
            style={[
              styles.categoryIcon,
              isSelected ? styles.categoryIconSelected : {},
            ]}
          >
            {item.icon}
          </Text>
        )}
        <Text
          style={[
            styles.categoryText,
            isSelected ? styles.categoryTextSelected : {},
          ]}
          numberOfLines={1}
        >
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  }, [selectedCategory, onSelectCategory, showIcons]);

  const keyExtractor = useCallback((item: CategoryItem) => item.id, []);
  
  const getItemLayout = useCallback((_: any, index: number) => ({
    length: ITEM_HEIGHT + ITEM_MARGIN * 2,
    offset: (ITEM_HEIGHT + ITEM_MARGIN * 2) * index,
    index,
  }), []);

  return (
    <View style={[styles.container, style]}>
      <FlatList
        data={filteredCategories}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        getItemLayout={getItemLayout}
        initialNumToRender={filteredCategories.length}
        maxToRenderPerBatch={filteredCategories.length}
        updateCellsBatchingPeriod={100}
        windowSize={5}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: ITEM_HEIGHT + ITEM_MARGIN * 2,
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
  },
  listContent: {
    paddingHorizontal: CONTAINER_PADDING - ITEM_MARGIN,
    alignItems: 'center',
  },
  categoryItem: {
    height: ITEM_HEIGHT,
    minWidth: 80,
    paddingHorizontal: 16,
    borderRadius: ITEM_HEIGHT / 2,
    marginHorizontal: ITEM_MARGIN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
    overflow: 'hidden',
  },
  categoryItemSelected: {
    backgroundColor: 'transparent',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryIcon: {
    fontFamily: 'Ionicons',
    fontSize: 16,
    marginRight: 6,
    color: '#6b7280',
  },
  categoryIconSelected: {
    color: '#ffffff',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4b5563',
  },
  categoryTextSelected: {
    color: '#ffffff',
    fontWeight: '700',
  },
});

export default memo(CategoryFilter);
