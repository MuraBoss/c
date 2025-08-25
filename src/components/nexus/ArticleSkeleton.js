import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;
const CARD_HEIGHT = 280;
const IMAGE_HEIGHT = 160;

const SkeletonLoader = ({ count = 1, style }) => {
  return (
    <View style={[styles.container, style]}>
      {Array.from({ length: count }).map((_, index) => (
        <ArticleSkeletonItem key={`skeleton-${index}`} />
      ))}
    </View>
  );
};

const ArticleSkeletonItem = () => {
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
      -1, // Infinite repetition
      true // Reverse the animation
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      backgroundColor: interpolateColor(
        progress.value,
        [0, 1],
        ['#f0f0f0', '#e0e0e0']
      ),
    };
  });

  return (
    <View style={styles.card}>
      {/* Image placeholder */}
      <Animated.View style={[styles.imagePlaceholder, animatedStyle]}>
        {/* Gradient overlay */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.05)']}
          style={styles.gradientOverlay}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
        
        {/* Category placeholder */}
        <View style={styles.categoryPlaceholder}>
          <Animated.View 
            style={[styles.textPlaceholder, animatedStyle, { width: 60 }]} 
          />
        </View>
        
        {/* Source placeholder */}
        <View style={styles.sourcePlaceholder}>
          <Animated.View 
            style={[styles.textPlaceholder, animatedStyle, { width: 80 }]} 
          />
        </View>
      </Animated.View>
      
      {/* Content */}
      <View style={styles.content}>
        {/* Title placeholder */}
        <Animated.View 
          style={[styles.textPlaceholder, animatedStyle, { height: 20, marginBottom: 8 }]} 
        />
        <Animated.View 
          style={[styles.textPlaceholder, animatedStyle, { height: 20, width: '80%', marginBottom: 12 }]} 
        />
        
        {/* Excerpt placeholder */}
        <Animated.View 
          style={[styles.textPlaceholder, animatedStyle, { height: 16, marginBottom: 4 }]} 
        />
        <Animated.View 
          style={[styles.textPlaceholder, animatedStyle, { height: 16, width: '90%', marginBottom: 12 }]} 
        />
        
        {/* Footer */}
        <View style={styles.footer}>
          <Animated.View 
            style={[styles.textPlaceholder, animatedStyle, { width: 60, height: 14 }]} 
          />
          
          <View style={styles.actions}>
            {[1, 2, 3].map((i) => (
              <Animated.View 
                key={i}
                style={[styles.iconPlaceholder, animatedStyle]} 
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: '#FFF',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  imagePlaceholder: {
    width: '100%',
    height: IMAGE_HEIGHT,
    backgroundColor: '#F0F0F0',
    position: 'relative',
    overflow: 'hidden',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    top: '50%',
  },
  categoryPlaceholder: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
  },
  sourcePlaceholder: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    overflow: 'hidden',
  },
  content: {
    padding: 16,
    flex: 1,
    justifyContent: 'space-between',
  },
  textPlaceholder: {
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F0F0F0',
    marginLeft: 16,
  },
});

export default SkeletonLoader;
