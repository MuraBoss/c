import { Camera } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';

export const FILTERS = {
  NONE: 'none',
  GRAYSCALE: 'grayscale',
  SEPIA: 'sepia',
  INVERT: 'invert',
  VINTAGE: 'vintage',
  WARM: 'warm',
  COOL: 'cool',
  BRIGHTNESS: 'brightness',
  CONTRAST: 'contrast',
};

class VideoEffects {
  constructor() {
    this.filters = new Map();
    this.currentFilter = FILTERS.NONE;
    this.effectsEnabled = false;
    this.videoTrack = null;
    this.mediaStream = null;
    this.animationFrameId = null;
    this.canvas = null;
    this.ctx = null;
  }

  // Initialize with video track
  async initialize(videoTrack) {
    this.videoTrack = videoTrack;
    this.mediaStream = new MediaStream([videoTrack]);
    
    // Create offscreen canvas for processing
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    
    // Set up video element
    this.video = document.createElement('video');
    this.video.srcObject = this.mediaStream;
    this.video.autoplay = true;
    
    // Start processing frames
    this.processFrame();
  }

  // Apply filter to video frames
  async processFrame() {
    if (!this.effectsEnabled || this.currentFilter === FILTERS.NONE) {
      this.animationFrameId = requestAnimationFrame(() => this.processFrame());
      return;
    }

    try {
      if (this.video.readyState >= 2) { // HAVE_CURRENT_DATA
        this.canvas.width = this.video.videoWidth || 640;
        this.canvas.height = this.video.videoHeight || 480;
        
        // Draw video frame to canvas
        this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
        
        // Apply selected filter
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        this.applyFilter(imageData.data, this.currentFilter);
        this.ctx.putImageData(imageData, 0, 0);
      }
    } catch (error) {
      console.error('Error processing video frame:', error);
    }
    
    this.animationFrameId = requestAnimationFrame(() => this.processFrame());
  }

  // Apply filter to image data
  applyFilter(pixels, filterType) {
    switch (filterType) {
      case FILTERS.GRAYSCALE:
        this.applyGrayscale(pixels);
        break;
      case FILTERS.SEPIA:
        this.applySepia(pixels);
        break;
      case FILTERS.INVERT:
        this.applyInvert(pixels);
        break;
      case FILTERS.VINTAGE:
        this.applyVintage(pixels);
        break;
      case FILTERS.WARM:
        this.applyWarm(pixels);
        break;
      case FILTERS.COOL:
        this.applyCool(pixels);
        break;
      case FILTERS.BRIGHTNESS:
        this.applyBrightness(pixels, 1.2);
        break;
      case FILTERS.CONTRAST:
        this.applyContrast(pixels, 1.2);
        break;
      default:
        break;
    }
  }

  // Apply grayscale filter
  applyGrayscale(pixels) {
    for (let i = 0; i < pixels.length; i += 4) {
      const avg = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      pixels[i] = avg;     // R
      pixels[i + 1] = avg; // G
      pixels[i + 2] = avg; // B
    }
  }

  // Apply sepia filter
  applySepia(pixels) {
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      
      pixels[i] = Math.min(255, (r * 0.393) + (g * 0.769) + (b * 0.189));
      pixels[i + 1] = Math.min(255, (r * 0.349) + (g * 0.686) + (b * 0.168));
      pixels[i + 2] = Math.min(255, (r * 0.272) + (g * 0.534) + (b * 0.131));
    }
  }

  // Apply invert filter
  applyInvert(pixels) {
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 255 - pixels[i];         // R
      pixels[i + 1] = 255 - pixels[i + 1]; // G
      pixels[i + 2] = 255 - pixels[i + 2]; // B
    }
  }

  // Apply vintage filter
  applyVintage(pixels) {
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      
      pixels[i] = (r * 0.393) + (g * 0.769) + (b * 0.189);
      pixels[i + 1] = (r * 0.349) + (g * 0.686) + (b * 0.168);
      pixels[i + 2] = (r * 0.272) + (g * 0.534) + (b * 0.131);
      
      // Add some contrast
      pixels[i] = (pixels[i] * 1.2) - 20;
      pixels[i + 1] = (pixels[i + 1] * 1.2) - 20;
      pixels[i + 2] = (pixels[i + 2] * 1.2) - 20;
    }
  }

  // Apply warm filter
  applyWarm(pixels) {
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = pixels[i] * 1.2;         // Increase red
      pixels[i + 1] = pixels[i + 1] * 1.1; // Slight increase in green
      // Blue remains the same or slightly reduced
    }
  }

  // Apply cool filter
  applyCool(pixels) {
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i + 2] = pixels[i + 2] * 1.2; // Increase blue
      // Red and green remain the same or slightly reduced
      pixels[i] = pixels[i] * 0.9;
    }
  }

  // Apply brightness adjustment
  applyBrightness(pixels, value) {
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = Math.min(255, pixels[i] * value);
      pixels[i + 1] = Math.min(255, pixels[i + 1] * value);
      pixels[i + 2] = Math.min(255, pixels[i + 2] * value);
    }
  }

  // Apply contrast adjustment
  applyContrast(pixels, value) {
    const factor = (259 * (value + 255)) / (255 * (259 - value));
    
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = Math.max(0, Math.min(255, factor * (pixels[i] - 128) + 128));
      pixels[i + 1] = Math.max(0, Math.min(255, factor * (pixels[i + 1] - 128) + 128));
      pixels[i + 2] = Math.max(0, Math.min(255, factor * (pixels[i + 2] - 128) + 128));
    }
  }

  // Set the current filter
  setFilter(filterType) {
    if (Object.values(FILTERS).includes(filterType)) {
      this.currentFilter = filterType;
      this.effectsEnabled = filterType !== FILTERS.NONE;
      return true;
    }
    return false;
  }

  // Enable/disable effects
  setEffectsEnabled(enabled) {
    this.effectsEnabled = enabled && this.currentFilter !== FILTERS.NONE;
  }

  // Clean up resources
  cleanup() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    
    if (this.video) {
      this.video.pause();
      this.video.srcObject = null;
      this.video = null;
    }
    
    this.canvas = null;
    this.ctx = null;
    this.videoTrack = null;
    this.mediaStream = null;
  }
}

export default VideoEffects;
