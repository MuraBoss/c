import React, { useCallback, useRef, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Animated } from 'react-native';
import { WebView } from 'react-native-webview';
import { getWebViewInjectedJavaScript } from '../../utils/webViewInjections';
import { trackArticleInteraction, trackArticleScroll } from '../../utils/trackingUtils';
import { createProgressBar } from '../../utils/animationUtils';

const ArticleWebView = ({
  article,
  style,
  onLoadStart,
  onLoadEnd,
  onError,
  onScroll,
  ...rest
}) => {
  const webViewRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  
  // Initialize progress bar animation
  const progressBar = useRef(createProgressBar()).current;
  
  // Handle WebView load events
  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
    setHasError(false);
    progressBar.start(0.8, 1000).start();
    
    // Track when the WebView starts loading
    if (article?.id) {
      trackArticleInteraction(article.id, 'webview_load_start');
    }
    
    // Call parent's onLoadStart if provided
    if (onLoadStart) onLoadStart();
  }, [article?.id, onLoadStart]);
  
  const handleLoadEnd = useCallback(() => {
    setIsLoading(false);
    progressBar.finish(500).start(() => {
      // Reset progress bar after a short delay
      setTimeout(() => {
        progressBar.reset();
      }, 300);
    });
    
    // Track when the WebView finishes loading
    if (article?.id) {
      trackArticleInteraction(article.id, 'webview_load_complete');
    }
    
    // Call parent's onLoadEnd if provided
    if (onLoadEnd) onLoadEnd();
  }, [article?.id, onLoadEnd]);
  
  const handleError = useCallback((syntheticEvent) => {
    const { nativeEvent } = syntheticEvent;
    console.warn('WebView error: ', nativeEvent);
    setHasError(true);
    setIsLoading(false);
    
    // Track the error
    if (article?.id) {
      trackArticleInteraction(article.id, 'webview_error', {
        error: nativeEvent.description,
        code: nativeEvent.code,
      });
    }
    
    // Call parent's onError if provided
    if (onError) onError(syntheticEvent);
  }, [article?.id, onError]);
  
  const handleScroll = useCallback((event) => {
    if (article?.id) {
      const { contentOffset, contentSize } = event.nativeEvent;
      const scrollPosition = contentOffset.y;
      const contentLength = contentSize.height;
      
      // Track scroll position
      trackArticleScroll(article.id, scrollPosition, contentLength);
    }
    
    // Call parent's onScroll if provided
    if (onScroll) onScroll(event);
  }, [article?.id, onScroll]);
  
  // Render loading indicator
  const renderLoading = useCallback(() => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#6A5ACD" />
    </View>
  ), []);
  
  // Render error state
  const renderError = useCallback(() => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorText}>Failed to load article. Please try again.</Text>
      <TouchableOpacity 
        style={styles.retryButton}
        onPress={() => webViewRef.current?.reload()}
      >
        <Text style={styles.retryButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  ), []);
  
  // Render progress bar
  const renderProgressBar = useCallback(() => {
    const progressBarWidth = progressBar.progress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0%', '100%'],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View 
        style={[styles.progressBar, { width: progressBarWidth }]} 
      />
    );
  }, [progressBar.progress]);
  
  if (!article?.url) {
    return (
      <View style={[styles.container, style]}>
        <Text>No article URL provided</Text>
      </View>
    );
  }
  
  return (
    <View style={[styles.container, style]}>
      {renderProgressBar()}
      
      <WebView
        ref={webViewRef}
        source={{ uri: article.url }}
        style={styles.webView}
        startInLoadingState={true}
        renderLoading={renderLoading}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        injectedJavaScript={getWebViewInjectedJavaScript()}
        onMessage={(event) => {
          // Handle messages from the WebView if needed
          if (event.nativeEvent.data === 'injectionComplete') {
            // WebView injection is complete
            console.log('WebView injection complete');
            
            // Track successful injection
            if (article?.id) {
              trackArticleInteraction(article.id, 'webview_injection_complete');
            }
          }
        }}
        onScroll={handleScroll}
        allowsBackForwardNavigationGestures={true}
        allowsFullscreenVideo={true}
        allowsInlineMediaPlayback={true}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        decelerationRate="normal"
        originWhitelist={['*']}
        scrollEnabled={true}
        useWebKit={true}
        cacheEnabled={true}
        cacheMode="LOAD_DEFAULT"
        pullToRefreshEnabled={true}
        setSupportMultipleWindows={false}
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        setLoadWithOverviewMode={true}
        setUseWideViewPort={true}
        textZoom={100}
        applicationNameForUserAgent="WindsurfApp/1.0"
        hideKeyboardAccessoryView={false}
        keyboardDisplayRequiresUserAction={false}
        mediaPlaybackRequiresUserAction={false}
        allowsLinkPreview={true}
        showsVerticalScrollIndicator={true}
        showsHorizontalScrollIndicator={false}
        bounces={true}
        scrollEventThrottle={16}
        startInLoadingState={true}
        renderError={renderError}
        onContentProcessDidTerminate={() => webViewRef.current?.reload()}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.warn('WebView HTTP error: ', nativeEvent);
          setHasError(true);
          setIsLoading(false);
          
          // Track HTTP error
          if (article?.id) {
            trackArticleInteraction(article.id, 'webview_http_error', {
              statusCode: nativeEvent.statusCode,
              url: nativeEvent.url,
            });
          }
        }}
        onShouldStartLoadWithRequest={(request) => {
          // Handle navigation within the WebView
          return true;
        }}
        {...rest}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  webView: {
    flex: 1,
  },
  progressBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 3,
    backgroundColor: '#6A5ACD',
    zIndex: 1000,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    zIndex: 100,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  errorText: {
    fontSize: 16,
    color: '#FF3B30',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#6A5ACD',
    borderRadius: 5,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default React.memo(ArticleWebView);
