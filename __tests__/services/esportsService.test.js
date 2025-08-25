import { fetchEsportsFeed, getTrendingMatches, getGameNews, getLiveMatches } from '../../src/services/esports';
import * as rssService from '../../src/services/esports/rss';
import * as pandaScoreService from '../../src/services/esports/pandascore';
import * as firebaseService from '../../src/services/esports/firebaseService';

// Mock the dependencies
jest.mock('../../src/services/esports/rss');
jest.mock('../../src/services/esports/pandascore');
jest.mock('../../src/services/esports/firebaseService');

describe('Esports Service', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('fetchEsportsFeed', () => {
    it('should return cached data when available and not stale', async () => {
      const mockFeed = [{ id: '1', title: 'Test Feed' }];
      firebaseService.isCacheStale.mockResolvedValue({ isStale: false });
      firebaseService.getCachedFeedItems.mockResolvedValue(mockFeed);

      const result = await fetchEsportsFeed({ forceRefresh: false });
      
      expect(result).toEqual(mockFeed);
      expect(firebaseService.getCachedFeedItems).toHaveBeenCalled();
      expect(rssService.getLatestNews).not.toHaveBeenCalled();
    });

    it('should fetch fresh data when cache is stale', async () => {
      const mockNews = [{ id: '1', title: 'Fresh News' }];
      firebaseService.isCacheStale.mockResolvedValue({ isStale: true });
      rssService.getLatestNews.mockResolvedValue(mockNews);

      const result = await fetchEsportsFeed({ forceRefresh: false });
      
      expect(result).toEqual(mockNews);
      expect(rssService.getLatestNews).toHaveBeenCalled();
      expect(firebaseService.cacheFeedItems).toHaveBeenCalledWith(mockNews);
    });
  });

  describe('getTrendingMatches', () => {
    it('should return trending matches from PandaScore', async () => {
      const mockMatches = [{ id: '1', title: 'Match 1' }];
      pandaScoreService.getUpcomingMatches.mockResolvedValue(mockMatches);

      const result = await getTrendingMatches();
      
      expect(result).toEqual(mockMatches);
      expect(pandaScoreService.getUpcomingMatches).toHaveBeenCalled();
    });
  });

  describe('getGameNews', () => {
    it('should return filtered news for a specific game', async () => {
      const mockNews = [
        { id: '1', title: 'LOL News', game: 'lol' },
        { id: '2', title: 'DOTA News', game: 'dota' }
      ];
      rssService.getLatestNews.mockResolvedValue(mockNews);

      const result = await getGameNews('lol');
      
      expect(result).toEqual([{ id: '1', title: 'LOL News', game: 'lol' }]);
      expect(rssService.getLatestNews).toHaveBeenCalled();
    });
  });

  describe('getLiveMatches', () => {
    it('should return live matches from PandaScore', async () => {
      const mockMatches = [
        { id: '1', title: 'Live Match 1', isLive: true },
        { id: '2', title: 'Live Match 2', isLive: true }
      ];
      pandaScoreService.getLiveMatches.mockResolvedValue(mockMatches);

      const result = await getLiveMatches();
      
      expect(result).toEqual(mockMatches);
      expect(pandaScoreService.getLiveMatches).toHaveBeenCalled();
    });
  });
});
