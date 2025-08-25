import React, { Component } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LogBox } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import PropTypes from 'prop-types';

// Ignore specific warnings
LogBox.ignoreLogs([
  'VirtualizedLists should never be nested',
  'Require cycle:',
]);

class ErrorBoundary extends Component {
  static propTypes = {
    children: PropTypes.node,
    fallbackText: PropTypes.string,
    onRetry: PropTypes.func,
    logError: PropTypes.func,
    showDetails: PropTypes.bool,
  };

  static defaultProps = {
    fallbackText: 'We encountered an unexpected error.',
    showDetails: __DEV__, // Show details only in development
  };

  constructor(props) {
    super(props);
    this.state = { 
      hasError: false,
      error: null,
      errorInfo: null,
      lastErrorTime: null,
      errorCount: 0,
    };
    
    // Bind methods
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { 
      hasError: true,
      lastErrorTime: Date.now(),
    };
  }

  componentDidCatch(error, errorInfo) {
    const { logError } = this.props;
    const errorDetails = {
      error,
      errorInfo,
      timestamp: new Date().toISOString(),
      componentStack: errorInfo?.componentStack,
    };
    
    // Log to console
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    // Call custom error logger if provided
    if (typeof logError === 'function') {
      try {
        logError(errorDetails);
      } catch (loggingError) {
        console.error('Error logging failed:', loggingError);
      }
    }
    
    // Update state
    this.setState(prevState => ({
      error,
      errorInfo,
      errorCount: (prevState.errorCount || 0) + 1,
      lastErrorTime: Date.now(),
    }));
  }

  handleRetry() {
    const { errorCount } = this.state;
    
    // Reset error state
    this.setState({ 
      hasError: false,
      error: null,
      errorInfo: null,
    });
    
    // Call the onRetry prop if provided
    const { onRetry } = this.props;
    if (typeof onRetry === 'function') {
      try {
        onRetry(errorCount);
      } catch (retryError) {
        console.error('Error in onRetry handler:', retryError);
      }
    }
  }

  renderErrorDetails() {
    const { error, errorInfo } = this.state;
    const { showDetails } = this.props;
    
    if (!showDetails) return null;
    
    return (
      <View style={styles.detailsContainer}>
        <Text style={styles.detailTitle}>Error Details:</Text>
        <Text style={styles.detailText}>
          {error?.toString()}
        </Text>
        <Text style={styles.detailTitle}>Component Stack:</Text>
        <Text style={styles.detailText}>
          {errorInfo?.componentStack}
        </Text>
      </View>
    );
  }

  render() {
    const { hasError, errorCount } = this.state;
    const { children, fallbackText } = this.props;
    
    if (!hasError) {
      return children;
    }
    
    // If we've had too many errors in a short time, show a more serious message
    const isCritical = errorCount > 2;
    
    return (
      <View style={styles.container} testID="error-boundary">
        <LinearGradient
          colors={isCritical ? ['#2D0A0A', '#1A0505'] : ['#1A1A2E', '#16213E']}
          style={styles.gradient}
        >
          <Ionicons 
            name={isCritical ? 'warning' : 'sad-outline'} 
            size={64} 
            color={isCritical ? '#FF6B6B' : '#E94560'} 
            style={styles.icon} 
          />
          <Text style={styles.title}>
            {isCritical ? 'Critical Error' : 'Oops! Something went wrong'}
          </Text>
          <Text style={styles.message}>
            {isCritical 
              ? 'We\'re having trouble loading this content. Please try again later.'
              : fallbackText
            }
            </Text>
            
            {this.props.showDetails && (
              <View style={styles.detailsContainer}>
                <Text style={styles.detailsTitle}>Error Details:</Text>
                <Text style={styles.details}>
                  {this.state.error?.toString()}
                </Text>
                {__DEV__ && this.state.errorInfo?.componentStack && (
                  <Text style={styles.stack}>
                    {this.state.errorInfo.componentStack}
                  </Text>
                )}
              </View>
            )}
            
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={this.handleRetry}
            >
              <Text style={styles.retryText}>
                {this.props.retryText || 'Try Again'}
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  icon: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#E6E6E6',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  detailsContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 8,
    padding: 15,
    marginBottom: 30,
    width: '100%',
  },
  detailsTitle: {
    color: '#E94560',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  details: {
    color: '#E6E6E6',
    fontFamily: 'monospace',
    marginBottom: 10,
  },
  stack: {
    color: '#A0A0A0',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  retryButton: {
    backgroundColor: '#E94560',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 10,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default ErrorBoundary;
