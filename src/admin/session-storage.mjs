const databaseName = 'agrydev-workspace-session-v1';
const storeName = 'session';
const encode = new TextEncoder();
const decode = new TextDecoder();

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact(mode, action) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = action(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () => reject(transaction.error || new Error('Workspace storage is unavailable.'));
    });
  } finally {
    database.close();
  }
}

function aad(name) {
  return encode.encode(JSON.stringify([location.origin, databaseName, name]));
}

export function createSessionStorage() {
  return {
    async getItem(name) {
      const slot = await transact('readonly', store => store.get(name));
      if (!slot?.record) return null;
      const {key, iv, ciphertext} = slot.record;
      const plaintext = await crypto.subtle.decrypt({name: 'AES-GCM', iv, additionalData: aad(name)}, key, ciphertext);
      return decode.decode(plaintext);
    },

    async setItem(name, value) {
      // Reserve this write before the asynchronous crypto work. A logout or a
      // newer refresh can supersede it, even from another tab. Readers continue
      // to see the last complete value if encryption or the final write fails.
      const writeId = crypto.randomUUID();
      await transact('readwrite', store => {
        const read = store.get(name);
        read.onsuccess = () => store.put({writeId, record: read.result?.record}, name);
      });

      // IndexedDB can structured-clone a non-extractable CryptoKey. Each
      // replacement carries its own key, so first use needs no shared-key race.
      const key = await crypto.subtle.generateKey({name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ciphertext = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: aad(name)}, key, encode.encode(value));
      await transact('readwrite', store => {
        const read = store.get(name);
        read.onsuccess = () => {
          if (read.result?.writeId === writeId) store.put({record: {key, iv, ciphertext}}, name);
        };
      });
    },

    async removeItem(name) {
      await transact('readwrite', store => store.delete(name));
    },

    async clear() {
      await transact('readwrite', store => store.clear());
    },
  };
}
