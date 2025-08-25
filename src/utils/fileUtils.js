import * as FileSystem from 'expo-file-system';

// Format file size in bytes to human readable format
export const formatFileSize = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

// Get file extension from filename or path
export const getFileExtension = (filename) => {
  if (!filename) return '';
  
  // Handle cases where filename might be a full path
  const name = filename.split('/').pop().split('?')[0];
  const parts = name.split('.');
  
  // If there's no extension or the filename starts with a dot and has no extension
  if (parts.length === 1 || (parts[0] === '' && parts.length <= 2)) {
    return '';
  }
  
  return parts.pop().toLowerCase();
};

// Get MIME type from file extension
export const getMimeType = (filename) => {
  const extension = getFileExtension(filename);
  
  const types = {
    // Images
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    bmp: 'image/bmp',
    
    // Videos
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    mkv: 'video/x-matroska',
    webm: 'video/webm',
    
    // Audio
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    m4a: 'audio/m4a',
    
    // Documents
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    txt: 'text/plain',
    
    // Archives
    zip: 'application/zip',
    rar: 'application/x-rar-compressed',
    '7z': 'application/x-7z-compressed',
    tar: 'application/x-tar',
    gz: 'application/gzip',
    
    // Code
    js: 'application/javascript',
    jsx: 'application/javascript',
    ts: 'application/typescript',
    tsx: 'application/typescript',
    json: 'application/json',
    html: 'text/html',
    htm: 'text/html',
    css: 'text/css',
    scss: 'text/x-scss',
    xml: 'application/xml',
    
    // Other
    csv: 'text/csv',
    ics: 'text/calendar',
    ical: 'text/calendar',
    vcf: 'text/vcard',
  };
  
  return types[extension] || 'application/octet-stream';
};

// Get media type from file extension
export const getMediaType = (filename) => {
  const extension = getFileExtension(filename);
  
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
  const videoExtensions = ['mp4', 'mov', 'avi', 'mkv', 'webm'];
  const audioExtensions = ['mp3', 'wav', 'ogg', 'm4a'];
  
  if (imageExtensions.includes(extension)) {
    return 'image';
  } else if (videoExtensions.includes(extension)) {
    return 'video';
  } else if (audioExtensions.includes(extension)) {
    return 'audio';
  } else {
    return 'file';
  }
};

// Get file icon based on file extension
export const getFileIcon = (filename) => {
  const extension = getFileExtension(filename);
  
  const icons = {
    // Images
    jpg: 'image',
    jpeg: 'image',
    png: 'image',
    gif: 'image',
    webp: 'image',
    bmp: 'image',
    
    // Videos
    mp4: 'videocam',
    mov: 'videocam',
    avi: 'videocam',
    mkv: 'videocam',
    webm: 'videocam',
    
    // Audio
    mp3: 'musical-notes',
    wav: 'musical-notes',
    ogg: 'musical-notes',
    m4a: 'musical-notes',
    
    // Documents
    pdf: 'document-text',
    doc: 'document-text',
    docx: 'document-text',
    xls: 'document-text',
    xlsx: 'document-text',
    ppt: 'document-text',
    pptx: 'document-text',
    txt: 'document-text',
    
    // Archives
    zip: 'archive',
    rar: 'archive',
    '7z': 'archive',
    tar: 'archive',
    gz: 'archive',
    
    // Code
    js: 'code-slash',
    jsx: 'code-slash',
    ts: 'code-slash',
    tsx: 'code-slash',
    json: 'code-slash',
    html: 'code-slash',
    htm: 'code-slash',
    css: 'code-slash',
    scss: 'code-slash',
    xml: 'code-slash',
    
    // Default
    default: 'document',
  };
  
  return icons[extension] || icons.default;
};

// Get file name from URI
export const getFileNameFromUri = (uri) => {
  if (!uri) return '';
  return uri.split('/').pop().split('?')[0];
};

// Get file size from URI (async)
export const getFileSize = async (uri) => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    return fileInfo.size || 0;
  } catch (error) {
    console.error('Error getting file size:', error);
    return 0;
  }
};

// Check if a file is an image
export const isImage = (filename) => {
  const type = getMediaType(filename);
  return type === 'image';
};

// Check if a file is a video
export const isVideo = (filename) => {
  const type = getMediaType(filename);
  return type === 'video';
};

// Check if a file is an audio file
export const isAudio = (filename) => {
  const type = getMediaType(filename);
  return type === 'audio';
};

// Check if a file is a document
export const isDocument = (filename) => {
  const type = getMediaType(filename);
  return type === 'file';
};

// Create a data URI from a file
export const fileToDataURI = async (uri) => {
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const mimeType = getMimeType(uri);
    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Error converting file to data URI:', error);
    return null;
  }
};

// Get file info object
export const getFileInfo = async (uri) => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (!fileInfo.exists) {
      throw new Error('File does not exist');
    }
    
    const name = getFileNameFromUri(uri);
    const extension = getFileExtension(name);
    const mimeType = getMimeType(name);
    const type = getMediaType(name);
    const size = fileInfo.size;
    
    return {
      uri,
      name,
      extension,
      mimeType,
      type,
      size,
      lastModified: fileInfo.modificationTime || Date.now(),
    };
  } catch (error) {
    console.error('Error getting file info:', error);
    throw error;
  }
};

export default {
  formatFileSize,
  getFileExtension,
  getMimeType,
  getMediaType,
  getFileIcon,
  getFileNameFromUri,
  getFileSize,
  isImage,
  isVideo,
  isAudio,
  isDocument,
  fileToDataURI,
  getFileInfo,
};
