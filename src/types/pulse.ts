/**
 * Type definitions for the Pulse Feed feature
 */

export interface PulsePost {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  timestamp: string;
  likes: number;
  comments: number;
  shares: number;
  isLiked: boolean;
  hashtags: string[];
  mentions: string[];
  // Additional metadata can be added here
  metadata?: {
    location?: string;
    deviceInfo?: string;
    postType?: 'text' | 'image' | 'video' | 'poll';
    mediaUrls?: string[];
    pollOptions?: {
      id: string;
      text: string;
      votes: number;
    }[];
  };
}

export interface PulseFeedState {
  posts: PulsePost[];
  loading: boolean;
  refreshing: boolean;
  hasMore: boolean;
  page: number;
  error: string | null;
  lastVisible: any; // Firestore document snapshot or similar
}

export interface PulseFeedActions {
  loadPosts: (refresh?: boolean) => Promise<void>;
  addPost: (text: string) => Promise<void>;
  likePost: (postId: string) => Promise<void>;
  unlikePost: (postId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  reportPost: (postId: string, reason: string) => Promise<void>;
  sharePost: (postId: string) => Promise<void>;
  refreshFeed: () => Promise<void>;
  loadMorePosts: () => Promise<void>;
}

export interface PulseFeedHook extends PulseFeedState, PulseFeedActions {
  // Additional derived state or methods can be added here
  canLoadMore: boolean;
  isPosting: boolean;
  isDeleting: boolean;
  isLiking: boolean;
  isSharing: boolean;
}
