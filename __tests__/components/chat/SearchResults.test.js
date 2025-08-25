import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '../../../src/contexts/ThemeContext';
import SearchResults from '../../../src/components/chat/SearchResults';

describe('SearchResults', () => {
  const mockResults = [
    {
      id: '1',
      content: 'Test message 1',
      senderId: 'user1',
      senderName: 'User One',
      createdAt: new Date(),
      isEdited: false,
    },
    {
      id: '2',
      content: 'Test message 2 with https://example.com',
      senderId: 'user2',
      senderName: 'User Two',
      createdAt: new Date(),
      isEdited: true,
    },
  ];

  const mockOnSelect = jest.fn();
  const mockOnClose = jest.fn();

  it('renders loading state', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <SearchResults 
          results={[]} 
          query="test" 
          loading={true} 
          onSelect={mockOnSelect}
          onClose={mockOnClose}
        />
      </ThemeProvider>
    );
    
    expect(getByTestId('search-results-loading')).toBeTruthy();
  });

  it('renders empty state when no results', () => {
    const { getByText } = render(
      <ThemeProvider>
        <SearchResults 
          results={[]} 
          query="test" 
          loading={false}
          onSelect={mockOnSelect}
          onClose={mockOnClose}
        />
      </ThemeProvider>
    );
    
    expect(getByText('No messages found')).toBeTruthy();
    expect(getByText('Try different search terms')).toBeTruthy();
  });

  it('renders search results', () => {
    const { getByText } = render(
      <ThemeProvider>
        <SearchResults 
          results={mockResults} 
          query="test" 
          loading={false}
          onSelect={mockOnSelect}
          onClose={mockOnClose}
          currentUserId="user1"
        />
      </ThemeProvider>
    );
    
    expect(getByText('User One')).toBeTruthy();
    expect(getByText('Test message 1')).toBeTruthy();
    expect(getByText('User Two')).toBeTruthy();
    expect(getByText('Test message 2 with https://example.com')).toBeTruthy();
  });

  it('calls onSelect when a result is pressed', () => {
    const { getByText } = render(
      <ThemeProvider>
        <SearchResults 
          results={mockResults} 
          query="test" 
          loading={false}
          onSelect={mockOnSelect}
          onClose={mockOnClose}
          currentUserId="user1"
        />
      </ThemeProvider>
    );
    
    fireEvent.press(getByText('Test message 1'));
    expect(mockOnSelect).toHaveBeenCalledWith(mockResults[0]);
  });

  it('highlights the search query in results', () => {
    const { getByText } = render(
      <ThemeProvider>
        <SearchResults 
          results={[{
            id: '1',
            content: 'This is a test message',
            senderId: 'user1',
            senderName: 'User One',
            createdAt: new Date(),
          }]} 
          query="test" 
          loading={false}
          onSelect={mockOnSelect}
          onClose={mockOnClose}
          currentUserId="user1"
        />
      </ThemeProvider>
    );
    
    const highlightedText = getByText('test');
    expect(highlightedText).toBeTruthy();
    expect(highlightedText.props.style).toContainEqual(expect.objectContaining({
      fontWeight: 'bold',
    }));
  });
});
