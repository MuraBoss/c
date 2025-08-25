import React, { useState, useEffect, useCallback } from 'react';
import { View, Image as RNImage, StyleSheet, ActivityIndicator, Animated, Easing } from 'react-native';
import { CachedImage } from 'react-native-img-cache';
import FastImage from 'react-native-fast-image';
import { BlurView } from 'expo-blur';

const OptimizedImage = ({
  source,
  style,
  resizeMode = 'cover',
  blurHash = null,
  placeholderColor = '#f0f0f0',
  fadeDuration = 300,
  onLoadStart,
  onLoadEnd,
  onError,
  children,
  ...props
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const fadeAnim = useState(new Animated.Value(0))[0];

  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
    onLoadStart?.();
  }, [onLoadStart]);

  const handleLoadEnd = useCallback(() => {
    setIsLoading(false);
    onLoadEnd?.();
    
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: fadeDuration,
      useNativeDriver: true,
      easing: Easing.inOut(Easing.ease),
    }).start();
  }, [fadeAnim, fadeDuration, onLoadEnd]);

  const handleError = useCallback((error) => {
    console.error('Image loading error:', error);
    setHasError(true);
    setIsLoading(false);
    onError?.(error);
  }, [onError]);

  // Reset state when source changes
  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
    fadeAnim.setValue(0);
  }, [source?.uri, fadeAnim]);

  // If no source is provided, render a placeholder
  if (!source?.uri) {
    return (
      <View style={[styles.placeholder, { backgroundColor: placeholderColor }, style]}>
        {children}
      </View>
    );
  }

  // If there was an error loading the image
  if (hasError) {
    return (
      <View style={[styles.errorContainer, style]}>
        <View style={styles.placeholder} />
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {/* BlurHash or placeholder background */}
      {blurHash && (
        <BlurView 
          intensity={100} 
          tint="light"
          style={[StyleSheet.absoluteFill, styles.blurContainer]}
        >
          <FastImage
            source={{ uri: `data:image/png;base64,${blurHash}` }}
            style={StyleSheet.absoluteFill}
            resizeMode={resizeMode}
          />
        </BlurView>
      )}

      {/* Main image */}
      <Animated.View style={[styles.imageContainer, { opacity: fadeAnim }]}>
        <FastImage
          source={source}
          style={StyleSheet.absoluteFill}
          resizeMode={resizeMode}
          onLoadStart={handleLoadStart}
          onLoad={handleLoadEnd}
          onError={handleError}
          cache={FastImage.cacheControl.immutable}
          {...props}
        />
      </Animated.View>

      {/* Loading indicator */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#8a2be2" />
        </View>
      )}

      {/* Children overlay */}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#f8f8f8',
  },
  imageContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
  },
  blurContainer: {
    zIndex: 0,
  },
});

export default React.memo(OptimizedImage, (prevProps, nextProps) => {
  // Only re-render if the source URI changes
  return prevProps.source?.uri === nextProps.source?.uri;
});
