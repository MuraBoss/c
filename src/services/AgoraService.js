import { createClient, createMicrophoneAndCameraTracks } from 'agora-rtc-react';

// Initialize Agora client
const appId = 'YOUR_AGORA_APP_ID'; // Replace with your actual App ID
const token = 'YOUR_TEMP_TOKEN'; // This should be generated server-side in production

// Create Agora client
const config = { 
  mode: 'rtc', 
  codec: 'vp8',
};

export const useClient = createClient(config);
export const useMicrophoneAndCameraTracks = createMicrophoneAndCameraTracks();

export const AgoraService = {
  // Initialize Agora client with token and channel
  async joinChannel(channelName, uid) {
    const client = useClient();
    try {
      await client.join(appId, channelName, token, uid);
      console.log('Successfully joined channel:', channelName);
      return client;
    } catch (error) {
      console.error('Failed to join channel:', error);
      throw error;
    }
  },

  // Leave the current channel
  async leaveChannel(client) {
    try {
      client.leave();
      console.log('Left the channel');
    } catch (error) {
      console.error('Error leaving channel:', error);
      throw error;
    }
  },

  // Publish local tracks
  async publishTracks(client, tracks) {
    try {
      await client.publish(tracks);
      console.log('Published tracks successfully');
    } catch (error) {
      console.error('Failed to publish tracks:', error);
      throw error;
    }
  },

  // Unpublish local tracks
  async unpublishTracks(tracks) {
    try {
      if (tracks) {
        tracks.stop();
        tracks.close();
      }
    } catch (error) {
      console.error('Error unpublishing tracks:', error);
      throw error;
    }
  },

  // Handle remote users
  setupRemoteUsers(client, onUserPublished, onUserUnpublished) {
    client.on('user-published', async (user, mediaType) => {
      await client.subscribe(user, mediaType);
      console.log('User published:', user.uid, mediaType);
      if (onUserPublished) onUserPublished(user, mediaType);
    });

    client.on('user-unpublished', (user, mediaType) => {
      console.log('User unpublished:', user.uid, mediaType);
      if (onUserUnpublished) onUserUnpublished(user, mediaType);
    });
  }
};

export default AgoraService;
