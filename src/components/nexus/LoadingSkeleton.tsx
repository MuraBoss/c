import React, { memo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, { 
  useAnimatedStyle, 
  withRepeat, 
  withTiming, 
  useSharedValue, 
  Easing,
  withSequence,
  withDelay,
  interpolate,
  Extrapolate
} from 'react-native-reanimated';

// Types
interface LoadingSkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: object;
  delay?: number;
  duration?: number;
  backgroundColor?: string;
  highlightColor?: string;
  direction?: 'left' | 'right';
  shimmer?: boolean;
  count?: number;
  gap?: number;
  layout?: 'row' | 'column' | 'grid';
  gridColumns?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DEFAULT_DURATION = 1500;
const DEFAULT_DELAY = 0;
const DEFAULT_BG_COLOR = '#e5e7eb';
const DEFAULT_HIGHLIGHT = '#f3f4f6';

const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = 4,
  style,
  delay = DEFAULT_DELAY,
  duration = DEFAULT_DURATION,
  backgroundColor = DEFAULT_BG_COLOR,
  highlightColor = DEFAULT_HIGHLIGHT,
  direction = 'right',
  shimmer = true,
  count = 1,
  gap = 8,
  layout = 'column',
  gridColumns = 2,
}) => {
  const progress = useSharedValue(0);
  
  // Start animation
  React.useEffect(() => {
    if (!shimmer) return;
    
    progress.value = withRepeat(
      withSequence(
        withDelay(
          delay,
          withTiming(1, { 
            duration: duration, 
            easing: Easing.inOut(Easing.ease) 
          })
        ),
        withTiming(0, { 
          duration: 0 
        })
      ),
      -1,
      false
    );
  }, [shimmer, delay, duration]);

  const animatedStyle = useAnimatedStyle(() => {
    if (!shimmer) return {};
    
    const translateX = interpolate(
      progress.value,
      [0, 1],
      direction === 'right' 
        ? [-SCREEN_WIDTH, SCREEN_WIDTH] 
        : [SCREEN_WIDTH, -SCREEN_WIDTH],
      Extrapolate.CLAMP
    );
    
    return {
      transform: [{ translateX }],
    };
  }, [shimmer, direction]);

  const renderSkeleton = (key?: string | number) => (
    <View 
      key={key}
      style={[
        styles.container, 
        { 
          width,
          height,
          borderRadius,
          backgroundColor,
        },
        style,
      ]}
    >
      {shimmer && (
        <Animated.View
          style={[
            styles.shimmer,
            {
              backgroundColor: highlightColor,
              width: '50%',
              height: '100%',
              opacity: 0.5,
            },
            animatedStyle,
          ]}
        />
      )}
    </View>
  );

  if (count === 1) {
    return renderSkeleton();
  }

  // Multiple skeletons
  const skeletons = [];
  for (let i = 0; i < count; i++) {
    skeletons.push(renderSkeleton(i));
  }

  if (layout === 'row') {
    return (
      <View style={[styles.row, { gap }]}>
        {skeletons}
      </View>
    );
  }

  if (layout === 'grid') {
    return (
      <View style={[styles.grid, { gap }]}>
        {skeletons.map((skeleton, index) => (
          <View 
            key={index} 
            style={[styles.gridItem, { width: `${100 / gridColumns}%` }]}
          >
            {skeleton}
          </View>
        ))}
      </View>
    );
  }

  // Default column layout
  return (
    <View style={[styles.column, { gap }]}>
      {skeletons}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  column: {
    flexDirection: 'column',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
  },
  gridItem: {
    padding: 4,
  },
});

export default memo(LoadingSkeleton);
