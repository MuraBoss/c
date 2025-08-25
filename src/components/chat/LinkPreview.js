import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeContext';

const LinkPreview = ({ url, onLoad, onError }) => {
  const { theme } = useTheme();
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMetadata = useCallback(async () => {
    if (!url) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // In a real app, you would call your backend API to fetch link metadata
      // This is a simplified example that works with common metadata patterns
      const response = await fetch(url, {
        method: 'HEAD',
        headers: {
          'Accept': 'text/html,application/xhtml+xml',
          'User-Agent': 'Mozilla/5.0 (compatible; chiMMi/1.0; +https://chimmi.app/bot)'
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch link');
      
      const contentType = response.headers.get('content-type') || '';
      const isHtml = contentType.includes('text/html');
      
      if (!isHtml) {
        // Handle direct media links (images, videos, etc.)
        const mediaType = contentType.split('/')[0];
        setMetadata({
          url,
          title: url.split('/').pop(),
          description: '',
          image: mediaType === 'image' ? url : null,
          mediaType,
          domain: new URL(url).hostname.replace('www.', ''),
        });
        onLoad?.();
        return;
      }
      
      // For HTML content, we would typically use a backend service to parse the HTML
      // and extract Open Graph / Twitter Card metadata
      // This is a simplified version that just shows basic info
      setMetadata({
        url,
        title: new URL(url).hostname.replace('www.', ''),
        description: `Visit ${new URL(url).hostname}`,
        domain: new URL(url).hostname.replace('www.', ''),
      });
      
      onLoad?.();
      
    } catch (err) {
      console.error('Error fetching link metadata:', err);
      setError('Could not load preview');
      onError?.(err);
    } finally {
      setLoading(false);
    }
  }, [url, onLoad, onError]);

  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  const handlePress = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Linking.openURL(url);
  }, [url]);

  if (error) {
    return (
      <TouchableOpacity 
        style={[styles.container, { borderColor: theme.colors.surfaceHighlight }]}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <View style={styles.errorContainer}>
          <Ionicons 
            name="link" 
            size={20} 
            color={theme.colors.textSecondary} 
            style={styles.linkIcon} 
          />
          <Text 
            style={[styles.url, { color: theme.colors.link }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {url}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  if (!metadata) {
    if (loading) {
      return (
        <View style={[styles.skeleton, { backgroundColor: theme.colors.surfaceHighlight }]}>
          <View style={styles.skeletonThumb} />
          <View style={styles.skeletonContent}>
            <View style={[styles.skeletonLine, { backgroundColor: theme.colors.surfaceHighlight }]} />
            <View style={[styles.skeletonLine, { backgroundColor: theme.colors.surfaceHighlight, width: '80%' }]} />
          </View>
        </View>
      );
    }
    return null;
  }

  return (
    <TouchableOpacity 
      style={[
        styles.container, 
        { 
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.surfaceHighlight,
          ...theme.shadows.sm,
        }
      ]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      {metadata.image && (
        <Image
          source={{ uri: metadata.image }}
          style={styles.image}
          resizeMode="cover"
        />
      )}
      
      <View style={styles.content}>
        <Text 
          style={[styles.title, { color: theme.colors.text }]}
          numberOfLines={2}
        >
          {metadata.title}
        </Text>
        
        {metadata.description ? (
          <Text 
            style={[styles.description, { color: theme.colors.textSecondary }]}
            numberOfLines={2}
          >
            {metadata.description}
          </Text>
        ) : null}
        
        <View style={styles.footer}>
          {metadata.favicon ? (
            <Image 
              source={{ uri: metadata.favicon }} 
              style={styles.favicon} 
            />
          ) : (
            <Ionicons 
              name="link" 
              size={14} 
              color={theme.colors.textSecondary} 
              style={styles.linkIcon} 
            />
          )}
          
          <Text 
            style={[styles.domain, { color: theme.colors.textSecondary }]}
            numberOfLines={1}
          >
            {metadata.domain}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    marginTop: 8,
    alignSelf: 'stretch',
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#f0f0f0',
  },
  content: {
    padding: 12,
  },
  title: {
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 4,
    lineHeight: 20,
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  favicon: {
    width: 14,
    height: 14,
    marginRight: 6,
    borderRadius: 2,
  },
  linkIcon: {
    marginRight: 6,
  },
  domain: {
    fontSize: 12,
    flex: 1,
  },
  url: {
    fontSize: 12,
    flex: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  // Skeleton styles
  skeleton: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    overflow: 'hidden',
  },
  skeletonThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
  },
  skeletonContent: {
    flex: 1,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 12,
    borderRadius: 4,
    marginBottom: 8,
    backgroundColor: '#f0f0f0',
  },
});

export default React.memo(LinkPreview);
