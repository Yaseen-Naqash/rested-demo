function voiceRequest(id, mode, action) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('rested.preview.memorial-voices', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('voices');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('voices', mode);
      const result = action(transaction.objectStore('voices'), id);
      transaction.oncomplete = () => { database.close(); resolve(result.result); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  });
}

export function getMemorialVoice(id) {
  return voiceRequest(id, 'readonly', (store, key) => store.get(key));
}

export function saveMemorialVoice(id, file) {
  return voiceRequest(id, 'readwrite', (store, key) => file ? store.put(file, key) : store.delete(key));
}
