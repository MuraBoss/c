import React, { useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  Platform,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

// Types
import { NexusBytesItem } from '../../types/nexusBytes';

// Constants
const HEADER_HEIGHT = 56;
const LOADER_HEIGHT = 3;
const ANIMATION_DURATION = 200;

interface ArticleWebViewProps {
  visible: boolean;
  article: NexusBytesItem | null;
  loading: boolean;
  progress: number;
  onClose: () => void;
  onLoadStart: () => void;
  onLoadProgress: (event: { nativeEvent: { progress: number } }) => void;
  onLoadEnd: () => void;
  onError: () => void;
}

const ArticleWebView: React.FC<ArticleWebViewProps> = ({
  visible,
  article,
  loading,
  progress,
  onClose,
  onLoadStart,
  onLoadProgress,
  onLoadEnd,
  onError,
}) => {
  const navigation = useNavigation();
  const webViewRef = useRef<WebView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Animation for showing/hiding the WebView
  React.useEffect(() => {
    if (visible) {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      
      // Start show animations
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: ANIMATION_DURATION,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, fadeAnim, slideAnim]);

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onClose();
  }, [onClose]);

  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    // You can add additional navigation handling here if needed
    console.log('Navigation changed:', navState.url);
  }, []);

  const handleShare = useCallback(() => {
    if (!article) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Implement share functionality
    console.log('Sharing article:', article.url);
  }, [article]);

  const handleBookmark = useCallback(() => {
    if (!article) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Implement bookmark functionality
    console.log('Bookmarking article:', article.id);
  }, [article]);

  if (!visible || !article) return null;

  // Custom CSS to improve article readability
  const customStyles = `
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 18px;
      line-height: 1.6;
      color: #333;
      max-width: 100%;
      padding: 16px;
      margin: 0 auto;
      background-color: #fff;
    }
    img, iframe, video {
      max-width: 100% !important;
      height: auto !important;
    }
    h1, h2, h3, h4, h5, h6 {
      margin-top: 1.5em;
      margin-bottom: 0.5em;
      line-height: 1.3;
    }
    p {
      margin-bottom: 1.2em;
    }
    a {
      color: #2563eb;
      text-decoration: none;
    }
    blockquote {
      border-left: 4px solid #e5e7eb;
      margin: 1.5em 0;
      padding: 0.5em 1em;
      color: #4b5563;
      font-style: italic;
    }
    pre, code {
      background-color: #f3f4f6;
      border-radius: 6px;
      padding: 0.2em 0.4em;
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 0.9em;
    }
    pre {
      padding: 1em;
      overflow-x: auto;
    }
  `;

  // Inject custom styles into the WebView
  const injectedJavaScript = `
    (function() {
      var style = document.createElement('style');
      style.type = 'text/css';
      style.innerHTML = ${JSON.stringify(customStyles)};
      document.head.appendChild(style);
      
      // Remove any existing header/nav elements that might interfere with reading
      ['header', 'nav', '.header', '.nav', '.navbar', '.site-header', '.site-nav'].forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => el.remove());
      });
      
      // Focus the main content for better keyboard navigation
      const main = document.querySelector('main, article, .main, .content, .article') || document.body;
      main.setAttribute('tabindex', '-1');
      main.focus();
      
      true;
    })();
  `;

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Header */}
      <View style={styles.header}>
        <LinearGradient
          colors={['rgba(255,255,255,0.98)', 'rgba(255,255,255,0.8)']}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={handleClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={24} color="#1f2937" />
          </TouchableOpacity>
          
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {article.source}
            </Text>
          </View>
          
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={[styles.headerButton, styles.actionButton]}
              onPress={handleBookmark}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="bookmark-outline" size={20} color="#1f2937" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.headerButton, styles.actionButton]}
              onPress={handleShare}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="share-social-outline" size={20} color="#1f2937" />
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Progress bar */}
        {loading && (
          <View style={styles.progressBarContainer}>
            <Animated.View 
              style={[
                styles.progressBar,
                { 
                  width: `${progress * 100}%`,
                  opacity: progress < 1 ? 1 : 0,
                },
              ]} 
            />
          </View>
        )}
      </View>
      
      {/* WebView */}
      <WebView
        ref={webViewRef}
        source={{ uri: article.url }}
        style={styles.webView}
        startInLoadingState={true}
        onLoadStart={onLoadStart}
        onLoadProgress={onLoadProgress}
        onLoadEnd={onLoadEnd}
        onError={onError}
        onHttpError={onError}
        onNavigationStateChange={handleNavigationStateChange}
        injectedJavaScript={injectedJavaScript}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowsBackForwardNavigationGestures={true}
        decelerationRate="normal"
        allowsFullscreenVideo={false}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8b5cf6" />
          </View>
        )}
        renderError={(errorName) => (
          <View style={styles.errorContainer}>
            <Ionicons name="warning-outline" size={48} color="#ef4444" />
            <Text style={styles.errorText}>
              Failed to load article. Please check your internet connection and try again.
            </Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => webViewRef.current?.reload()}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      />
      
      {/* Bottom safe area for devices with notches */}
      <SafeAreaView style={styles.bottomSafeArea} />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#ffffff',
    zIndex: 1000,
    elevation: 1000,
  },
  header: {
    height: HEADER_HEIGHT,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    marginHorizontal: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    marginLeft: 8,
  },
  progressBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: LOADER_HEIGHT,
    backgroundColor: '#e5e7eb',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#8b5cf6',
  },
  webView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  errorText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    lineHeight: 24,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#8b5cf6',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomSafeArea: {
    backgroundColor: '#ffffff',
  },
});

export default ArticleWebView;
