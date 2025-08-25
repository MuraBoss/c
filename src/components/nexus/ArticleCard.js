import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Dimensions, 
  Platform,
  Animated,
  Easing,
  Share
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

// Services
import { trackArticleView, trackShare, toggleBookmark, isArticleBookmarked } from '../../services/nexusBytesService';
import { addXP } from '../../services/xpService';

// Utils
import { formatRelativeTime } from '../../utils/dateUtils';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;
const CARD_HEIGHT = 280;
const IMAGE_HEIGHT = 160;

const ArticleCard = ({ 
  article, 
  onPress, 
  onBookmarkPress,
  showBookmark = true,
  showSource = true,
  showCategory = true,
  style
}) => {
  const [bookmarked, setBookmarked] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const scaleValue = new Animated.Value(1);
  
  // Check if article is bookmarked
  useEffect(() => {
    const checkBookmark = async () => {
      if (article?.id) {
        const isBookmarked = await isArticleBookmarked(article.id);
        setBookmarked(isBookmarked);
      }
    };
    
    checkBookmark();
  }, [article?.id]);
  
  // Track article view
  useEffect(() => {
    if (article?.id) {
      trackArticleView(article.id);
    }
  }, [article?.id]);
  
  const handlePress = () => {
    // Scale animation on press
    Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 0.98,
        duration: 100,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease)
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease)
      })
    ]).start(() => {
      if (onPress) onPress(article);
    });
  };
  
  const handleBookmarkPress = async () => {
    try {
      if (!article?.id) return;
      
      // Haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Toggle bookmark
      const success = await toggleBookmark(article.id);
      if (success) {
        setBookmarked(!bookmarked);
        
        // Add XP for bookmarking
        await addXP(5, 'Bookmarked article');
      }
      
      // Call parent handler if provided
      if (onBookmarkPress) {
        onBookmarkPress(article.id, !bookmarked);
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
    }
  };
  
  const handleShare = async () => {
    try {
      if (!article?.url) return;
      
      // Haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Track share event
      trackShare(article.id, 'share_sheet');
      
      // Share the article
      await Share.share({
        message: `${article.title}\n\n${article.excerpt || ''}\n\nRead more: ${article.url}`,
        title: article.title,
        url: article.url
      }, {
        dialogTitle: 'Share Article',
        subject: article.title,
        tintColor: '#6A5ACD' // Purple tint for share dialog
      });
      
      // Add XP for sharing
      await addXP(10, 'Shared article');
    } catch (error) {
      console.error('Error sharing article:', error);
    }
  };
  
  // Extract source from URL
  const getSourceFromUrl = (url) => {
    try {
      if (!url) return '';
      const domain = new URL(url).hostname.replace('www.', '').split('.')[0];
      return domain.charAt(0).toUpperCase() + domain.slice(1);
    } catch (e) {
      return '';
    }
  };
  
  // Get category color
  const getCategoryColor = (category) => {
    const colors = {
      'asia': '#FF6B6B',
      'anime': '#4ECDC4',
      'western': '#45B7D1',
      'trending': '#FF9F43',
      'featured': '#FF9F43'
    };
    
    return colors[category?.toLowerCase()] || '#6A5ACD';
  };
  
  // Render category tag
  const renderCategory = () => {
    if (!showCategory || !article?.category) return null;
    
    return (
      <View style={[styles.categoryTag, { backgroundColor: getCategoryColor(article.category) }]}>
        <Text style={styles.categoryText} numberOfLines={1}>
          {article.category.charAt(0).toUpperCase() + article.category.slice(1)}
        </Text>
      </View>
    );
  };
  
  // Render source
  const renderSource = () => {
    if (!showSource) return null;
    
    const source = article.source || getSourceFromUrl(article.url);
    if (!source) return null;
    
    return (
      <View style={styles.sourceContainer}>
        {article.favicon && (
          <Image 
            source={{ uri: article.favicon }} 
            style={styles.favicon} 
            resizeMode="contain"
          />
        )}
        <Text style={styles.sourceText} numberOfLines={1}>
          {source}
        </Text>
      </View>
    );
  };
  
  // Render article image with gradient overlay
  const renderImage = () => {
    const imageUrl = article.image || article.thumbnail;
    
    return (
      <View style={styles.imageContainer}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
            onLoadStart={() => setImageLoaded(false)}
            onLoadEnd={() => setImageLoaded(true)}
            onError={() => setImageLoaded(false)}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]} />
        )}
        
        {/* Loading indicator */}
        {!imageLoaded && imageUrl && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color="#6A5ACD" size="small" />
          </View>
        )}
        
        {/* Gradient overlay */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.7)']}
          style={styles.gradientOverlay}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
        
        {/* Category tag */}
        <View style={styles.categoryContainer}>
          {renderCategory()}
        </View>
        
        {/* Source */}
        <View style={styles.sourceWrapper}>
          {renderSource()}
        </View>
      </View>
    );
  };
  
  // Render action buttons
  const renderActions = () => (
    <View style={styles.actionsContainer}>
      <View style={styles.actionButton}>
        <Ionicons 
          name={bookmarked ? 'bookmark' : 'bookmark-outline'} 
          size={20} 
          color={bookmarked ? '#6A5ACD' : '#666'} 
          onPress={handleBookmarkPress}
        />
      </View>
      
      <View style={styles.actionButton}>
        <Ionicons 
          name="share-social-outline" 
          size={20} 
          color="#666" 
          onPress={handleShare}
        />
      </View>
      
      <View style={styles.actionButton}>
        <Ionicons 
          name="ellipsis-horizontal" 
          size={20} 
          color="#666" 
        />
      </View>
    </View>
  );
  
  // Render content
  const renderContent = () => (
    <View style={styles.contentContainer}>
      <Text style={styles.title} numberOfLines={2}>
        {article.title}
      </Text>
      
      {article.excerpt && (
        <Text style={styles.excerpt} numberOfLines={2}>
          {article.excerpt}
        </Text>
      )}
      
      <View style={styles.footer}>
        <Text style={styles.timeAgo}>
          {formatRelativeTime(article.publishedAt || article.timestamp?.toDate?.() || new Date())}
        </Text>
        
        {renderActions()}
      </View>
    </View>
  );
  
  return (
    <Animated.View 
      style={[
        styles.container, 
        style,
        { 
          transform: [{ scale: scaleValue }],
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
          backgroundColor: '#FFF',
          borderRadius: 12,
          overflow: 'hidden',
          marginBottom: 16
        }
      ]}
    >
      <TouchableOpacity 
        activeOpacity={0.9}
        onPress={handlePress}
        style={styles.touchable}
      >
        {renderImage()}
        {renderContent()}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    minHeight: CARD_HEIGHT,
    alignSelf: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16
  },
  touchable: {
    flex: 1,
  },
  imageContainer: {
    width: '100%',
    height: IMAGE_HEIGHT,
    backgroundColor: '#F0F0F0',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    backgroundColor: '#F0F0F0',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    top: '50%',
  },
  categoryContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
  },
  categoryTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  categoryText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sourceContainer: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: '70%',
  },
  favicon: {
    width: 12,
    height: 12,
    marginRight: 4,
    tintColor: '#FFF',
  },
  sourceText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '500',
    opacity: 0.9,
  },
  sourceWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 12,
  },
  contentContainer: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
    lineHeight: 24,
  },
  excerpt: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
  },
  timeAgo: {
    fontSize: 12,
    color: '#999',
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    marginLeft: 16,
    padding: 4,
  },
});

export default React.memo(ArticleCard);
