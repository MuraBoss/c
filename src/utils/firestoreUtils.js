import { db } from '../config/firebase';
import { collection, doc, getDoc, setDoc, updateDoc, increment, arrayUnion, arrayRemove, serverTimestamp, query, where, getDocs, writeBatch } from 'firebase/firestore';

/**
 * Get a document from Firestore
 * @param {string} collectionName - Name of the collection
 * @param {string} docId - Document ID
 * @returns {Promise<Object|null>} Document data or null if not found
 */
export const getDocument = async (collectionName, docId) => {
  try {
    const docRef = doc(db, collectionName, docId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error(`Error getting document ${docId} from ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Set or update a document in Firestore
 * @param {string} collectionName - Name of the collection
 * @param {string} docId - Document ID
 * @param {Object} data - Document data
 * @param {boolean} merge - Whether to merge with existing document
 * @returns {Promise<void>}
 */
export const setDocument = async (collectionName, docId, data, merge = true) => {
  try {
    const docRef = doc(db, collectionName, docId);
    await setDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp(),
      ...(merge ? {} : { createdAt: serverTimestamp() })
    }, { merge });
  } catch (error) {
    console.error(`Error setting document ${docId} in ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Update a document in Firestore
 * @param {string} collectionName - Name of the collection
 * @param {string} docId - Document ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<void>}
 */
export const updateDocument = async (collectionName, docId, updates) => {
  try {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error(`Error updating document ${docId} in ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Increment a numeric field in a document
 * @param {string} collectionName - Name of the collection
 * @param {string} docId - Document ID
 * @param {string} field - Field to increment
 * @param {number} amount - Amount to increment by (default: 1)
 * @returns {Promise<void>}
 */
export const incrementField = async (collectionName, docId, field, amount = 1) => {
  try {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      [field]: increment(amount),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error(`Error incrementing field ${field} in ${collectionName}/${docId}:`, error);
    throw error;
  }
};

/**
 * Add an item to an array field in a document
 * @param {string} collectionName - Name of the collection
 * @param {string} docId - Document ID
 * @param {string} field - Array field name
 * @param {*} value - Value to add to the array
 * @returns {Promise<void>}
 */
export const addToArray = async (collectionName, docId, field, value) => {
  try {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      [field]: arrayUnion(value),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error(`Error adding to array ${field} in ${collectionName}/${docId}:`, error);
    throw error;
  }
};

/**
 * Remove an item from an array field in a document
 * @param {string} collectionName - Name of the collection
 * @param {string} docId - Document ID
 * @param {string} field - Array field name
 * @param {*} value - Value to remove from the array
 * @returns {Promise<void>}
 */
export const removeFromArray = async (collectionName, docId, field, value) => {
  try {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      [field]: arrayRemove(value),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error(`Error removing from array ${field} in ${collectionName}/${docId}:`, error);
    throw error;
  }
};

/**
 * Query documents in a collection
 * @param {string} collectionName - Name of the collection
 * @param {Array} conditions - Array of where conditions [field, operator, value]
 * @param {Object} options - Query options { orderBy, limit, startAfter, endBefore }
 * @returns {Promise<Array>} Array of documents
 */
export const queryCollection = async (collectionName, conditions = [], options = {}) => {
  try {
    let q = collection(db, collectionName);
    
    // Apply where conditions
    conditions.forEach(([field, operator, value]) => {
      q = query(q, where(field, operator, value));
    });
    
    // Apply ordering
    if (options.orderBy) {
      const [field, direction] = Array.isArray(options.orderBy) 
        ? options.orderBy 
        : [options.orderBy, 'asc'];
      q = query(q, orderBy(field, direction));
    }
    
    // Apply pagination
    if (options.limit) {
      q = query(q, limit(options.limit));
    }
    
    // Execute query
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error(`Error querying collection ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Perform a batch write operation
 * @param {Array} operations - Array of operations { type, collection, id, data }
 * @returns {Promise<void>}
 */
export const batchWrite = async (operations) => {
  const batch = writeBatch(db);
  
  operations.forEach(({ type, collection: collectionName, id, data }) => {
    const docRef = doc(db, collectionName, id);
    
    switch (type) {
      case 'set':
        batch.set(docRef, { ...data, updatedAt: serverTimestamp() });
        break;
      case 'update':
        batch.update(docRef, { ...data, updatedAt: serverTimestamp() });
        break;
      case 'delete':
        batch.delete(docRef);
        break;
      default:
        console.warn(`Unknown batch operation type: ${type}`);
    }
  });
  
  await batch.commit();
};

/**
 * Check if a document exists
 * @param {string} collectionName - Name of the collection
 * @param {string} docId - Document ID
 * @returns {Promise<boolean>} Whether the document exists
 */
export const documentExists = async (collectionName, docId) => {
  try {
    const docRef = doc(db, collectionName, docId);
    const docSnap = await getDoc(docRef);
    return docSnap.exists();
  } catch (error) {
    console.error(`Error checking if document ${docId} exists in ${collectionName}:`, error);
    throw error;
  }
};

export default {
  getDocument,
  setDocument,
  updateDocument,
  incrementField,
  addToArray,
  removeFromArray,
  queryCollection,
  batchWrite,
  documentExists
};
