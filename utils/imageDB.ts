
const DB_NAME = 'DiagnosisAppDB';
const DB_VERSION = 2;
const STORE_NAME = 'step_images';

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject("IndexedDB not supported");
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    
    request.onerror = (e) => {
      console.error("IndexedDB error:", e);
      reject(e);
    };
  });
};

export const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1280; 
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.7)); 
        } else {
            reject("Canvas context error");
        }
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export const saveImageToDB = async (key: string | number, file: File): Promise<string> => {
  try {
    const base64 = await compressImage(file);
    const db = await initDB();
    
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(base64, key);
        
        tx.oncomplete = () => resolve(base64);
        tx.onerror = (e) => {
            console.error("Transaction error:", e);
            reject(tx.error);
        };
        request.onerror = (e) => {
             console.error("Put request error:", e);
             reject(request.error);
        };
    });
  } catch (e) {
    console.error("Save image failed:", e);
    throw e;
  }
};

export const loadImageFromDB = async (key: string | number): Promise<string | null> => {
    try {
        const db = await initDB();
        return new Promise((resolve) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const request = store.get(key);
            
            request.onsuccess = () => {
                resolve(request.result || null);
            };
            request.onerror = () => resolve(null);
        });
    } catch (e) {
        return null;
    }
}

export const loadAllImagesFromDB = async (): Promise<Record<string | number, string>> => {
  try {
    const db = await initDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAllKeys();
      const images: Record<string | number, string> = {};
      
      request.onsuccess = () => {
        const keys = request.result as (string | number)[];
        if (!keys || keys.length === 0) {
          resolve({});
          return;
        }
        
        let loadedCount = 0;
        keys.forEach(key => {
          const imgReq = store.get(key);
          imgReq.onsuccess = () => {
            images[key] = imgReq.result;
            loadedCount++;
            if (loadedCount === keys.length) resolve(images);
          };
          imgReq.onerror = () => {
             loadedCount++;
             if (loadedCount === keys.length) resolve(images);
          }
        });
      };
      
      request.onerror = (e) => {
          console.error("Get all keys error:", e);
          resolve({});
      };
    });
  } catch (e) {
    console.error("DB Error during load:", e);
    return {};
  }
};
    