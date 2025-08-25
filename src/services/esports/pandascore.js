import { ESPortsGames, NebulaZoeItem } from './types';
import { API_KEYS } from '../../config/constants';
import { filterContentByKeywords, extractGameFromContent } from './utils';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { getCachedLiveMatches } from './firebaseService';

const PANDASCORE_BASE_URL = 'https://api.pandascore.co';
const API_KEY = API_KEYS?.PANDASCORE;

if (!API_KEY) {
  console.warn('PandaScore API key not found. Some features may be limited.');
}

// Helper function to fetch from PandaScore API
const fetchFromPandaScore = async (endpoint, params = {}) => {
  if (!API_KEY) return [];
  
  try {
    const queryParams = new URLSearchParams({
      ...params,
      token: API_KEY,
    });
    
    const response = await fetch(
      `${PANDASCORE_BASE_URL}${endpoint}?${queryParams}`
    );
    
    if (!response.ok) {
      throw new Error(`PandaScore API error: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error fetching from PandaScore (${endpoint}):`, error);
    throw error;
  }
};

const GAME_MAPPING = {
  'lol': ESportsGames.LEAGUE_OF_LEGENDS,
  'valorant': ESportsGames.VALORANT,
  'csgo': ESPortsGames.CSGO,
  'dota2': ESportsGames.DOTA2,
  'fortnite': ESportsGames.FORTNITE,
  'overwatch': ESportsGames.OVERWATCH,
  'apex': ESportsGames.APEX_LEGENDS,
  'wild-rift': ESportsGames.WILDRIFT,
};

const fetchFromPandaScore = async (endpoint, params = {}) => {
  try {
    const queryParams = new URLSearchParams({
      ...params,
      token: API_KEY,
      per_page: 20, // Limit to 20 items per request
    });

    const response = await fetch(
      `${PANDASCORE_BASE_URL}${endpoint}?${queryParams}`,
      {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`PandaScore API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching from PandaScore:', error);
    throw error;
  }
};

export const getUpcomingMatches = async (gameSlug = null) => {
  try {
    const params = {
      'filter[status]': 'not_started',
      'sort': 'scheduled_at',
      'page[size]': 10, // Limit to 10 upcoming matches
    };

    if (gameSlug) {
      params['filter[slug]'] = gameSlug;
    }

    const matches = await fetchFromPandaScore('/matches/upcoming', params);
    return matches.map(transformMatchToFeedItem);
  } catch (error) {
    console.error('Error getting upcoming matches:', error);
    return [];
  }
};

export const getRunningMatches = async () => {
  try {
    const matches = await fetchFromPandaScore('/matches/running', {
      'sort': 'scheduled_at',
      'page[size]': 5, // Limit to 5 running matches
    });
    return matches.map(transformMatchToFeedItem);
  } catch (error) {
    console.error('Error getting running matches:', error);
    return [];
  }
};

export const getRecentNews = async (gameSlug = null) => {
  try {
    const params = {
      'sort': '-published_at',
      'page[size]': 20,
    };

    if (gameSlug) {
      params['filter[slug]'] = gameSlug;
    }

    const news = await fetchFromPandaScore('/news', params);
    return news
      .filter(item => filterContentByKeywords(item.title + ' ' + item.description))
      .map(transformNewsToFeedItem);
  } catch (error) {
    console.error('Error getting recent news:', error);
    return [];
  }
};

export const getLiveMatches = async () => {
  try {
    const matches = await fetchFromPandaScore('/matches/running');
    
    return matches.map(match => {
      const team1 = match.opponents?.[0]?.opponent;
      const team2 = match.opponents?.[1]?.opponent;
      const game = match.videogame?.slug ? (GAME_MAPPING[match.videogame.slug] || 'Esports') : 'Esports';
      
      return {
        ...NebulaZoeItem,
        id: `match-${match.id}`,
        title: `${team1?.name || 'TBD'} vs ${team2?.name || 'TBD'}`,
        description: `${match.league?.name || 'Esports Match'} - ${match.serie?.name || 'Series'}`,
        image: match.league?.image_url || '',
        source: 'PandaScore',
        url: `https://pandascore.co/matches/${match.id}`,
        timestamp: match.begin_at || new Date().toISOString(),
        game,
        sourceType: 'match',
        metadata: {
          matchId: match.id,
          league: match.league ? {
            id: match.league.id,
            name: match.league.name,
            image_url: match.league.image_url,
            url: match.league.url,
            slug: match.league.slug,
          } : null,
          opponents: match.opponents?.map(opponent => ({
            id: opponent.opponent?.id,
            name: opponent.opponent?.name,
            image_url: opponent.opponent?.image_url,
            slug: opponent.opponent?.slug,
          })) || [],
          status: match.status,
          streams: match.streams_list || [],
          isLive: true,
          currentStreamUrl: match.streams_list?.[0]?.raw_url || null,
        },
      };
    });
  } catch (error) {
    console.error('Error fetching live matches:', error);
    return [];
  }
};

