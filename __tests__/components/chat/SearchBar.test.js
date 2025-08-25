import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '../../../src/contexts/ThemeContext';
import SearchBar from '../../../src/components/chat/SearchBar';

describe('SearchBar', () => {
  const mockOnSearch = jest.fn();
  const mockOnClose = jest.fn();
  
  it('renders correctly with default props', () => {
    const { getByPlaceholderText } = render(
      <ThemeProvider>
        <SearchBar onSearch={mockOnSearch} onClose={mockOnClose} />
      </ThemeProvider>
    );
    
    expect(getByPlaceholderText('Search messages...')).toBeTruthy();
  });

  it('calls onSearch when text changes', () => {
    const { getByPlaceholderText } = render(
      <ThemeProvider>
        <SearchBar onSearch={mockOnSearch} onClose={mockOnClose} />
      </ThemeProvider>
    );
    
    const input = getByPlaceholderText('Search messages...');
    fireEvent.changeText(input, 'test');
    
    // Should be debounced, so we need to wait
    jest.runAllTimers();
    expect(mockOnSearch).toHaveBeenCalledWith('test');
  });

  it('calls onClose when close button is pressed', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <SearchBar onSearch={mockOnSearch} onClose={mockOnClose} />
      </ThemeProvider>
    );
    
    const closeButton = getByTestId('search-close-button');
    fireEvent.press(closeButton);
    
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows clear button when there is text', () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ThemeProvider>
        <SearchBar onSearch={mockOnSearch} onClose={mockOnClose} />
      </ThemeProvider>
    );
    
    const input = getByPlaceholderText('Search messages...');
    fireEvent.changeText(input, 'test');
    
    expect(getByTestId('clear-search-button')).toBeTruthy();
  });

  it('clears search when clear button is pressed', () => {
    const { getByTestId, getByPlaceholderText, queryByTestId } = render(
      <ThemeProvider>
        <SearchBar onSearch={mockOnSearch} onClose={mockOnClose} />
      </ThemeProvider>
    );
    
    const input = getByPlaceholderText('Search messages...');
    fireEvent.changeText(input, 'test');
    
    const clearButton = getByTestId('clear-search-button');
    fireEvent.press(clearButton);
    
    expect(input.props.value).toBe('');
    expect(queryByTestId('clear-search-button')).toBeNull();
  });
});
