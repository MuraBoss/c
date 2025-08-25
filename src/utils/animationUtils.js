import { Animated } from 'react-native';

/**
 * Creates and manages a progress bar animation for WebView loading
 * @returns {Object} Animation utilities { progress, start, finish, reset }
 */
export const createProgressBar = () => {
  const progress = new Animated.Value(0);
  
  /**
   * Start the progress bar animation
   * @param {number} toValue - Target value (0-1)
   * @param {number} duration - Animation duration in ms
   * @returns {Animated.CompositeAnimation}
   */
  const start = (toValue = 0.8, duration = 1000) => {
    return Animated.timing(progress, {
      toValue,
      duration,
      useNativeDriver: false,
    });
  };
  
  /**
   * Finish the progress bar animation
   * @param {number} duration - Animation duration in ms
   * @returns {Animated.CompositeAnimation}
   */
  const finish = (duration = 500) => {
    return Animated.timing(progress, {
      toValue: 1,
      duration,
      useNativeDriver: false,
    });
  };
  
  /**
   * Reset the progress bar
   * @param {number} duration - Animation duration in ms
   * @returns {Animated.CompositeAnimation}
   */
  const reset = (duration = 200) => {
    return Animated.timing(progress, {
      toValue: 0,
      duration,
      useNativeDriver: false,
    });
  };
  
  return {
    progress,
    start,
    finish,
    reset,
  };
};

/**
 * Create a fade animation
 * @param {Object} options - Animation options
 * @param {number} [options.initialValue=0] - Initial opacity value (0-1)
 * @param {number} [options.duration=300] - Animation duration in ms
 * @returns {Object} Animation utilities { value, fadeIn, fadeOut, toggle }
 */
export const createFadeAnimation = ({
  initialValue = 0,
  duration = 300,
} = {}) => {
  const value = new Animated.Value(initialValue);
  
  const fadeIn = (onFinish) => {
    Animated.timing(value, {
      toValue: 1,
      duration,
      useNativeDriver: true,
    }).start(onFinish);
  };
  
  const fadeOut = (onFinish) => {
    Animated.timing(value, {
      toValue: 0,
      duration,
      useNativeDriver: true,
    }).start(onFinish);
  };
  
  const toggle = (isVisible, onFinish) => {
    const animation = isVisible ? fadeIn : fadeOut;
    animation(onFinish);
  };
  
  return {
    value,
    fadeIn,
    fadeOut,
    toggle,
  };
};

/**
 * Create a slide animation
 * @param {Object} options - Animation options
 * @param {number} [options.duration=300] - Animation duration in ms
 * @param {string} [options.direction='up'] - Slide direction ('up', 'down', 'left', 'right')
 * @param {number} [options.distance=20] - Distance to slide in pixels
 * @returns {Object} Animation utilities { value, slideIn, slideOut, toggle }
 */
export const createSlideAnimation = ({
  duration = 300,
  direction = 'up',
  distance = 20,
} = {}) => {
  const value = new Animated.Value(0);
  
  const getTranslate = (outputRange) => ({
    outputRange,
    inputRange: [0, 1],
  });
  
  const getInterpolation = () => {
    switch (direction) {
      case 'up':
        return getTranslate([distance, 0]);
      case 'down':
        return getTranslate([-distance, 0]);
      case 'left':
        return getTranslate([distance, 0]);
      case 'right':
        return getTranslate([-distance, 0]);
      default:
        return getTranslate([0, 0]);
    }
  };
  
  const slideIn = (onFinish) => {
    Animated.timing(value, {
      toValue: 1,
      duration,
      useNativeDriver: true,
    }).start(onFinish);
  };
  
  const slideOut = (onFinish) => {
    Animated.timing(value, {
      toValue: 0,
      duration,
      useNativeDriver: true,
    }).start(onFinish);
  };
  
  const toggle = (isVisible, onFinish) => {
    const animation = isVisible ? slideIn : slideOut;
    animation(onFinish);
  };
  
  const animatedStyle = {
    opacity: value,
    transform: [
      {
        [direction === 'up' || direction === 'down' ? 'translateY' : 'translateX']: 
          value.interpolate(getInterpolation()),
      },
    ],
  };
  
  return {
    value,
    slideIn,
    slideOut,
    toggle,
    animatedStyle,
  };
};

export default {
  createProgressBar,
  createFadeAnimation,
  createSlideAnimation,
};
