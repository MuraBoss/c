import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  FlatList,
  FlatListProps,
  ListRenderItem,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Animated,
  Platform,
  ViewStyle,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

// Components
import ArticleCardSkeleton from './ArticleCardSkeleton';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface PullToRefreshWithSkeletonProps<T> extends Omit<FlatListProps<T>, 'refreshControl' | 'onScroll'> {
  onRefresh: () => Promise<void>;
  refreshing: boolean;
  showSkeleton?: boolean;
  skeletonCount?: number;
  skeletonVariant?: 'list' | 'grid' | 'featured';
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onEndReached?: (info: { distanceFromEnd: number }) => void;
  onEndReachedThreshold?: number;
  contentContainerStyle?: ViewStyle;
  containerStyle?: ViewStyle;
  skeletonContainerStyle?: ViewStyle;
  children?: React.ReactNode;
}

const PullToRefreshWithSkeleton = <T extends any>({
  onRefresh,
  refreshing: propRefreshing,
  showSkeleton = false,
  skeletonCount = 5,
  skeletonVariant = 'list',
  onScroll,
  onEndReached,
  onEndReachedThreshold = 0.5,
  contentContainerStyle,
  containerStyle,
  skeletonContainerStyle,
  children,
  ...props
}: PullToRefreshWithSkeletonProps<T>) => {
  const theme = useTheme();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSkeletons, setShowSkeletons] = useState(showSkeleton);
  const scrollY = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);

  // Handle the refresh action
  const handleRefresh = useCallback(async () => {
    if (propRefreshing || isRefreshing) return;

    try {
      setIsRefreshing(true);
      setShowSkeletons(true);
      
      // Add haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      await onRefresh();
      
      // Add success haptic feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('Error during refresh:', error);
      // Add error haptic feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      // Use LayoutAnimation for smooth transition
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsRefreshing(false);
      
      // Keep skeletons visible if we're still loading
      if (!propRefreshing) {
        setShowSkeletons(false);
      }
    }
  }, [onRefresh, propRefreshing, isRefreshing]);

  // Handle scroll events
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { nativeEvent } = event;
    scrollY.setValue(nativeEvent.contentOffset.y);
    
    if (onScroll) {
      onScroll(event);
    }
  }, [onScroll, scrollY]);

  // Handle end reached for infinite loading
  const handleEndReached = useCallback((info: { distanceFromEnd: number }) => {
    if (onEndReached && !isRefreshing && !propRefreshing) {
      onEndReached(info);
    }
  }, [onEndReached, isRefreshing, propRefreshing]); 

  // Update showSkeletons when propRefreshing changes
  useEffect(() => {
    if (!propRefreshing) {
      // Delay hiding skeletons to allow for smooth animation
      const timer = setTimeout(() => {
        setShowSkeletons(false);
      }, 300);
      
      return () => clearTimeout(timer);
    } else {
      setShowSkeletons(true);
    }
  }, [propRefreshing]);

  // Render skeleton items
  const renderSkeletonItem = useCallback(() => (
    <View style={[styles.skeletonItem, skeletonContainerStyle]}>
      <ArticleCardSkeleton 
        variant={skeletonVariant} 
        style={styles.skeletonCard}
      />
    </View>
  ), [skeletonVariant, skeletonContainerStyle]);

  // Custom refresh control with animation
  const refreshControl = (
    <RefreshControl
      refreshing={isRefreshing || propRefreshing}
      onRefresh={handleRefresh}
      tintColor={theme.colors.primary}
      colors={[theme.colors.primary]}
      progressViewOffset={20}
      progressBackgroundColor={theme.colors.background}
    />
  );

  // If we're showing skeletons, render them instead of the children
  if (showSkeletons || showSkeleton) {
    return (
      <View style={[styles.container, containerStyle]}>
        <FlatList
          {...props}
          ref={flatListRef}
          data={Array(skeletonCount).fill(null)}
          renderItem={renderSkeletonItem}
          keyExtractor={(_, index) => `skeleton-${index}`}
          refreshControl={refreshControl}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.contentContainer,
            contentContainerStyle,
          ]}
          onEndReached={handleEndReached}
          onEndReachedThreshold={onEndReachedThreshold}
          ListHeaderComponent={props.ListHeaderComponent}
          ListFooterComponent={props.ListFooterComponent}
          ListEmptyComponent={null}
          showsVerticalScrollIndicator={false}
        />
      </View>
    );
  }

  // Otherwise, render the actual content
  return (
    <View style={[styles.container, containerStyle]}>
      <FlatList
        {...props}
        ref={flatListRef}
        refreshControl={refreshControl}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.contentContainer,
          contentContainerStyle,
        ]}
        onEndReached={handleEndReached}
        onEndReachedThreshold={onEndReachedThreshold}
        showsVerticalScrollIndicator={false}
      />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skeletonItem: {
    marginBottom: 16,
  },
  skeletonCard: {
    // Add any additional styles for the skeleton card
  },
  // Add any additional styles as needed
});

export default PullToRefreshWithSkeleton;
