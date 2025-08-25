import React, { useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import PropTypes from 'prop-types';
import EsportsErrorBoundary from './EsportsErrorBoundary';
import PerformanceMonitor from '../utils/performanceMonitor';
import { trackEsportsError, trackScreenView } from '../utils/esportsAnalytics';

const EsportsFeatureWrapper = ({
  children,
  featureName,
  onError,
  trackPerformance = true,
  ...props
}) => {
  // Generate a unique ID for this feature instance
  const featureId = useMemo(
    () => `${featureName}_${Date.now()}`,
    [featureName]
  );

  // Track feature mount time for performance monitoring
  const mountTimeRef = React.useRef(null);

  // Track screen view when the component mounts
  React.useEffect(() => {
    mountTimeRef.current = performance.now();
    trackScreenView(featureName);

    // Cleanup function to track unmount time
    return () => {
      if (trackPerformance && mountTimeRef.current) {
        const unmountTime = performance.now();
        const duration = unmountTime - mountTimeRef.current;
        
        PerformanceMonitor.stop(featureId, {
          feature: featureName,
          duration,
          timestamp: new Date().toISOString(),
        });
      }
    };
  }, [featureName, featureId, trackPerformance]);

  // Custom error handler that integrates with our analytics
  const handleError = useCallback((error, errorInfo) => {
    console.error(`[${featureName}] Error:`, error, errorInfo);
    
    // Log the error to our analytics
    trackEsportsError('component_error', error, {
      feature: featureName,
      componentStack: errorInfo?.componentStack,
    });
    
    // Call the provided error handler if any
    if (onError) {
      onError(error, errorInfo);
    }
  }, [featureName, onError]);

  // Wrap children with performance monitoring
  const wrappedChildren = useMemo(() => {
    if (!trackPerformance) return children;
    
    // Start performance measurement
    PerformanceMonitor.start(featureId);
    
    // Return children with performance monitoring
    return React.Children.map(children, child => {
      if (!React.isValidElement(child)) return child;
      
      // Add performance monitoring to onPress handlers
      const originalOnPress = child.props.onPress;
      const wrappedOnPress = originalOnPress
        ? (...args) => {
            const pressId = PerformanceMonitor.start(`${featureName}_press`);
            try {
              const result = originalOnPress(...args);
              
              // Handle both sync and async handlers
              if (result && typeof result.then === 'function') {
                return result
                  .then(res => {
                    PerformanceMonitor.stop(pressId, {
                      feature: featureName,
                      action: 'press',
                      success: true,
                    });
                    return res;
                  })
                  .catch(error => {
                    PerformanceMonitor.stop(pressId, {
                      feature: featureName,
                      action: 'press',
                      success: false,
                      error: error.message,
                    });
                    throw error;
                  });
              }
              
              PerformanceMonitor.stop(pressId, {
                feature: featureName,
                action: 'press',
                success: true,
              });
              return result;
            } catch (error) {
              PerformanceMonitor.stop(pressId, {
                feature: featureName,
                action: 'press',
                success: false,
                error: error.message,
              });
              throw error;
            }
          }
        : undefined;
      
      return React.cloneElement(child, {
        onPress: wrappedOnPress,
      });
    });
  }, [children, featureName, trackPerformance, featureId]);

  return (
    <EsportsErrorBoundary 
      onError={handleError}
      showDetails={__DEV__} // Show error details in development
    >
      <View 
        style={styles.container}
        testID={`esports-${featureName}`}
        {...props}
      >
        {wrappedChildren}
      </View>
    </EsportsErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

EsportsFeatureWrapper.propTypes = {
  children: PropTypes.node.isRequired,
  featureName: PropTypes.string.isRequired,
  onError: PropTypes.func,
  trackPerformance: PropTypes.bool,
};

export default React.memo(EsportsFeatureWrapper);
