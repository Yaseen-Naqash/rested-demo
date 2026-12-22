const storeName = 'capsules';
const maxFileSize = 30 * 1024 * 1024;
let connection;

function openDatabase() {
  if (!connection) {
    connection = new Promise((resolve,reject)=>{
      const request = indexedDB.open('rested.preview',1);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName,{keyPath:'id'});
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); connection = undefined; };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('فضای ذخیره‌سازی در دسترس نیست.'));
    }).catch(error=>{ connection = undefined; throw error; });
  }
  return connection;
}

async function transaction(mode,operation) {
  try {
    const db = await openDatabase();
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction(storeName,mode);
      const request = operation(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error ?? request.error);
      tx.onerror = () => reject(tx.error ?? request.error);
    });
  } catch {
    throw new Error('کپسول‌ها توی این مرورگر در دسترس نیستن. فضای ذخیره‌سازی مرورگر رو بررسی کن و دوباره امتحان کن.');
  }
}

export function capsuleDate(now = new Date()) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0,10);
}

export function checkCapsuleMedia(file, type) {
  if (!file?.size) return null;
  if (!file.type.startsWith(type+'/') || file.size>maxFileSize) {
    throw new Error((type==='audio'?'فایل صدا':'فایل ویدیو')+' باید از نوع درست و حداکثر ۳۰ مگابایت باشه.');
  }
  return file;
}

export const capsules = {
  async capsuleCount() { return transaction('readonly',store=>store.count()); },
  async listCapsules() {
    const records = await transaction('readonly',store=>store.getAll());
    return records.sort((a,b)=>a.opensOn.localeCompare(b.opensOn));
  },
  async saveCapsule({title,opensOn,recipients,message,audio,video}) {
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(opensOn) && Number.isFinite(Date.parse(opensOn)) &&
      new Date(opensOn+'T00:00:00Z').toISOString().slice(0,10)===opensOn;
    if (!validDate || opensOn<=capsuleDate()) throw new Error('یه روز بعد از امروز برای باز شدن کپسول انتخاب کن.');
    if (!title.trim() || !recipients.length) throw new Error('اسم کپسول و ایمیل دست‌کم یه نفر رو بنویس.');
    if (!message.trim() && !audio?.size && !video?.size) throw new Error('برای کپسول یه متن، صدا یا ویدیو بذار.');
    const record = {
      id:crypto.randomUUID(), title:title.trim(), opensOn, recipients, message:message.trim(),
      audio:checkCapsuleMedia(audio,'audio'), video:checkCapsuleMedia(video,'video'),
    };
    await transaction('readwrite',store=>store.add(record));
    return record;
  },
};