// Check for new live matches and return only the new ones
export const checkForNewLiveMatches = async () => {
  try {
    const currentLiveMatches = await getLiveMatches();
    const cachedMatches = await getCachedLiveMatches();
    
    // Find matches that are in currentLiveMatches but not in cachedMatches
    const newMatches = currentLiveMatches.filter(match => 
      !cachedMatches.some(cachedMatch => 
        cachedMatch.metadata?.matchId === match.metadata?.matchId
      )
    );
    
    return newMatches;
  } catch (error) {
    console.error('Error checking for new live matches:', error);
    return [];
  }
};

// Send a test notification (for development)
export const sendTestNotification = async () => {
  try {
    const matches = await getLiveMatches();
    if (matches.length > 0) {
      const match = matches[0];
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔥 Live Match Started!',
          body: `${match.title} in ${match.metadata.league?.name || 'Esports'}`,
          data: { 
            screen: 'NebulaZoe',
            params: { highlightMatchId: match.id },
          },
          sound: 'default',
        },
        trigger: null, // Send immediately
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error sending test notification:', error);
    return false;
  }
};

// Helper functions to transform API responses to NebulaZoeItem
const transformMatchToFeedItem = (match) => {
  const game = GAME_MAPPING[match.videogame.slug] || ESportsGames.OTHER;
  const team1 = match.opponents[0]?.opponent;
  const team2 = match.opponents[1]?.opponent;
  
  const title = `${team1?.name || 'TBD'} vs ${team2?.name || 'TBD'}`;
  const description = `${match.league?.name || ''} ${match.serie?.name || ''}`.trim();
  
  return {
    ...NebulaZoeItem,
    title,
    description,
    image: team1?.image_url || '',
    source: 'PandaScore',
    url: `https://pandascore.co/matches/${match.id}`,
    timestamp: match.scheduled_at || new Date().toISOString(),
    game,
    sourceType: 'match',
    metadata: {
      matchId: match.id,
      status: match.status,
      teams: [
        {
          id: team1?.id,
          name: team1?.name,
          image: team1?.image_url,
          score: match.results?.find(r => r.team_id === team1?.id)?.score,
        },
        {
          id: team2?.id,
          name: team2?.name,
          image: team2?.image_url,
          score: match.results?.find(r => r.team_id === team2?.id)?.score,
        },
      ],
      league: match.league?.name,
      serie: match.serie?.name,
      streams: match.streams_list || [],
    },
  };
};

const transformNewsToFeedItem = (newsItem) => ({
  ...NebulaZoeItem,
  title: newsItem.title,
  description: newsItem.description,
  image: newsItem.image?.url || '',
  source: 'PandaScore',
  url: newsItem.url,
  timestamp: newsItem.published_at || new Date().toISOString(),
  game: newsItem.game ? GAME_MAPPING[newsItem.game.slug] || ESportsGames.OTHER : ESPortsGames.OTHER,
  sourceType: 'article',
  metadata: {
    author: newsItem.author,
    categories: newsItem.categories || [],
  },
});

export default {
  getUpcomingMatches,
  getRecentNews,
  getLiveMatches,
  checkForNewLiveMatches,
  sendTestNotification,
};
