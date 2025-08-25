import { storage } from '../config/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { v4 as uuidv4 } from 'uuid';

// Media types
const MEDIA_TYPES = {
  IMAGE: 'image',
  VIDEO: 'video',
  FILE: 'file'
};

// Get file extension from URI
const getFileExtension = (uri) => {
  return uri.split('.').pop().toLowerCase();
};

// Get MIME type from file extension
const getMimeType = (extension) => {
  const types = {
    // Images
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    
    // Videos
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    mkv: 'video/x-matroska',
    
    // Documents
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    txt: 'text/plain',
  };
  
  return types[extension] || 'application/octet-stream';
};

// Get media type from file extension
const getMediaType = (extension) => {
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
  const videoExtensions = ['mp4', 'mov', 'avi', 'mkv'];
  
  if (imageExtensions.includes(extension)) {
    return MEDIA_TYPES.IMAGE;
  } else if (videoExtensions.includes(extension)) {
    return MEDIA_TYPES.VIDEO;
  } else {
    return MEDIA_TYPES.FILE;
  }
};

// Upload a file to Firebase Storage
const uploadFile = async (uri, path = 'uploads', onProgress) => {
  try {
    // Get file info
    const fileExtension = getFileExtension(uri);
    const mimeType = getMimeType(fileExtension);
    const mediaType = getMediaType(fileExtension);
    const fileName = `${path}/${uuidv4()}.${fileExtension}`;
    
    // Get file metadata
    const fileInfo = await FileSystem.getInfoAsync(uri);
    const fileSize = fileInfo.size;
    
    // Check file size (10MB limit for images, 100MB for videos)
    const maxSize = mediaType === MEDIA_TYPES.IMAGE ? 10 * 1024 * 1024 : 100 * 1024 * 1024;
    if (fileSize > maxSize) {
      throw new Error(`File is too large. Maximum size is ${maxSize / (1024 * 1024)}MB`);
    }
    
    // Create a reference to the file
    const storageRef = ref(storage, fileName);
    
    // Read the file as a blob
    const response = await fetch(uri);
    const blob = await response.blob();
    
    // Create upload task
    const uploadTask = uploadBytesResumable(storageRef, blob, { contentType: mimeType });
    
    // Return a promise that resolves with the download URL
    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          // Track upload progress
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          if (onProgress) onProgress(progress);
        },
        (error) => {
          console.error('Upload error:', error);
          reject(error);
        },
        async () => {
          try {
            // Get the download URL
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            
            resolve({
              url: downloadURL,
              name: fileName.split('/').pop(),
              type: mediaType,
              mimeType,
              size: fileSize,
              extension: fileExtension,
              path: fileName
            });
          } catch (error) {
            console.error('Error getting download URL:', error);
            reject(error);
          }
        }
      );
    });
  } catch (error) {
    console.error('Error in uploadFile:', error);
    throw error;
  }
};

// Pick an image from the device's media library
const pickImage = async (options = {}) => {
  try {
    // Request permissions
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission to access media library was denied');
    }
    
    // Launch image picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: options.allowsEditing || false,
      aspect: options.aspect || [4, 3],
      quality: options.quality || 0.8,
      base64: false,
      ...options
    });
    
    if (result.canceled) {
      return null;
    }
    
    return result.assets[0];
  } catch (error) {
    console.error('Error picking image:', error);
    throw error;
  }
};

// Take a photo with the device's camera
const takePhoto = async (options = {}) => {
  try {
    // Request permissions
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission to access camera was denied');
    }
    
    // Launch camera
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: options.allowsEditing || false,
      aspect: options.aspect || [4, 3],
      quality: options.quality || 0.8,
      base64: false,
      ...options
    });
    
    if (result.canceled) {
      return null;
    }
    
    return result.assets[0];
  } catch (error) {
    console.error('Error taking photo:', error);
    throw error;
  }
};

// Pick a video from the device's media library
const pickVideo = async (options = {}) => {
  try {
    // Request permissions
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission to access media library was denied');
    }
    
    // Launch video picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: options.allowsEditing || false,
      quality: options.quality || 1,
      ...options
    });
    
    if (result.canceled) {
      return null;
    }
    
    return result.assets[0];
  } catch (error) {
    console.error('Error picking video:', error);
    throw error;
  }
};

// Pick a document file
const pickDocument = async (options = {}) => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
      ...options
    });
    
    if (result.canceled) {
      return null;
    }
    
    return result.assets[0];
  } catch (error) {
    console.error('Error picking document:', error);
    throw error;
  }
};

// Get file info (size, type, etc.)
const getFileInfo = async (uri) => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    const extension = getFileExtension(uri);
    
    return {
      uri,
      name: uri.split('/').pop(),
      size: fileInfo.size,
      type: getMediaType(extension),
      mimeType: getMimeType(extension),
      extension
    };
  } catch (error) {
    console.error('Error getting file info:', error);
    throw error;
  }
};

export {
  MEDIA_TYPES,
  uploadFile,
  pickImage,
  takePhoto,
  pickVideo,
  pickDocument,
  getFileInfo,
  getMediaType,
  getMimeType,
  getFileExtension
};
