// Nebula Zoe data types and interfaces

export const ESportsGames = {
  LEAGUE_OF_LEGENDS: 'League of Legends',
  VALORANT: 'Valorant',
  CSGO: 'CS:GO',
  DOTA2: 'Dota 2',
  FORTNITE: 'Fortnite',
  OVERWATCH: 'Overwatch',
  APEX_LEGENDS: 'Apex Legends',
  WILDRIFT: 'Wild Rift',
  OTHER: 'Other',};

export const FeedSource = {
  PANDASCORE: 'PandaScore',
  DEXERTO: 'Dexerto',
  ESPORTS_INSIDER: 'Esports Insider',
  ESPN: 'ESPN Esports',};

export const NebulaZoeItem = {
  title: '',
  description: '',
  image: '',
  source: '',
  url: '',
  timestamp: new Date().toISOString(),
  game: '',
  sourceType: '', // 'match' | 'article'
  metadata: {}, // Additional data like match details, teams, etc.};

// Match-specific types for PandaScore
export const MatchStatus = {
  RUNNING: 'running',
  NOT_STARTED: 'not_started',
  FINISHED: 'finished',};

export const Team = {
  id: 0,
  name: '',
  image_url: '',
  acronym: '',};

export const Match = {
  id: 0,
  name: '',
  scheduled_at: '',
  status: '',
  league: { name: '' },
  serie: { name: '' },
  opponents: [
    { opponent: Team },
    { opponent: Team },
  ],
  results: [
    { score: 0, team_id: 0 },
    { score: 0, team_id: 1 },
  ],
  games: [
    {
      id: 0,
      status: '',
      number: 0,
      position: 0,
      winner: { id: 0 },
      opponents: [
        { opponent: Team },
        { opponent: Team },
      ],
    },
  ],
  streams_list: [
    {
      embed_url: '',
      language: '',
      main: false,
      official: false,
      raw_url: '',
    },
  ],
};
