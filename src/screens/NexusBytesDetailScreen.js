import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Share,
  Linking,
  Platform,
  ActivityIndicator,
  Animated,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getStatusBarHeight } from 'react-native-status-bar-height';

const { width, height } = Dimensions.get('window');

const NexusBytesDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { item } = route.params;
  
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  // Handle share action
  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check this out: ${item.title} - ${item.url}`,
        url: item.url,
        title: item.title,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  // Handle open in browser
  const handleOpenInBrowser = async () => {
    try {
      await WebBrowser.openBrowserAsync(item.url, {
        toolbarColor: '#1A1A2E',
        controlsColor: '#8A2BE2',
        dismissButtonStyle: 'close',
      });
    } catch (error) {
      console.error('Error opening browser:', error);
      // Fallback to Linking if WebBrowser fails
      await Linking.openURL(item.url);
    }
  };

  // Toggle bookmark
  const toggleBookmark = () => {
    // TODO: Implement bookmark functionality with local storage or API
    setIsBookmarked(!isBookmarked);
  };

  // Format date
  const formatDate = (dateString) => {
    const options = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerOpacity }]}>
        <TouchableOpacity 
          style={styles.headerButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {item.source}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={handleShare}
          >
            <Ionicons name="share-social-outline" size={22} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={toggleBookmark}
          >
            <Ionicons 
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'} 
              size={22} 
              color={isBookmarked ? '#8A2BE2' : '#FFF'} 
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
      >
        {/* Featured Image */}
        <Image 
          source={{ uri: item.image }} 
          style={styles.featuredImage}
          resizeMode="cover"
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
        />
        {loading && (
          <View style={styles.imageLoading}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        )}

        {/* Content Container */}
        <View style={styles.contentContainer}>
          {/* Category Tag */}
          <View style={styles.categoryTag}>
            <Ionicons 
              name="pricetag-outline" 
              size={14} 
              color="#8A2BE2" 
              style={styles.categoryIcon} 
            />
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>

          {/* Title */}
          <Text style={styles.title}>{item.title}</Text>

          {/* Meta */}
          <View style={styles.metaContainer}>
            <View style={styles.sourceContainer}>
              <Text style={styles.source}>{item.source}</Text>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.date}>{formatDate(item.timestamp)}</Text>
            </View>
            <TouchableOpacity 
              style={styles.externalButton}
              onPress={handleOpenInBrowser}
            >
              <Ionicons name="open-outline" size={18} color="#8A8A8A" />
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Content */}
          <View style={styles.content}>
            {item.content ? (
              <Text style={styles.contentText}>
                {item.content}
              </Text>
            ) : (
              <WebView
                source={{ uri: item.url }}
                style={styles.webView}
                startInLoadingState={true}
                renderLoading={() => (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#8A2BE2" />
                  </View>
                )}
                onError={(syntheticEvent) => {
                  const { nativeEvent } = syntheticEvent;
                  console.warn('WebView error: ', nativeEvent);
                }}
              />
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleOpenInBrowser}
            >
              <Ionicons name="open-outline" size={20} color="#8A2BE2" />
              <Text style={styles.actionButtonText}>Open in Browser</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleShare}
            >
              <Ionicons name="share-social-outline" size={20} color="#8A2BE2" />
              <Text style={styles.actionButtonText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? getStatusBarHeight() : 10,
    paddingBottom: 12,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(26, 26, 46, 0.9)',
    zIndex: 100,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A3A',
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 8,
    fontFamily: 'Inter-SemiBold',
  },
  headerActions: {
    flexDirection: 'row',
  },
  scrollView: {
    flex: 1,
  },
  featuredImage: {
    width: '100%',
    height: width * 0.6,
  },
  imageLoading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 15, 26, 0.7)',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  categoryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(138, 43, 226, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 16,
  },
  categoryIcon: {
    marginRight: 6,
  },
  categoryText: {
    color: '#8A2BE2',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontFamily: 'Inter-SemiBold',
  },
  title: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
    marginBottom: 16,
    fontFamily: 'Inter-Bold',
  },
  metaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sourceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  source: {
    color: '#8A2BE2',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
  dot: {
    color: '#8A8A8A',
    marginHorizontal: 8,
  },
  date: {
    color: '#8A8A8A',
    fontSize: 13,
    fontFamily: 'Inter-Regular',
  },
  externalButton: {
    padding: 6,
    marginLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#2A2A3A',
    marginBottom: 20,
  },
  content: {
    marginBottom: 30,
  },
  contentText: {
    color: '#E0E0E0',
    fontSize: 16,
    lineHeight: 26,
    marginBottom: 16,
    fontFamily: 'Inter-Regular',
  },
  webView: {
    width: '100%',
    height: height * 0.6,
    backgroundColor: '#0F0F1A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#2A2A3A',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
  },
  actionButtonText: {
    color: '#8A2BE2',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    fontFamily: 'Inter-SemiBold',
  },
});

export default NexusBytesDetailScreen;
