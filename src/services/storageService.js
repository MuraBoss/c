import { storage } from '../config/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { v4 as uuidv4 } from 'uuid';

// Maximum file size in bytes (10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed file types
const ALLOWED_TYPES = {
  'image/jpeg': 'images',
  'image/png': 'images',
  'image/gif': 'images',
  'application/pdf': 'documents',
  'application/msword': 'documents',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'documents',
};

/**
 * Compress and resize image if needed
 * @param {string} uri - Local file URI
 * @returns {Promise<string>} Compressed image URI
 */
const processImage = async (uri) => {
  try {
    // Get image info
    const fileInfo = await FileSystem.getInfoAsync(uri);
    
    // Skip if file is small enough (less than 2MB)
    if (fileInfo.size < 2 * 1024 * 1024) {
      return uri;
    }

    // Compress and resize image
    const manipResult = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1200 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
    );
    
    return manipResult.uri;
  } catch (error) {
    console.error('Error processing image:', error);
    return uri; // Return original if processing fails
  }
};

/**
 * Upload a file to Firebase Storage
 * @param {string} uri - Local file URI
 * @param {string} chatId - ID of the chat
 * @param {string} userId - ID of the user uploading the file
 * @param {function} onProgress - Progress callback (0-100)
 * @returns {Promise<{url: string, type: string, name: string, size: number}>} File metadata
 */
export const uploadFile = async (uri, chatId, userId, onProgress = () => {}) => {
  try {
    // Get file info
    const fileInfo = await FileSystem.getInfoAsync(uri);
    
    // Check file size
    if (fileInfo.size > MAX_FILE_SIZE) {
      throw new Error('File size exceeds 10MB limit');
    }

    // Get MIME type
    const mimeType = await getMimeType(uri);
    
    // Check if file type is allowed
    const fileType = ALLOWED_TYPES[mimeType];
    if (!fileType) {
      throw new Error('File type not supported');
    }

    // Process image if it's an image
    let processedUri = uri;
    if (fileType === 'images') {
      processedUri = await processImage(uri);
    }

    // Generate unique filename
    const fileExt = uri.split('.').pop();
    const fileName = `${uuidv4()}.${fileExt}`;
    const storagePath = `chats/${chatId}/${fileType}/${userId}/${fileName}`;
    
    // Create file reference
    const storageRef = ref(storage, storagePath);
    
    // Convert file to blob
    const response = await fetch(processedUri);
    const blob = await response.blob();
    
    // Upload file
    const uploadTask = uploadBytesResumable(storageRef, blob, {
      contentType: mimeType,
      customMetadata: {
        originalName: fileName,
        uploadedBy: userId,
        chatId,
      },
    });

    // Set up progress tracking
    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          onProgress(progress);
        },
        (error) => {
          console.error('Upload error:', error);
          reject(error);
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve({
              url: downloadURL,
              type: fileType === 'images' ? 'image' : 'file',
              name: fileName,
              size: uploadTask.snapshot.bytesTransferred,
              mimeType,
            });
          } catch (error) {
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

/**
 * Get MIME type from file URI
 * @param {string} uri - File URI
 * @returns {Promise<string>} MIME type
 */
const getMimeType = async (uri) => {
  // Get file extension
  const fileExt = uri.split('.').pop().toLowerCase();
  
  // Map common extensions to MIME types
  const extensionToMime = {
    // Images
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    
    // Documents
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    
    // Spreadsheets
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    
    // Archives
    zip: 'application/zip',
    rar: 'application/x-rar-compressed',
  };
  
  return extensionToMime[fileExt] || 'application/octet-stream';
};

/**
 * Delete a file from storage
 * @param {string} fileUrl - The URL of the file to delete
 * @returns {Promise<void>}
 */
export const deleteFile = async (fileUrl) => {
  try {
    // Extract the file path from the URL
    const matches = fileUrl.match(/o\/(.*?)\?/);
    if (!matches || matches.length < 2) {
      throw new Error('Invalid file URL');
    }
    
    const filePath = decodeURIComponent(matches[1]);
    const fileRef = ref(storage, filePath);
    
    // Delete the file
    await deleteObject(fileRef);
  } catch (error) {
    console.error('Error deleting file:', error);
    throw error;
  }
};

export default {
  uploadFile,
  deleteFile,
  MAX_FILE_SIZE,
  ALLOWED_TYPES,
};
