import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

// Types
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showErrorMessage?: boolean;
  showRetryButton?: boolean;
  retryButtonText?: string;
  errorMessageStyle?: object;
  containerStyle?: object;
  buttonStyle?: object;
  buttonTextStyle?: object;
  iconName?: string;
  iconSize?: number;
  iconColor?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static defaultProps = {
    fallback: null,
    showErrorMessage: true,
    showRetryButton: true,
    retryButtonText: 'Try Again',
    errorMessageStyle: {},
    containerStyle: {},
    buttonStyle: {},
    buttonTextStyle: {},
    iconName: 'warning',
    iconSize: 48,
    iconColor: '#ef4444',
  };

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    
    // Log the error to an error reporting service
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    // Call the onError callback if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  renderErrorContent() {
    const {
      fallback,
      showErrorMessage,
      showRetryButton,
      retryButtonText,
      errorMessageStyle,
      containerStyle,
      buttonStyle,
      buttonTextStyle,
      iconName = 'warning',
      iconSize = 48,
      iconColor = '#ef4444',
    } = this.props;
    const { error, errorInfo } = this.state;

    // If a custom fallback is provided, render it
    if (fallback) {
      return fallback;
    }

    // Default error UI
    return (
      <View style={[styles.container, containerStyle]}>
        <Ionicons 
          name={iconName as any} 
          size={iconSize} 
          color={iconColor} 
          style={styles.icon} 
        />
        
        <Text style={[styles.title, errorMessageStyle]}>
          Oops! Something went wrong.
        </Text>
        
        {showErrorMessage && error && (
          <View style={styles.errorDetails}>
            <Text style={[styles.errorText, errorMessageStyle]}>
              {error.toString()}
            </Text>
            
            {__DEV__ && errorInfo?.componentStack && (
              <Text style={[styles.stackTrace, errorMessageStyle]}>
                {errorInfo.componentStack}
              </Text>
            )}
          </View>
        )}
        
        {showRetryButton && (
          <TouchableOpacity
            style={[styles.retryButton, buttonStyle]}
            onPress={this.handleRetry}
            activeOpacity={0.7}
          >
            <Text style={[styles.retryButtonText, buttonTextStyle]}>
              {retryButtonText}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  render() {
    if (this.state.hasError) {
      return this.renderErrorContent();
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
  },
  icon: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  errorDetails: {
    marginBottom: 24,
    padding: 12,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    width: '100%',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    marginBottom: 8,
  },
  stackTrace: {
    color: '#9ca3af',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  retryButton: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 160,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default ErrorBoundary;
