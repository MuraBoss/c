import React, { memo, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

// Types
import { NexusBytesRegion } from '../../types/nexusBytes';

// Constants
const { width } = Dimensions.get('window');
const ITEM_HEIGHT = 36;
const ITEM_MARGIN = 6;
const CONTAINER_PADDING = 12;

interface RegionItem {
  id: string;
  name: string;
  code: NexusBytesRegion | 'ALL';
  flag: string;
}

const REGIONS: RegionItem[] = [
  { id: 'all', name: 'Global', code: 'ALL', flag: '🌐' },
  { id: 'us', name: 'USA', code: 'US', flag: '🇺🇸' },
  { id: 'uk', name: 'UK', code: 'GB', flag: '🇬🇧' },
  { id: 'jp', name: 'Japan', code: 'JP', flag: '🇯🇵' },
  { id: 'kr', name: 'Korea', code: 'KR', flag: '🇰🇷' },
  { id: 'cn', name: 'China', code: 'CN', flag: '🇨🇳' },
  { id: 'th', name: 'Thailand', code: 'TH', flag: '🇹🇭' },
  { id: 'id', name: 'Indonesia', code: 'ID', flag: '🇮🇩' },
  { id: 'ph', name: 'Philippines', code: 'PH', flag: '🇵🇭' },
  { id: 'vn', name: 'Vietnam', code: 'VN', flag: '🇻🇳' },
  { id: 'sg', name: 'Singapore', code: 'SG', flag: '🇸🇬' },
  { id: 'my', name: 'Malaysia', code: 'MY', flag: '🇲🇾' },
];

interface RegionFilterProps {
  selectedRegion: NexusBytesRegion | 'ALL';
  onSelectRegion: (region: NexusBytesRegion | 'ALL') => void;
  showAllOption?: boolean;
  style?: object;
  compact?: boolean;
}

const RegionFilter: React.FC<RegionFilterProps> = ({
  selectedRegion = 'ALL',
  onSelectRegion,
  showAllOption = true,
  style,
  compact = false,
}) => {
  const filteredRegions = useMemo(() => {
    return showAllOption ? REGIONS : REGIONS.filter(region => region.code !== 'ALL');
  }, [showAllOption]);

  const renderItem = useCallback(({ item }: { item: RegionItem }) => {
    const isSelected = selectedRegion === item.code;
    
    const handlePress = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSelectRegion(item.code);
    };

    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[
          styles.regionItem,
          isSelected && styles.regionItemSelected,
          compact && styles.regionItemCompact,
        ]}
      >
        {isSelected && (
          <LinearGradient
            colors={['#7c3aed', '#6d28d9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        <Text 
          style={[
            styles.flag,
            isSelected && styles.flagSelected,
            compact && styles.flagCompact,
          ]}
        >
          {item.flag}
        </Text>
        {!compact && (
          <Text
            style={[
              styles.regionName,
              isSelected && styles.regionNameSelected,
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
        )}
      </TouchableOpacity>
    );
  }, [selectedRegion, onSelectRegion, compact]);

  const keyExtractor = useCallback((item: RegionItem) => item.id, []);
  
  const getItemLayout = useCallback((_: any, index: number) => ({
    length: ITEM_HEIGHT + ITEM_MARGIN * 2,
    offset: (ITEM_HEIGHT + ITEM_MARGIN * 2) * index,
    index,
  }), []);

  return (
    <View style={[styles.container, style]}>
      <FlatList
        data={filteredRegions}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          compact && styles.listContentCompact,
        ]}
        getItemLayout={getItemLayout}
        initialNumToRender={filteredRegions.length}
        maxToRenderPerBatch={filteredRegions.length}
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
    backgroundColor: '#f9fafb',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
  },
  listContent: {
    paddingHorizontal: CONTAINER_PADDING - ITEM_MARGIN,
    alignItems: 'center',
  },
  listContentCompact: {
    paddingHorizontal: 8,
  },
  regionItem: {
    height: ITEM_HEIGHT,
    minWidth: 80,
    paddingHorizontal: 12,
    borderRadius: ITEM_HEIGHT / 2,
    marginHorizontal: ITEM_MARGIN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  regionItemCompact: {
    minWidth: ITEM_HEIGHT,
    paddingHorizontal: 0,
    justifyContent: 'center',
  },
  regionItemSelected: {
    borderColor: 'transparent',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  flag: {
    fontSize: 20,
    marginRight: 6,
    color: '#4b5563',
  },
  flagCompact: {
    marginRight: 0,
  },
  flagSelected: {
    color: '#ffffff',
  },
  regionName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
  },
  regionNameSelected: {
    color: '#ffffff',
    fontWeight: '700',
  },
});

export default memo(RegionFilter);
