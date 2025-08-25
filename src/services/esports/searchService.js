import { searchMatches, searchTeams, searchPlayers } from './pandascore';
import { searchArticles } from './firebaseService';

export const searchEsportsContent = async (query, options = {}) => {
  try {
    const {
      includeMatches = true,
      includeTeams = true,
      includePlayers = true,
      includeArticles = true,
      limit = 10,
    } = options;

    const results = [];
    
    if (includeMatches) {
      const matches = await searchMatches(query, { limit });
      results.push(...matches.map(match => ({
        ...match,
        type: 'match',
        title: `${match.opponents[0]?.name || 'TBD'} vs ${match.opponents[1]?.name || 'TBD'}`,
        subtitle: match.league?.name || 'Match',
      })));
    }

    if (includeTeams) {
      const teams = await searchTeams(query, { limit });
      results.push(...teams.map(team => ({
        ...team,
        type: 'team',
        title: team.name,
        subtitle: team.league?.name || 'Team',
      })));
    }

    if (includePlayers) {
      const players = await searchPlayers(query, { limit });
      results.push(...players.map(player => ({
        ...player,
        type: 'player',
        title: player.name,
        subtitle: player.team?.name || 'Player',
      })));
    }

    if (includeArticles) {
      const articles = await searchArticles(query, { limit });
      results.push(...articles.map(article => ({
        ...article,
        type: 'article',
        title: article.title,
        subtitle: article.source || 'Article',
      })));
    }

    // Sort by relevance (simple implementation - could be enhanced)
    const queryLower = query.toLowerCase();
    results.sort((a, b) => {
      const aTitleMatch = a.title.toLowerCase().includes(queryLower);
      const bTitleMatch = b.title.toLowerCase().includes(queryLower);
      
      if (aTitleMatch && !bTitleMatch) return -1;
      if (!aTitleMatch && bTitleMatch) return 1;
      
      // If both have title matches or neither, sort by type
      const typeOrder = { match: 1, team: 2, player: 3, article: 4 };
      return typeOrder[a.type] - typeOrder[b.type];
    });

    return results.slice(0, limit);
  } catch (error) {
    console.error('Error searching esports content:', error);
    throw error;
  }
};

export const searchInCategory = async (type, query, options = {}) => {
  try {
    const { limit = 20 } = options;
    
    switch (type) {
      case 'matches':
        return await searchMatches(query, { limit });
      case 'teams':
        return await searchTeams(query, { limit });
      case 'players':
        return await searchPlayers(query, { limit });
      case 'articles':
        return await searchArticles(query, { limit });
      default:
        throw new Error(`Unsupported search category: ${type}`);
    }
  } catch (error) {
    console.error(`Error searching ${type}:`, error);
    throw error;
  }
};
