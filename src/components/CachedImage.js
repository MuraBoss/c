import React, { useState, useEffect } from 'react';
import { Image as RNImage, StyleSheet, View, ActivityIndicator } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { CacheManager } from 'react-native-expo-image-cache';
import PropTypes from 'prop-types';

// Configure cache
const CACHE_DIR = `${FileSystem.cacheDirectory}image-cache/`;

export const CachedImage = ({
  source,
  style,
  resizeMode = 'cover',
  placeholderContent = null,
  loadingIndicatorSize = 'small',
  loadingIndicatorColor = '#8a2be2',
  ...props
}) => {
  const [imgUri, setImgUri] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadImage = async () => {
      if (!source?.uri) {
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        // Get the cached image URI
        const uri = await CacheManager.get(source.uri, {
          key: source.uri,
        }).getPath();

        if (isMounted) {
          setImgUri(uri);
          setError(null);
        }
      } catch (err) {
        console.warn('Error loading cached image:', err);
        if (isMounted) {
          setError(err);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadImage();

    return () => {
      isMounted = false;
    };
  }, [source?.uri]);

  // Show loading indicator while image is loading
  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, style]}>
        {placeholderContent || (
          <ActivityIndicator size={loadingIndicatorSize} color={loadingIndicatorColor} />
        )}
      </View>
    );
  }

  // Show error state if image failed to load
  if (error || !imgUri) {
    return (
      <View style={[styles.errorContainer, style]}>
        {props.children}
      </View>
    );
  }

  // Render the cached image
  return (
    <RNImage
      source={{ uri: imgUri }}
      style={[styles.image, style]}
      resizeMode={resizeMode}
      onError={(e) => {
        console.warn('Error displaying image:', e.nativeEvent.error);
        setError(e.nativeEvent.error);
      }}
      {...props}
    />
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

CachedImage.propTypes = {
  source: PropTypes.shape({
    uri: PropTypes.string,
  }).isRequired,
  style: PropTypes.oneOfType([
    PropTypes.object,
    PropTypes.array,
  ]),
  resizeMode: PropTypes.oneOf(['cover', 'contain', 'stretch', 'repeat', 'center']),
  placeholderContent: PropTypes.node,
  loadingIndicatorSize: PropTypes.oneOf(['small', 'large']),
  loadingIndicatorColor: PropTypes.string,
  children: PropTypes.node,
};

export default CachedImage;
