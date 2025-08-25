import CallManager from './CallManager';

class GroupCallManager extends CallManager {
  constructor() {
    super();
    this.roomId = null;
    this.participants = new Map();
  }

  // Initialize a group call room
  async createRoom(roomId, userId) {
    this.roomId = roomId;
    this.participants.set(userId, {
      isHost: true,
      mediaState: { audio: true, video: true },
      stream: this.localStream
    });
    
    // Create a mesh connection for the host
    await this.createPeerConnection(`host-${userId}`);
    
    return roomId;
  }

  // Join an existing group call
  async joinRoom(roomId, userId) {
    this.roomId = roomId;
    this.participants.set(userId, {
      isHost: false,
      mediaState: { audio: true, video: true },
      stream: this.localStream
    });
    
    // Create a mesh connection to the host
    await this.createPeerConnection(`host-${userId}`);
    
    return roomId;
  }

  // Add a participant to the call
  async addParticipant(userId) {
    if (this.participants.has(userId)) return;
    
    this.participants.set(userId, {
      isHost: false,
      mediaState: { audio: true, video: true },
      stream: null
    });
    
    // Create a peer connection for the new participant
    await this.createPeerConnection(userId);
  }

  // Remove a participant from the call
  removeParticipant(userId) {
    this.participants.delete(userId);
    this.closePeerConnection(userId);
  }

  // Broadcast a message to all participants
  async broadcastMessage(message) {
    for (const [userId] of this.participants) {
      if (userId !== this.localUserId) {
        await this.sendMessage(userId, message);
      }
    }
  }

  // Update media state for a participant
  updateMediaState(userId, mediaState) {
    const participant = this.participants.get(userId);
    if (participant) {
      participant.mediaState = { ...participant.mediaState, ...mediaState };
      this.toggleAudio(participant.mediaState.audio);
      this.toggleVideo(participant.mediaState.video);
    }
  }

  // Clean up all resources
  async cleanup() {
    await super.cleanup();
    this.participants.clear();
    this.roomId = null;
  }
}

export default GroupCallManager;
