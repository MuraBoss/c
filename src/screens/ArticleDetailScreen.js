import React, { useState, useRef, useCallback } from 'react';
import { View, StyleSheet, StatusBar, Dimensions, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

// Services
import { trackArticleView, trackShare } from '../utils/trackingUtils';
import { toggleBookmark, isArticleBookmarked } from '../utils/bookmarkUtils';

// Components
import { Text } from '../components/common';
import ArticleWebView from '../components/nexus/ArticleWebView';

const { width, height } = Dimensions.get('window');

const ArticleDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const webViewRef = useRef(null);
  const [bookmarked, setBookmarked] = useState(false);
  const webViewRef = useRef(null);
  const { article } = route.params;

  // Track article view when component mounts
  React.useEffect(() => {
    const trackView = async () => {
      if (article?.id) {
        await trackArticleView(article.id, {
          source: 'article_detail',
          screen_name: 'ArticleDetailScreen'
        });
        
        // Check if article is bookmarked
        try {
          const isBooked = await isArticleBookmarked(article.id);
          setBookmarked(isBooked);
        } catch (error) {
          console.error('Error checking bookmark status:', error);
        }
      }
    };
    
    trackView();
    
    // Cleanup function to track when user leaves the screen
    return () => {
      if (article?.id) {
        // You could track time spent on the article here
        console.log(`User viewed article ${article.id}`);
      }
    };
  }, [article]);

  // Handle share button press
  const handleShare = async () => {
    try {
      await shareArticle(article, 'article_detail');
      await trackShare(article.id, {
        platform: 'native_share',
        source: 'article_detail_screen'
      });
    } catch (error) {
      console.error('Error sharing article:', error);
    }
  };

  // Toggle bookmark status
  const handleBookmarkPress = async () => {
    await toggleBookmark(
      article.id,
      bookmarked,
      setBookmarked,
      (newStatus) => {
        // Success callback
        console.log(`Bookmark ${newStatus ? 'added' : 'removed'} successfully`);
      },
      (error) => {
        // Error callback
        console.error('Error toggling bookmark:', error);
        // Show error to user if needed
        Alert.alert(
          'Error',
          'Failed to update bookmark. Please try again.',
          [{ text: 'OK' }]
        );
      }
    );
  };

  // Handle WebView load events
  const handleWebViewLoadStart = useCallback(() => {
    // Track when the WebView starts loading
    if (article?.id) {
      trackArticleView(article.id, {
        source: 'article_detail',
        screen_name: 'ArticleDetailScreen',
        event: 'webview_load_start'
      });
    }
  }, [article?.id]);

  const handleWebViewLoadEnd = useCallback(() => {
    // Track when the WebView finishes loading
    if (article?.id) {
      trackArticleView(article.id, {
        source: 'article_detail',
        screen_name: 'ArticleDetailScreen',
        event: 'webview_load_complete'
      });
    }
  }, [article?.id]);
  
  const handleWebViewError = useCallback((syntheticEvent) => {
    const { nativeEvent } = syntheticEvent;
    console.warn('WebView error in ArticleDetailScreen:', nativeEvent);
    
    if (article?.id) {
      trackArticleView(article.id, {
        source: 'article_detail',
        screen_name: 'ArticleDetailScreen',
        event: 'webview_error',
        error: nativeEvent.description || 'Unknown error',
        code: nativeEvent.code || 'unknown'
      });
    }
  }, [article?.id]);

  // Handle retry
  const handleRetry = useCallback(() => {
    if (webViewRef.current) {
      webViewRef.current.reload();
    }
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        >
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleBookmarkPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
            accessibilityRole="button"
          >
            <Ionicons 
              name={bookmarked ? 'bookmark' : 'bookmark-outline'} 
              size={24} 
              color={bookmarked ? '#6A5ACD' : '#1A1A1A'} 
              accessibilityLabel={bookmarked ? 'Bookmarked' : 'Not bookmarked'}
            />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleShare}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="share-social-outline" size={24} color="#1A1A1A" />
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Article WebView */}
      <ArticleWebView
        ref={webViewRef}
        article={article}
        style={styles.webView}
        onLoadStart={handleWebViewLoadStart}
        onLoadEnd={handleWebViewLoadEnd}
        onError={handleWebViewError}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    padding: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  webView: {
    flex: 1,
  },
  progressBar: {
    height: 2,
    backgroundColor: '#6A5ACD',
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1000,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#FF3B30',
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#6A5ACD',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  headerRight: {
    flex: 1,
    height: 2,
    marginRight: 16,
  },
});

export default ArticleDetailScreen;
