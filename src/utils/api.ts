import { Platform } from 'react-native';
import { ApiError } from '../types/nexusBytes';

// Helper function to handle API responses
const handleResponse = async (response: Response): Promise<any> => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error: ApiError = {
      code: errorData.code || `HTTP_${response.status}`,
      message: errorData.message || response.statusText,
      status: response.status,
      details: errorData.details,
    };
    throw error;
  }
  return response.json();
};

// Rate limiting utility
const createRateLimiter = (maxRequests: number, perSeconds: number) => {
  const queue: number[] = [];
  
  return async (): Promise<void> => {
    const now = Date.now();
    
    // Remove old timestamps outside our window
    while (queue.length > 0 && now - queue[0] > perSeconds * 1000) {
      queue.shift();
    }
    
    // If we've hit the rate limit, wait until we can make another request
    if (queue.length >= maxRequests) {
      const waitTime = queue[0] + perSeconds * 1000 - now;
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return createRateLimiter(maxRequests, perSeconds)();
    }
    
    // Add current timestamp to the queue
    queue.push(Date.now());
  };
};

// Global rate limiters
const rateLimiters = new Map<string, ReturnType<typeof createRateLimiter>>();

// Get or create a rate limiter for a specific endpoint
const getRateLimiter = (endpoint: string, maxRequests: number, perSeconds: number) => {
  const key = `${endpoint}:${maxRequests}/${perSeconds}s`;
  if (!rateLimiters.has(key)) {
    rateLimiters.set(key, createRateLimiter(maxRequests, perSeconds));
  }
  return rateLimiters.get(key)!;
};

// Main API request function
export const apiRequest = async <T = any>(
  url: string, 
  options: RequestInit = {},
  rateLimit: { max: number; perSeconds: number } = { max: 5, perSeconds: 1 }
): Promise<T> => {
  try {
    // Apply rate limiting
    const rateLimiter = getRateLimiter(url, rateLimit.max, rateLimit.perSeconds);
    await rateLimiter();
    
    // Add default headers
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    headers.set('Content-Type', 'application/json');
    
    // Add platform-specific headers if needed
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      headers.set('X-Platform', Platform.OS);
    }
    
    // Make the request
    const response = await fetch(url, {
      ...options,
      headers,
    });
    
    return handleResponse(response);
  } catch (error) {
    console.error(`API Request failed for ${url}:`, error);
    throw error;
  }
};

// GET request helper
export const get = <T = any>(
  url: string, 
  params: Record<string, any> = {},
  options: Omit<RequestInit, 'method'> = {}
): Promise<T> => {
  const queryString = new URLSearchParams(
    Object.entries(params)
      .filter(([_, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, String(value)])
  ).toString();
  
  const fullUrl = queryString ? `${url}?${queryString}` : url;
  return apiRequest<T>(fullUrl, { ...options, method: 'GET' });
};

// POST request helper
export const post = <T = any>(
  url: string, 
  data: any = {},
  options: Omit<RequestInit, 'method' | 'body'> = {}
): Promise<T> => {
  return apiRequest<T>(url, {
    ...options,
    method: 'POST',
    body: JSON.stringify(data),
  });
};

// PUT request helper
export const put = <T = any>(
  url: string, 
  data: any = {},
  options: Omit<RequestInit, 'method' | 'body'> = {}
): Promise<T> => {
  return apiRequest<T>(url, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

// DELETE request helper
export const del = <T = any>(
  url: string, 
  options: Omit<RequestInit, 'method'> = {}
): Promise<T> => {
  return apiRequest<T>(url, { ...options, method: 'DELETE' });
};

// Helper to create query parameters from an object
export const createQueryParams = (params: Record<string, any>): string => {
  return Object.entries(params)
    .filter(([_, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
};

// Helper to create URL with query parameters
export const createUrl = (baseUrl: string, params: Record<string, any> = {}): string => {
  const queryString = createQueryParams(params);
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
};

export default {
  get,
  post,
  put,
  del,
  createQueryParams,
  createUrl,
};
