import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../../../src/contexts/ThemeContext';
import LinkPreview from '../../../src/components/chat/LinkPreview';

// Mock the fetch function
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    headers: { get: () => 'text/html' },
  })
);

describe('LinkPreview', () => {
  const mockUrl = 'https://example.com';
  
  it('renders loading state initially', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <LinkPreview url={mockUrl} />
      </ThemeProvider>
    );
    
    expect(getByTestId('link-preview-loading')).toBeTruthy();
  });

  it('calls onLoad when link preview is loaded', async () => {
    const mockOnLoad = jest.fn();
    
    render(
      <ThemeProvider>
        <LinkPreview url={mockUrl} onLoad={mockOnLoad} />
      </ThemeProvider>
    );
    
    await waitFor(() => {
      expect(mockOnLoad).toHaveBeenCalled();
    });
  });

  it('calls onError when there is an error', async () => {
    const mockOnError = jest.fn();
    fetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')));
    
    render(
      <ThemeProvider>
        <LinkPreview url={mockUrl} onError={mockOnError} />
      </ThemeProvider>
    );
    
    await waitFor(() => {
      expect(mockOnError).toHaveBeenCalled();
    });
  });

  it('displays the correct URL when no metadata is available', async () => {
    const { getByText } = render(
      <ThemeProvider>
        <LinkPreview url={mockUrl} />
      </ThemeProvider>
    );
    
    await waitFor(() => {
      expect(getByText('example.com')).toBeTruthy();
    });
  });
});
