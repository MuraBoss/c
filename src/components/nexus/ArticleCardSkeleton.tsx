import React, { memo } from 'react';
import { View, StyleSheet, Dimensions, ViewStyle } from 'react-native';
import LoadingSkeleton from './LoadingSkeleton';

// Constants
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 32; // 16px padding on each side
const IMAGE_HEIGHT = CARD_WIDTH * 0.6; // 3:2 aspect ratio
const AVATAR_SIZE = 24;

interface ArticleCardSkeletonProps {
  style?: ViewStyle;
  count?: number;
  variant?: 'list' | 'grid' | 'featured';
  showImage?: boolean;
  showAvatar?: boolean;
  showFooter?: boolean;
}

const ArticleCardSkeleton: React.FC<ArticleCardSkeletonProps> = ({
  style,
  count = 1,
  variant = 'list',
  showImage = true,
  showAvatar = true,
  showFooter = true,
}) => {
  const renderSkeleton = () => {
    if (variant === 'grid') {
      return (
        <View style={[styles.gridCard, style]}>
          {showImage && (
            <View style={styles.gridImageContainer}>
              <LoadingSkeleton 
                width="100%" 
                height={120} 
                borderRadius={8}
                shimmer
              />
            </View>
          )}
          <View style={styles.gridContent}>
            <LoadingSkeleton 
              width="100%" 
              height={16} 
              borderRadius={4}
              shimmer
              delay={100}
            />
            <View style={styles.spaceSmall} />
            <LoadingSkeleton 
              width="80%" 
              height={14} 
              borderRadius={4}
              shimmer
              delay={200}
            />
            <View style={styles.spaceSmall} />
            {showFooter && (
              <View style={styles.gridFooter}>
                {showAvatar && (
                  <LoadingSkeleton 
                    width={AVATAR_SIZE} 
                    height={AVATAR_SIZE} 
                    borderRadius={AVATAR_SIZE / 2}
                    shimmer
                    delay={300}
                  />
                )}
                <View style={styles.spaceSmall} />
                <LoadingSkeleton 
                  width={80} 
                  height={12} 
                  borderRadius={4}
                  shimmer
                  delay={300}
                />
              </View>
            )}
          </View>
        </View>
      );
    }

    if (variant === 'featured') {
      return (
        <View style={[styles.featuredCard, style]}>
          {showImage && (
            <View style={styles.featuredImageContainer}>
              <LoadingSkeleton 
                width="100%" 
                height={IMAGE_HEIGHT} 
                borderRadius={0}
                shimmer
              />
            </View>
          )}
          <View style={styles.featuredContent}>
            <View style={styles.featuredHeader}>
              <LoadingSkeleton 
                width={80} 
                height={20} 
                borderRadius={10}
                shimmer
                delay={100}
              />
              <View style={styles.spaceSmall} />
              <LoadingSkeleton 
                width={60} 
                height={16} 
                borderRadius={8}
                shimmer
                delay={150}
              />
            </View>
            <View style={styles.spaceMedium} />
            <LoadingSkeleton 
              width="100%" 
              height={24} 
              borderRadius={4}
              shimmer
              delay={200}
            />
            <View style={styles.spaceSmall} />
            <LoadingSkeleton 
              width="90%" 
              height={16} 
              borderRadius={4}
              shimmer
              delay={250}
            />
            <View style={styles.spaceSmall} />
            <LoadingSkeleton 
              width="80%" 
              height={16} 
              borderRadius={4}
              shimmer
              delay={300}
            />
            {showFooter && (
              <View style={styles.featuredFooter}>
                {showAvatar && (
                  <LoadingSkeleton 
                    width={AVATAR_SIZE} 
                    height={AVATAR_SIZE} 
                    borderRadius={AVATAR_SIZE / 2}
                    shimmer
                    delay={350}
                  />
                )}
                <View style={styles.spaceSmall} />
                <LoadingSkeleton 
                  width={100} 
                  height={14} 
                  borderRadius={4}
                  shimmer
                  delay={350}
                />
              </View>
            )}
          </View>
        </View>
      );
    }

    // Default list variant
    return (
      <View style={[styles.listCard, style]}>
        <View style={styles.listContent}>
          <View style={styles.listText}>
            <LoadingSkeleton 
              width="100%" 
              height={18} 
              borderRadius={4}
              shimmer
              delay={100}
            />
            <View style={styles.spaceSmall} />
            <LoadingSkeleton 
              width="80%" 
              height={14} 
              borderRadius={4}
              shimmer
              delay={150}
            />
            <View style={styles.spaceSmall} />
            {showFooter && (
              <View style={styles.listFooter}>
                {showAvatar && (
                  <LoadingSkeleton 
                    width={AVATAR_SIZE} 
                    height={AVATAR_SIZE} 
                    borderRadius={AVATAR_SIZE / 2}
                    shimmer
                    delay={200}
                  />
                )}
                <View style={styles.spaceSmall} />
                <LoadingSkeleton 
                  width={80} 
                  height={12} 
                  borderRadius={4}
                  shimmer
                  delay={200}
                />
              </View>
            )}
          </View>
          {showImage && (
            <View style={styles.listImageContainer}>
              <LoadingSkeleton 
                width={100} 
                height={80} 
                borderRadius={8}
                shimmer
                delay={100}
              />
            </View>
          )}
        </View>
      </View>
    );
  };

  if (count === 1) {
    return renderSkeleton();
  }

  // Render multiple skeletons
  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.skeletonItem}>
          {renderSkeleton()}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  skeletonItem: {
    marginBottom: 16,
  },
  // List variant styles
  listCard: {
    width: '100%',
    padding: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  listContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  listText: {
    flex: 1,
    marginRight: 12,
  },
  listImageContainer: {
    width: 100,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
  },
  listFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  // Grid variant styles
  gridCard: {
    width: (SCREEN_WIDTH - 48) / 2,
    padding: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  gridImageContainer: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
  },
  gridContent: {
    flex: 1,
  },
  gridFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  // Featured variant styles
  featuredCard: {
    width: '100%',
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  featuredImageContainer: {
    width: '100%',
    height: IMAGE_HEIGHT,
  },
  featuredContent: {
    padding: 16,
  },
  featuredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featuredFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  // Common styles
  spaceSmall: {
    width: 8,
    height: 8,
  },
  spaceMedium: {
    width: 12,
    height: 12,
  },
});

export default memo(ArticleCardSkeleton);
