import { addXP, getUserXPData, initUserXPData, getLevelProgress } from '../../src/services/xpService';
import { getLevelProgress as getLevelProgressUtil } from '../../src/utils/xpUtils';

// Mock Firestore
jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  increment: jest.fn((x) => x),
  serverTimestamp: jest.fn(() => 'timestamp'),
  writeBatch: jest.fn(() => ({
    update: jest.fn(),
    set: jest.fn(),
    commit: jest.fn(() => Promise.resolve())
  })),
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  getDocs: jest.fn()
}));

describe('XP Service', () => {
  const mockUserId = 'test-user-123';
  const mockUserData = {
    xp: 50,
    level: 1,
    xpToNextLevel: 100,
    totalXPEarned: 50,
    lastUpdated: new Date()
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initUserXPData', () => {
    it('should initialize user data if not exists', async () => {
      const { getDoc, setDoc } = require('firebase/firestore');
      getDoc.mockResolvedValueOnce({ exists: () => false });
      
      await initUserXPData(mockUserId);
      
      expect(setDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          xp: 0,
          level: 1,
          xpToNextLevel: expect.any(Number),
          totalXPEarned: 0,
          dailyStreak: 0
        }),
        { merge: true }
      );
    });
  });

  describe('addXP', () => {
    it('should add XP and level up when enough XP is gained', async () => {
      const { getDoc, updateDoc } = require('firebase/firestore');
      
      // Mock initial user data
      getDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          xp: 90,
          level: 1,
          xpToNextLevel: 100,
          totalXPEarned: 90
        })
      });

      // Add 20 XP to trigger level up
      const result = await addXP(mockUserId, 'CHAT_MESSAGE');
      
      expect(result).toEqual({
        xp: 110,
        level: 2,
        leveledUp: true,
        xpToNextLevel: expect.any(Number)
      });
      
      expect(updateDoc).toHaveBeenCalled();
    });
  });

  describe('getLevelProgress', () => {
    it('should calculate level progress correctly', () => {
      // Test level 1 with 50 XP (out of 100 needed for level 2)
      const result = getLevelProgressUtil(50);
      expect(result).toEqual({
        level: 1,
        xpToNextLevel: 100,
        xpForCurrentLevel: 0,
        xpNeededForNextLevel: 100,
        xpInCurrentLevel: 50,
        progress: 50
      });

      // Test level 2 with 150 XP (out of 300 needed for level 3)
      const result2 = getLevelProgressUtil(150);
      expect(result2.level).toBe(2);
      expect(result2.progress).toBeGreaterThan(0);
      expect(result2.progress).toBeLessThanOrEqual(100);
    });
  });

  describe('getUserXPData', () => {
    it('should return user XP data', async () => {
      const { getDoc } = require('firebase/firestore');
      getDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          xp: 150,
          level: 2,
          xpToNextLevel: 300,
          totalXPEarned: 150,
          lastUpdated: '2023-01-01T00:00:00Z'
        })
      });

      const result = await getUserXPData(mockUserId);
      expect(result).toEqual({
        xp: 150,
        level: 2,
        xpToNextLevel: 300,
        totalXPEarned: 150,
        lastUpdated: expect.any(Date)
      });
    });
  });
});
