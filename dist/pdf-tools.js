// Local PDF storage and image geometry. Files never leave this origin.
globalThis.reviewPdfTools = (() => {
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
  const within = (x, min, max) => clamp(Number.isFinite(+x) ? +x : min, min, max);
  const pageNumber = (num, total) => Math.floor(within(num, 1, total));
  const group = '本地导入';
  const pageBatch = (num, total, size = 6) => {
    const start = Math.floor((pageNumber(num, total) - 1) / size) * size + 1;
    return Array.from({ length: Math.min(total - start + 1, size) }, (_, i) => start + i);
  };

  function box({x, y, w, h}) {
    x = within(x, 0, .99);
    y = within(y, 0, .99);
    return { x, y, w: within(w, .01, 1 - x), h: within(h, .01, 1 - y) };
  }

  function dragBox(start, end) {
    const x0 = within(start.x, 0, 1), x1 = within(end.x, 0, 1);
    const y0 = within(start.y, 0, 1), y1 = within(end.y, 0, 1);
    return box({ x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) });
  }

  // Render directly from the PDF viewport. Display resolution and browser zoom
  // never decide export quality. The offset is applied *after* page rotation.
  function outputPlan(page, crop) {
    const rect = crop ? box(crop) : {x: 0, y: 0, w: 1, h: 1};
    const w = page.width * rect.w;
    const h = page.height * rect.h;
    if (![w,h].every(v => v > 0 && Number.isFinite(v))) throw new Error('无效页面尺寸');
    const scale = Math.min(300 / 72, 8192 / Math.max(w,h), Math.sqrt(15_900_000 / (w*h)));
    return {
      scale, width: Math.ceil(w * scale), height: Math.ceil(h * scale),
      transform: [1, 0, 0, 1, -rect.x * page.width * scale, -rect.y * page.height * scale]
    };
  }

  function imageName(name, page, crop) {
    const stem = name.replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0,90) || '资料';
    const part = crop ? '局部_' + ['x','y','w','h'].map(k => Math.round(crop[k]*1000)).join('-') : '整页';
    return stem + '_第' + page + '页_' + part + '.png';
  }

  async function digest(bytes) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(hash, n => n.toString(16).padStart(2,'0')).join('');
  }

  // Metadata has its own store so opening the list never reads all PDF blobs.
  let connection;
  function database() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const req = indexedDB.open('control-review-local-pdfs', 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore('records', { keyPath: 'id' });
          req.result.createObjectStore('documents');
        };
        req.onerror = () => reject(req.error);
        req.onblocked = () => reject(new Error('本地存储正在使用'));
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => { db.close(); connection = null; };
          resolve(db);
        };
      }).catch(err => { connection = null; throw err; });
    }
    return connection;
  }

  async function transaction(stores, mode, operation) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const get = key => tx.objectStore(key);
      tx.onabort = () => reject(tx.error || new Error('本地文件操作已取消'));
      try {
        const request = operation(get);
        tx.oncomplete = () => resolve(request?.result);
      } catch (err) {
        tx.abort();
        reject(err);
      }
    });
  }

  const saved = () => transaction(['records'], 'readonly', get => get('records').getAll());
  const read = id => transaction(['documents'], 'readonly', get => get('documents').get(id));
  const store = (record, blob) => transaction(['records','documents'], 'readwrite', get => {
    get('records').add(record);
    get('documents').add(blob,record.id);
  });
  const remove = id => transaction(['records','documents'], 'readwrite', get => {
    get('records').delete(id);
    get('documents').delete(id);
  });

  return { group, digest, saved, read, store, remove, pageNumber, pageBatch, box, dragBox, outputPlan, imageName };
})();
