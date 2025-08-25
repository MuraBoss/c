import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import EsportsFeatureWrapper from '../../src/components/EsportsFeatureWrapper';
import { trackScreenView, trackEsportsError } from '../../src/utils/esportsAnalytics';
import PerformanceMonitor from '../../src/utils/performanceMonitor';

// Mock the analytics and performance monitoring
jest.mock('../../src/utils/esportsAnalytics', () => ({
  trackScreenView: jest.fn(),
  trackEsportsError: jest.fn(),
}));

jest.mock('../../src/utils/performanceMonitor', () => ({
  start: jest.fn(() => 'test-id'),
  stop: jest.fn(),
}));

describe('EsportsFeatureWrapper', () => {
  const TestComponent = ({ shouldThrow = false }) => {
    if (shouldThrow) {
      throw new Error('Test error');
    }
    return <test-component />;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders children correctly', () => {
    const { getByTestId } = render(
      <EsportsFeatureWrapper featureName="test-feature">
        <test-component testID="test-child" />
      </EsportsFeatureWrapper>
    );

    expect(getByTestId('test-child')).toBeTruthy();
  });

  it('tracks screen view on mount', () => {
    render(
      <EsportsFeatureWrapper featureName="test-feature">
        <test-component />
      </EsportsFeatureWrapper>
    );

    expect(trackScreenView).toHaveBeenCalledWith('test-feature');
  });

  it('starts performance monitoring on mount', () => {
    render(
      <EsportsFeatureWrapper featureName="test-feature">
        <test-component />
      </EsportsFeatureWrapper>
    );

    expect(PerformanceMonitor.start).toHaveBeenCalledWith(expect.stringContaining('test-feature_'));
  });

  it('stops performance monitoring on unmount', () => {
    const { unmount } = render(
      <EsportsFeatureWrapper featureName="test-feature">
        <test-component />
      </EsportsFeatureWrapper>
    );

    unmount();

    expect(PerformanceMonitor.stop).toHaveBeenCalledWith(
      expect.stringContaining('test-feature_'),
      expect.objectContaining({
        feature: 'test-feature',
        timestamp: expect.any(String),
      })
    );
  });

  it('handles errors and calls onError', () => {
    const mockOnError = jest.fn();
    
    // Mock console.error to avoid error logs in test output
    const originalError = console.error;
    console.error = jest.fn();
    
    // This will throw an error in the child component
    render(
      <EsportsFeatureWrapper 
        featureName="test-feature" 
        onError={mockOnError}
      >
        <TestComponent shouldThrow={true} />
      </EsportsFeatureWrapper>
    );
    
    expect(trackEsportsError).toHaveBeenCalledWith(
      'component_error',
      expect.any(Error),
      expect.objectContaining({
        feature: 'test-feature',
        componentStack: expect.any(String),
      })
    );
    
    expect(mockOnError).toHaveBeenCalled();
    
    // Restore console.error
    console.error = originalError;
  });

  it('wraps onPress handlers with performance monitoring', async () => {
    const mockOnPress = jest.fn().mockResolvedValue('success');
    
    const { getByTestId } = render(
      <EsportsFeatureWrapper featureName="test-feature">
        <test-component 
          testID="test-button" 
          onPress={mockOnPress} 
        />
      </EsportsFeatureWrapper>
    );

    // Simulate a press event
    await act(async () => {
      fireEvent.press(getByTestId('test-button'));
    });

    // Check if the onPress handler was called
    expect(mockOnPress).toHaveBeenCalled();
    
    // Check if performance monitoring was called
    expect(PerformanceMonitor.start).toHaveBeenCalledWith(expect.stringContaining('test-feature_press'));
    expect(PerformanceMonitor.stop).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        feature: 'test-feature',
        action: 'press',
        success: true,
      })
    );
  });

  it('handles async onPress errors correctly', async () => {
    const error = new Error('Test error');
    const mockOnPress = jest.fn().mockRejectedValue(error);
    
    const { getByTestId } = render(
      <EsportsFeatureWrapper featureName="test-feature">
        <test-component 
          testID="test-button" 
          onPress={mockOnPress} 
        />
      </EsportsFeatureWrapper>
    );

    // Suppress unhandled promise rejection warning
    const originalWarn = console.warn;
    console.warn = jest.fn();
    
    // Simulate a press event that will reject
    await act(async () => {
      fireEvent.press(getByTestId('test-button'));
    });
    
    // Restore console.warn
    console.warn = originalWarn;
    
    // Check if performance monitoring captured the error
    expect(PerformanceMonitor.stop).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        feature: 'test-feature',
        action: 'press',
        success: false,
        error: 'Test error',
      })
    );
  });
});
