function collectionPhotos(mode, action) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('rested.preview.collection-photos', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('photos', mode);
      transaction.onabort = () => { database.close(); reject(transaction.error); };
      const readResults = action(transaction.objectStore('photos'));
      transaction.oncomplete = () => { database.close(); resolve(readResults?.()); };
    };
  });
}

export async function readCollectionPhotos(keys) {
  if (!keys.length) return new Map();
  return collectionPhotos('readonly', store => {
    const requests = keys.map(key => store.get(key));
    return () => new Map(keys.map((key,index) => [key,requests[index].result]));
  });
}

export async function saveCollectionPhotos(photos) {
  if (!photos.length) return;
  await collectionPhotos('readwrite', store => {
    for (const {key,file} of photos) store.add(file,key);
  });
}

export async function discardCollectionPhotos(photos) {
  if (!photos.length) return;
  await collectionPhotos('readwrite', store => {
    for (const {key} of photos) store.delete(key);
  });
}
