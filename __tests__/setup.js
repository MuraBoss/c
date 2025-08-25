// Mock expo modules
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  dismissAllNotificationsAsync: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  removeNotificationSubscription: jest.fn(),
  setNotificationHandler: jest.fn(),
}));

// Mock WebRTC
global.RTCPeerConnection = jest.fn().mockImplementation(() => ({
  addTrack: jest.fn(),
  createOffer: jest.fn(),
  createAnswer: jest.fn(),
  setLocalDescription: jest.fn(),
  setRemoteDescription: jest.fn(),
  addIceCandidate: jest.fn(),
  close: jest.fn(),
  getSenders: jest.fn(() => []),
  getTransceivers: jest.fn(() => []),
  onicecandidate: null,
  ontrack: null,
  onconnectionstatechange: null,
  oniceconnectionstatechange: null,
  onsignalingstatechange: null,
}));

// Mock document for canvas operations
global.document = {
  createElement: jest.fn().mockImplementation((type) => {
    if (type === 'canvas') {
      return {
        getContext: () => ({
          drawImage: jest.fn(),
          getImageData: jest.fn(() => ({
            data: new Uint8ClampedArray(4 * 100 * 100) // 100x100 RGBA
          })),
          putImageData: jest.fn(),
        }),
        width: 100,
        height: 100,
      };
    } else if (type === 'video') {
      return {
        autoplay: true,
        srcObject: null,
        play: jest.fn(),
        pause: jest.fn(),
        readyState: 4, // HAVE_ENOUGH_DATA
        videoWidth: 640,
        videoHeight: 480,
      };
    }
    return {};
  }),
};

// Mock requestAnimationFrame
global.requestAnimationFrame = (callback) => {
  callback();
  return 1;
};

// Mock cancelAnimationFrame
global.cancelAnimationFrame = jest.fn();

// Mock MediaStream
global.MediaStream = jest.fn().mockImplementation(() => ({
  getTracks: () => [],
  getVideoTracks: () => [],
  getAudioTracks: () => [],
}));

// Mock MediaStreamTrack
global.MediaStreamTrack = jest.fn().mockImplementation(() => ({
  stop: jest.fn(),
  enabled: true,
  kind: 'video',
}));
