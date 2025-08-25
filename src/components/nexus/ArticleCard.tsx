import React, { memo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ImageSourcePropType } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

// Types
import { NexusBytesItem } from '../../types/nexusBytes';

// Utils
import { formatDate } from '../../utils/date';

// Constants
const CARD_BORDER_RADIUS = 12;
const CARD_ELEVATION = 2;
const CARD_MARGIN = 8;
const CARD_WIDTH = 300;

interface ArticleCardProps {
  article: NexusBytesItem;
  onPress?: (article: NexusBytesItem) => void;
  onBookmarkPress?: (article: NexusBytesItem) => void;
  onSharePress?: (article: NexusBytesItem) => void;
  style?: object;
  width?: number | string;
  height?: number;
  showBookmark?: boolean;
  showShare?: boolean;
  compact?: boolean;
}

const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  onPress,
  onBookmarkPress,
  onSharePress,
  style,
  width = CARD_WIDTH,
  height = 200,
  showBookmark = true,
  showShare = true,
  compact = false,
}) => {
  const navigation = useNavigation();
  const { title, description, image, source, timestamp, category, region } = article;
  
  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onPress) {
      onPress(article);
    } else {
      // Default navigation if no onPress handler provided
      navigation.navigate('ArticleDetail', { article });
    }
  }, [article, navigation, onPress]);

  const handleBookmarkPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onBookmarkPress?.(article);
  }, [article, onBookmarkPress]);

  const handleSharePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSharePress?.(article);
  }, [article, onSharePress]);

  // Fallback image source
  const imageSource = image 
    ? { uri: image } 
    : require('../../assets/images/article-placeholder.jpg');

  // Format the timestamp
  const formattedDate = formatDate(timestamp);

  return (
    <TouchableOpacity 
      style={[styles.container, { width, height }, style]} 
      activeOpacity={0.9}
      onPress={handlePress}
    >
      {/* Article Image with Gradient Overlay */}
      <View style={styles.imageContainer}>
        <Image 
          source={imageSource} 
          style={styles.image} 
          resizeMode="cover"
          defaultSource={require('../../assets/images/article-placeholder.jpg')}
        />
        <LinearGradient
          colors={['rgba(0,0,0,0.7)', 'transparent', 'rgba(0,0,0,0.7)']}
          style={styles.gradientOverlay}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
        
        {/* Category and Region Badge */}
        <View style={styles.badgeContainer}>
          {category && (
            <View style={[styles.badge, styles.categoryBadge]}>
              <Text style={styles.badgeText} numberOfLines={1}>
                {category}
              </Text>
            </View>
          )}
          {region && region !== 'GLOBAL' && (
            <View style={[styles.badge, styles.regionBadge]}>
              <Text style={styles.badgeText} numberOfLines={1}>
                {region}
              </Text>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          {showBookmark && (
            <TouchableOpacity 
              style={styles.iconButton} 
              onPress={handleBookmarkPress}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="bookmark-outline" size={20} color="white" />
            </TouchableOpacity>
          )}
          {showShare && (
            <TouchableOpacity 
              style={styles.iconButton} 
              onPress={handleSharePress}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="share-social-outline" size={20} color="white" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Article Content */}
      <View style={styles.content}>
        <Text style={styles.source} numberOfLines={1}>
          {source} • {formattedDate}
        </Text>
        <Text style={styles.title} numberOfLines={compact ? 2 : undefined}>
          {title}
        </Text>
        {!compact && (
          <Text style={styles.description} numberOfLines={3}>
            {description}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: CARD_BORDER_RADIUS,
    overflow: 'hidden',
    margin: CARD_MARGIN,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: CARD_ELEVATION,
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  badgeContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryBadge: {
    backgroundColor: 'rgba(138, 43, 226, 0.9)', // Purple
  },
  regionBadge: {
    backgroundColor: 'rgba(0, 122, 255, 0.9)', // Blue
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  actionButtons: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  content: {
    padding: 16,
  },
  source: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 6,
    lineHeight: 22,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default memo(ArticleCard);
