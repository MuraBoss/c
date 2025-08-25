import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import { NexusBytesFeed } from '../../../../src/components/nexus/NexusBytesFeed';
import { useNexusFeed } from '../../../../src/hooks/useNexusFeed';
import { useNetInfo } from '@react-native-community/netinfo';

// Mock the hooks and components
jest.mock('../../../../src/hooks/useNexusFeed');
jest.mock('@react-native-community/netinfo');
jest.mock('../../../../src/components/nexus/ArticleWebView', () => 'ArticleWebView');
jest.mock('../../../../src/components/nexus/ArticleCard', () => ({
  __esModule: true,
  default: ({ article, onPress }: any) => (
    <testID="article-card" onPress={onPress}>
      {article.title}
    </testID>
  ),
}));

const mockUseNexusFeed = useNexusFeed as jest.MockedFunction<typeof useNexusFeed>;
const mockUseNetInfo = useNetInfo as jest.MockedFunction<typeof useNetInfo>;

describe('NexusBytesFeed', () => {
  const mockArticles = [
    {
      id: '1',
      title: 'Test Article 1',
      description: 'Test description 1',
      url: 'https://example.com/1',
      imageUrl: 'https://example.com/image1.jpg',
      publishedAt: '2023-01-01T00:00:00Z',
      source: 'Test Source',
      category: 'technology',
      region: 'US',
    },
    {
      id: '2',
      title: 'Test Article 2',
      description: 'Test description 2',
      url: 'https://example.com/2',
      imageUrl: 'https://example.com/image2.jpg',
      publishedAt: '2023-01-02T00:00:00Z',
      source: 'Test Source 2',
      category: 'entertainment',
      region: 'JP',
    },
  ];

  const defaultProps = {
    initialCategory: 'all',
    initialRegion: 'ALL',
    showFilters: true,
    showSearch: true,
  };

  const mockUseNexusFeedReturn = {
    articles: mockArticles,
    loading: false,
    error: null,
    isRefreshing: false,
    isLoadingMore: false,
    hasMore: true,
    category: 'all',
    region: 'ALL',
    searchQuery: '',
    handleRefresh: jest.fn(),
    handleLoadMore: jest.fn(),
    handleScroll: jest.fn(),
    handleCategoryChange: jest.fn(),
    handleRegionChange: jest.fn(),
    handleSearch: jest.fn(),
    refreshArticles: jest.fn(),
  };

  beforeEach(() => {
    mockUseNexusFeed.mockReturnValue(mockUseNexusFeedReturn);
    mockUseNetInfo.mockReturnValue({ isConnected: true } as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly', () => {
    const { getByText } = render(<NexusBytesFeed {...defaultProps} />);
    expect(getByText('Test Article 1')).toBeTruthy();
    expect(getByText('Test Article 2')).toBeTruthy();
  });

  it('shows loading state when loading', () => {
    mockUseNexusFeed.mockReturnValueOnce({
      ...mockUseNexusFeedReturn,
      loading: true,
      articles: [],
    });
    
    const { getByTestId } = render(<NexusBytesFeed {...defaultProps} />);
    expect(getByTestId('skeleton-loader')).toBeTruthy();
  });

  it('shows empty state when no articles', () => {
    mockUseNexusFeed.mockReturnValueOnce({
      ...mockUseNexusFeedReturn,
      articles: [],
    });
    
    const { getByText } = render(<NexusBytesFeed {...defaultProps} />);
    expect(getByText('No articles available. Pull down to refresh.')).toBeTruthy();
  });

  it('shows offline banner when offline', () => {
    mockUseNetInfo.mockReturnValueOnce({ isConnected: false } as any);
    
    const { getByText } = render(<NexusBytesFeed {...defaultProps} />);
    expect(getByText('You are currently offline')).toBeTruthy();
  });
});
