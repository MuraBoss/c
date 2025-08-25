class CallManager {
  constructor() {
    this.peerConnections = {};
    this.localStream = null;
    this.remoteStreams = {};
    this.configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { 
          urls: 'turn:your-turn-server.com:3478',
          username: 'username',
          credential: 'credential'
        }
      ],
      iceCandidatePoolSize: 10,
    };
    this.onRemoteStreamAdded = null;
    this.onIceCandidate = null;
    this.onConnectionStateChange = null;
    this.onSignalingStateChange = null;
    this.onIceConnectionStateChange = null;
  }

  // Initialize local media stream (audio/video)
  async getLocalStream(constraints) {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      return this.localStream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  // Create a new RTCPeerConnection
  createPeerConnection(peerId) {
    if (this.peerConnections[peerId]) {
      return this.peerConnections[peerId];
    }

    const peerConnection = new RTCPeerConnection(this.configuration);
    this.peerConnections[peerId] = peerConnection;

    // Add local tracks to the connection
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        if (peerConnection.addTrack) {
          peerConnection.addTrack(track, this.localStream);
        }
      });
    }

    // Handle remote tracks
    peerConnection.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        this.remoteStreams[peerId] = remoteStream;
        this.onRemoteStreamAdded?.(peerId, remoteStream);
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.onIceCandidate?.({
          type: 'ice-candidate',
          candidate: event.candidate,
          peerId
        });
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      this.onConnectionStateChange?.(peerId, peerConnection.connectionState);
    };

    // Handle signaling state changes
    peerConnection.onsignalingstatechange = () => {
      this.onSignalingStateChange?.(peerId, peerConnection.signalingState);
    };

    // Handle ICE connection state changes
    peerConnection.oniceconnectionstatechange = () => {
      this.onIceConnectionStateChange?.(peerId, peerConnection.iceConnectionState);
      
      // Handle failed or disconnected states
      if (['disconnected', 'failed', 'closed'].includes(peerConnection.iceConnectionState)) {
        this.closePeerConnection(peerId);
      }
    };

    return peerConnection;
  }

  // Create and send an offer
  async createOffer(peerId) {
    const peerConnection = this.peerConnections[peerId] || this.createPeerConnection(peerId);
    try {
      const offer = await peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
        voiceActivityDetection: true
      });
      await peerConnection.setLocalDescription(offer);
      return offer;
    } catch (error) {
      console.error('Error creating offer:', error);
      throw error;
    }
  }

  // Create and send an answer
  async createAnswer(peerId, offer) {
    const peerConnection = this.peerConnections[peerId] || this.createPeerConnection(peerId);
    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      return answer;
    } catch (error) {
      console.error('Error creating answer:', error);
      throw error;
    }
  }

  // Handle remote answer
  async handleAnswer(peerId, answer) {
    const peerConnection = this.peerConnections[peerId];
    if (!peerConnection) {
      throw new Error('No peer connection found');
    }
    await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  }

  // Handle ICE candidates
  async addIceCandidate(peerId, candidate) {
    const peerConnection = this.peerConnections[peerId];
    if (!peerConnection) {
      console.warn('No peer connection found for ICE candidate');
      return;
    }
    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('Error adding ICE candidate:', error);
    }
  }

  // Toggle audio track
  toggleAudio(enabled) {
    if (!this.localStream) return;
    this.localStream.getAudioTracks().forEach(track => {
      track.enabled = enabled;
    });
  }

  // Toggle video track
  toggleVideo(enabled) {
    if (!this.localStream) return;
    this.localStream.getVideoTracks().forEach(track => {
      track.enabled = enabled;
    });
  }

  // Replace tracks (e.g., when switching camera)
  replaceTracks(newStream) {
    if (!this.localStream) return;
    
    // Stop old tracks
    this.localStream.getTracks().forEach(track => track.stop());
    
    // Update local stream
    this.localStream = newStream;
    
    // Replace tracks in all peer connections
    Object.values(this.peerConnections).forEach(peerConnection => {
      const senders = peerConnection.getSenders();
      senders.forEach(sender => {
        if (!sender.track) return;
        
        const newTrack = newStream.getTracks().find(
          track => track.kind === sender.track.kind
        );
        
        if (newTrack) {
          sender.replaceTrack(newTrack);
        }
      });
    });
  }

  // Clean up a peer connection
  closePeerConnection(peerId) {
    const peerConnection = this.peerConnections[peerId];
    if (peerConnection) {
      // Remove all event listeners
      peerConnection.ontrack = null;
      peerConnection.onicecandidate = null;
      peerConnection.onconnectionstatechange = null;
      peerConnection.onsignalingstatechange = null;
      peerConnection.oniceconnectionstatechange = null;
      
      // Close all transceivers
      if (peerConnection.getTransceivers) {
        peerConnection.getTransceivers().forEach(transceiver => {
          if (transceiver.stop) transceiver.stop();
        });
      }
      
      // Close the connection
      peerConnection.close();
      delete this.peerConnections[peerId];
      delete this.remoteStreams[peerId];
    }
  }

  // Clean up all resources
  cleanup() {
    // Close all peer connections
    Object.keys(this.peerConnections).forEach(peerId => {
      this.closePeerConnection(peerId);
    });
    
    // Stop all local tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    
    // Reset state
    this.peerConnections = {};
    this.remoteStreams = {};
  }

  // Get connection stats
  async getStats(peerId) {
    const peerConnection = this.peerConnections[peerId];
    if (!peerConnection) return null;
    
    try {
      return await peerConnection.getStats();
    } catch (error) {
      console.error('Error getting stats:', error);
      return null;
    }
  }
}

export default CallManager;
