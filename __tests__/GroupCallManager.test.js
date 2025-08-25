import GroupCallManager from '../src/utils/GroupCallManager';

describe('GroupCallManager', () => {
  let groupCallManager;
  const mockStream = { getTracks: () => [] };
  const mockPeerConnection = {
    addTrack: jest.fn(),
    createOffer: jest.fn(),
    createAnswer: jest.fn(),
    setLocalDescription: jest.fn(),
    setRemoteDescription: jest.fn(),
    addIceCandidate: jest.fn(),
    close: jest.fn(),
    getSenders: jest.fn(() => []),
  };

  beforeEach(() => {
    // Mock RTCPeerConnection
    global.RTCPeerConnection = jest.fn(() => mockPeerConnection);
    groupCallManager = new GroupCallManager();
    groupCallManager.localStream = mockStream;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createRoom', () => {
    it('should create a room and add host as participant', async () => {
      const roomId = 'test-room';
      const userId = 'user1';
      
      await groupCallManager.createRoom(roomId, userId);
      
      expect(groupCallManager.roomId).toBe(roomId);
      expect(groupCallManager.participants.has(userId)).toBe(true);
      expect(groupCallManager.participants.get(userId).isHost).toBe(true);
    });
  });

  describe('joinRoom', () => {
    it('should join an existing room as participant', async () => {
      const roomId = 'test-room';
      const userId = 'user2';
      
      await groupCallManager.joinRoom(roomId, userId);
      
      expect(groupCallManager.roomId).toBe(roomId);
      expect(groupCallManager.participants.has(userId)).toBe(true);
      expect(groupCallManager.participants.get(userId).isHost).toBe(false);
    });
  });

  describe('addParticipant', () => {
    it('should add a new participant', async () => {
      const userId = 'user3';
      
      await groupCallManager.addParticipant(userId);
      
      expect(groupCallManager.participants.has(userId)).toBe(true);
      expect(RTCPeerConnection).toHaveBeenCalled();
    });
  });

  describe('removeParticipant', () => {
    it('should remove a participant', async () => {
      const userId = 'user1';
      await groupCallManager.createRoom('test-room', userId);
      
      groupCallManager.removeParticipant(userId);
      
      expect(groupCallManager.participants.has(userId)).toBe(false);
      expect(mockPeerConnection.close).toHaveBeenCalled();
    });
  });

  describe('updateMediaState', () => {
    it('should update media state for a participant', async () => {
      const userId = 'user1';
      await groupCallManager.createRoom('test-room', userId);
      
      groupCallManager.updateMediaState(userId, { audio: false, video: false });
      
      const participant = groupCallManager.participants.get(userId);
      expect(participant.mediaState).toEqual({ audio: false, video: false });
    });
  });
});
