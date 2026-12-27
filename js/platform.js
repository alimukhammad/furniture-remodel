/* Browser versions of the services the planner uses: saved designs and downloads.
   `db` keeps documents in localStorage and offers the small part of a document
   database that designs.js needs, so a real backend can replace it later. */
const localPlatform = (() => {
  const PREFIX = 'kitchen-planner-db/';
  const listeners = [];
  const snap = (path, raw) => ({
    id: path.split('/').pop(),
    exists: raw !== null,
    data: () => (raw === null ? undefined : JSON.parse(raw)),
  });
  const docs = (name) => {
    const found = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key.startsWith(PREFIX + name + '/')) continue;
      const doc = snap(key.slice(PREFIX.length), localStorage.getItem(key));
      try {
        doc.data();
        found.push(doc);
      } catch {
        // skip a damaged entry instead of losing the whole list
      }
    }
    return { docs: found };
  };
  const changed = () => listeners.forEach((l) => l.fn(docs(l.name)));
  addEventListener('storage', (e) => {
    if (e.key === null || e.key.startsWith(PREFIX)) changed();
  });

  const db = {
    doc: (path) => ({
      get: async () => snap(path, localStorage.getItem(PREFIX + path)),
      set: async (value) => {
        localStorage.setItem(PREFIX + path, JSON.stringify(value));
        changed();
      },
      delete: async () => {
        localStorage.removeItem(PREFIX + path);
        changed();
      },
    }),
    collection: (name) => ({
      onSnapshot: (fn) => {
        listeners.push({ name, fn });
        fn(docs(name));
      },
    }),
  };

  const downloads = {
    save: async ({ filename, data }) => {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return { status: 'saved' };
    },
  };

  const storageWorks = () => {
    try {
      localStorage.setItem(PREFIX + 'test', '1');
      localStorage.removeItem(PREFIX + 'test');
      return true;
    } catch {
      return false;
    }
  };
  return {
    use: async (name) => (name === 'db' ? (storageWorks() ? db : null) : name === 'downloads' ? downloads : null),
  };
})();
