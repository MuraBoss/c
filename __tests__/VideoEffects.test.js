import VideoEffects, { FILTERS } from '../src/utils/VideoEffects';

describe('VideoEffects', () => {
  let videoEffects;
  let mockVideoTrack;
  let mockMediaStream;
  let mockDrawImage;
  let mockGetImageData;
  let mockPutImageData;
  
  beforeEach(() => {
    // Create a mock video track
    mockVideoTrack = {
      enabled: true,
      kind: 'video',
      id: 'mock-video-track',
      stop: jest.fn(),
    };
    
    // Create a mock media stream
    mockMediaStream = {
      getVideoTracks: () => [mockVideoTrack],
      getTracks: () => [mockVideoTrack],
    };
    
    // Mock canvas context methods
    mockDrawImage = jest.fn();
    mockGetImageData = jest.fn(() => ({
      data: new Uint8ClampedArray([100, 150, 200, 255, 50, 100, 150, 255])
    }));
    mockPutImageData = jest.fn();
    
    // Mock document.createElement for canvas
    global.document = {
      createElement: jest.fn((type) => {
        if (type === 'canvas') {
          return {
            getContext: () => ({
              drawImage: mockDrawImage,
              getImageData: mockGetImageData,
              putImageData: mockPutImageData,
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
    global.requestAnimationFrame = jest.fn((callback) => {
      callback();
      return 1;
    });
    
    videoEffects = new VideoEffects();
  });
  
  afterEach(() => {
    jest.clearAllMocks();
    if (videoEffects) {
      videoEffects.cleanup();
    }
  });
  
  describe('initialize', () => {
    it('should initialize with a video track', async () => {
      await videoEffects.initialize(mockVideoTrack);
      
      expect(videoEffects.videoTrack).toBe(mockVideoTrack);
      expect(videoEffects.mediaStream).toBeDefined();
      expect(videoEffects.canvas).toBeDefined();
      expect(videoEffects.ctx).toBeDefined();
      expect(videoEffects.video).toBeDefined();
    });
  });
  
  describe('filters', () => {
    beforeEach(async () => {
      await videoEffects.initialize(mockVideoTrack);
    });
    
    it('should apply grayscale filter', () => {
      videoEffects.setFilter(FILTERS.GRAYSCALE);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
    
    it('should apply sepia filter', () => {
      videoEffects.setFilter(FILTERS.SEPIA);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
    
    it('should apply invert filter', () => {
      videoEffects.setFilter(FILTERS.INVERT);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
    
    it('should apply vintage filter', () => {
      videoEffects.setFilter(FILTERS.VINTAGE);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
    
    it('should apply warm filter', () => {
      videoEffects.setFilter(FILTERS.WARM);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
    
    it('should apply cool filter', () => {
      videoEffects.setFilter(FILTERS.COOL);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
    
    it('should apply brightness adjustment', () => {
      videoEffects.setFilter(FILTERS.BRIGHTNESS);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
    
    it('should apply contrast adjustment', () => {
      videoEffects.setFilter(FILTERS.CONTRAST);
      videoEffects.processFrame();
      
      expect(mockGetImageData).toHaveBeenCalled();
      expect(mockPutImageData).toHaveBeenCalled();
    });
  });
  
  describe('setFilter', () => {
    it('should set the current filter', () => {
      videoEffects.setFilter(FILTERS.GRAYSCALE);
      expect(videoEffects.currentFilter).toBe(FILTERS.GRAYSCALE);
      expect(videoEffects.effectsEnabled).toBe(true);
      
      videoEffects.setFilter(FILTERS.NONE);
      expect(videoEffects.currentFilter).toBe(FILTERS.NONE);
      expect(videoEffects.effectsEnabled).toBe(false);
    });
    
    it('should not set invalid filter', () => {
      const originalFilter = videoEffects.currentFilter;
      videoEffects.setFilter('invalid-filter');
      
      expect(videoEffects.currentFilter).toBe(originalFilter);
    });
  });
  
  describe('setEffectsEnabled', () => {
    it('should enable/disable effects', () => {
      videoEffects.setEffectsEnabled(true);
      expect(videoEffects.effectsEnabled).toBe(true);
      
      videoEffects.setEffectsEnabled(false);
      expect(videoEffects.effectsEnabled).toBe(false);
    });
    
    it('should not enable effects if no filter is set', () => {
      videoEffects.setFilter(FILTERS.NONE);
      videoEffects.setEffectsEnabled(true);
      
      expect(videoEffects.effectsEnabled).toBe(false);
    });
  });
  
  describe('cleanup', () => {
    it('should clean up resources', () => {
      videoEffects.cleanup();
      
      expect(videoEffects.videoTrack).toBeNull();
      expect(videoEffects.mediaStream).toBeNull();
      expect(videoEffects.canvas).toBeNull();
      expect(videoEffects.ctx).toBeNull();
      expect(videoEffects.video).toBeNull();
    });
  });
});
