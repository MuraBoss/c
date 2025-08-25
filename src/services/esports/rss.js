import { ESportsGames, NebulaZoeItem } from './types';
import { filterContentByKeywords } from './utils';

const RSS_FEEDS = {
  DEXERTO: 'https://www.dexerto.com/esports/feed',
  ESPORTS_INSIDER: 'https://www.esportsinsider.com/feed/',
  ESPN_ESPORTS: 'https://www.espn.com/espn/rss/esports/news',};

const GAME_KEYWORDS = {
  [ESportsGames.LEAGUE_OF_LEGENDS]: ['league of legends', 'lol', 'lcs', 'lec', 'lpl', 'lck'],
  [ESPortsGames.VALORANT]: ['valorant', 'vct'],
  [ESPortsGames.CSGO]: ['cs:go', 'csgo', 'counter-strike'],
  [ESPortsGames.DOTA2]: ['dota 2', 'dota2', 'the international', 'ti'],
  [ESPortsGames.FORTNITE]: ['fortnite', 'fortnite champion series'],
  [ESPortsGames.OVERWATCH]: ['overwatch', 'overwatch league', 'owl'],
  [ESPortsGames.APEX_LEGENDS]: ['apex legends', 'algs'],
  [ESPortsGames.WILDRIFT]: ['wild rift', 'wr', 'wildrift'],};

const parseRSSFeed = async (feedUrl, source) => {
  try {
    // In a real app, you would use an RSS parser library like rss-parser
    // This is a simplified version that would need to be adapted to the actual RSS format
    const response = await fetch(feedUrl);
    const xmlText = await response.text();
    
    // Parse XML to JSON (simplified example)
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
    const items = xmlDoc.querySelectorAll('item');
    
    return Array.from(items)
      .map(item => {
        const title = item.querySelector('title')?.textContent || '';
        const description = item.querySelector('description')?.textContent || '';
        const link = item.querySelector('link')?.textContent || '';
        const pubDate = item.querySelector('pubDate')?.textContent || new Date().toISOString();
        const image = item.querySelector('enclosure')?.getAttribute('url') || '';
        
        // Try to extract game from title/description
        let game = ESportsGames.OTHER;
        for (const [gameName, keywords] of Object.entries(GAME_KEYWORDS)) {
          const regex = new RegExp(keywords.join('|'), 'i');
          if (regex.test(`${title} ${description}`)) {
            game = gameName;
            break;
          }
        }
        
        return {
          ...NebulaZoeItem,
          title,
          description: description.replace(/<[^>]*>?/gm, ''), // Strip HTML tags
          image,
          source,
          url: link,
          timestamp: new Date(pubDate).toISOString(),
          game,
          sourceType: 'article',
        };
      })
      .filter(item => filterContentByKeywords(`${item.title} ${item.description}`));
  } catch (error) {
    console.error(`Error parsing RSS feed (${source}):`, error);
    return [];
  }
};

export const fetchAllRSSFeeds = async () => {
  try {
    const feedPromises = Object.entries(RSS_FEEDS).map(([source, url]) => 
      parseRSSFeed(url, source)
    );
    
    const results = await Promise.all(feedPromises);
    return results.flat();
  } catch (error) {
    console.error('Error fetching RSS feeds:', error);
    return [];
  }
};

export const getLatestNews = async (limit = 20) => {
  try {
    const rssItems = await fetchAllRSSFeeds();
    return rssItems
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
  } catch (error) {
    console.error('Error getting latest news:', error);
    return [];
  }
};

export default {
  getLatestNews,
  fetchAllRSSFeeds,
};
