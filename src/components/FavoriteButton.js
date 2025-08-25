import React, { useState, useEffect } from 'react';
import { TouchableOpacity, StyleSheet, View, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import PropTypes from 'prop-types';
import { useFavorites } from '../contexts/FavoritesContext';
import { trackFavoriteAction } from '../utils/analytics';
import CachedImage from './CachedImage';

const FavoriteButton = ({ 
  item = {}, 
  size = 24, 
  color = '#8a2be2',
  inactiveColor = '#ccc',
  onPress,
  style,
  showImage = true,
}) => {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { isFavorite: checkIsFavorite, toggleFavorite } = useFavorites();

  // Check if item is in favorites
  useEffect(() => {
    const checkFavoriteStatus = async () => {
      try {
        if (item?.id) {
          const favoriteStatus = await checkIsFavorite(item.id);
          setIsFavorite(favoriteStatus);
        }
      } catch (error) {
        console.error('Error checking favorite status:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkFavoriteStatus();
  }, [item?.id]);

  const handlePress = async () => {
    try {
      // Optimistic update
      const newFavoriteStatus = !isFavorite;
      setIsFavorite(newFavoriteStatus);
      
      // Haptic feedback
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Toggle favorite in the database
      await toggleFavorite(item);
      
      // Track the favorite action
      trackFavoriteAction(
        newFavoriteStatus ? 'saved' : 'removed',
        item,
        'article'
      );
      
      // Call the onPress callback if provided
      if (onPress) {
        onPress(newFavoriteStatus);
      }
    } catch (error) {
      // Revert on error
      setIsFavorite(!isFavorite);
      console.error('Error toggling favorite:', error);
    }
  };

  if (isLoading) {
    return (
      <TouchableOpacity style={[styles.container, style]} disabled>
        <Ionicons 
          name="heart-outline" 
          size={size} 
          color={inactiveColor} 
        />
      </TouchableOpacity>
    );
  }

  // If the item has an image and showImage is true, show it with a favorite overlay
  if (showImage && item?.image_url) {
    return (
      <TouchableOpacity 
        style={[styles.imageContainer, style]} 
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <CachedImage
          source={{ uri: item.image_url }}
          style={styles.image}
          resizeMode="cover"
          loadingIndicatorColor={color}
        />
        <View style={styles.favoriteOverlay}>
          <Ionicons 
            name={isFavorite ? 'heart' : 'heart-outline'} 
            size={size * 0.8} 
            color="white"
            style={styles.heartIcon}
          />
        </View>
      </TouchableOpacity>
    );
  }

  // Default heart button
  return (
    <TouchableOpacity 
      style={[styles.container, style]} 
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Ionicons 
        name={isFavorite ? 'heart' : 'heart-outline'} 
        size={size} 
        color={isFavorite ? color : inactiveColor} 
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
    elevation: 2,
  },
  imageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  favoriteOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heartIcon: {
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});

FavoriteButton.propTypes = {
  item: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    title: PropTypes.string,
    image_url: PropTypes.string,
    source: PropTypes.string,
    game: PropTypes.string,
  }).isRequired,
  size: PropTypes.number,
  color: PropTypes.string,
  inactiveColor: PropTypes.string,
  onPress: PropTypes.func,
  style: PropTypes.oneOfType([PropTypes.object, PropTypes.array]),
  showImage: PropTypes.bool,
};

FavoriteButton.defaultProps = {
  size: 24,
  color: '#8a2be2',
  inactiveColor: '#ccc',
  showImage: true,
};

export default FavoriteButton;
