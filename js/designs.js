/* ---------- saved designs ---------- */
let db = null,
  dl = null,
  dbs = 'wait',
  list = [],
  M = { id: '', name: '', rev: '', json: '' },
  dmsg = '',
  delA = '';
try {
  const m = JSON.parse(localStorage.getItem(KEY + '-m'));
  if (m && typeof m.id === 'string') M = m;
} catch {}
const keepM = () => {
    try {
      localStorage.setItem(KEY + '-m', JSON.stringify(M));
    } catch {}
  },
  saved = () => M.id && M.json === last;
function designsUI() {
  return `<label class="b">Design name${inp('dn', M.name, 'My kitchen')}</label><div class="row"><button data-x="save" class="on" ${dbs === 'on' ? '' : 'disabled'}>${M.id ? 'Save changes' : 'Save design'}</button>${M.id ? `<button data-x="saveas" ${dbs === 'on' ? '' : 'disabled'}>Save as new</button>` : ''}<button data-x="newroom">Start new room</button></div><p role="status">${esc(dmsg || (dbs === 'wait' ? 'Connecting to your saved designs…' : dbs === 'on' ? (window.claude?.use ? 'Saved designs open on any device where you sign in to Claude.' : 'Designs are kept in this browser, on this device. Use a design file to move one to another device.') : 'This browser is blocking storage, so designs cannot be saved here. Download a design file instead.'))}</p>
 ${dbs === 'on' ? `<h2>Saved designs</h2>${list.map((d) => `<div class="des"><span>${esc(d.name || 'Untitled')}<small>${d.id === M.id ? 'Open now. ' : ''}${esc(d.when)}</small></span><button data-x="open" data-y="${esc(d.id)}">Open</button><button data-x="deld" data-y="${esc(d.id)}" class="del">${delA === d.id ? 'Really delete?' : 'Delete'}</button></div>`).join('') || '<p>None yet. Save this one to compare it with other ideas later.</p>'}` : ''}<h2>Design file</h2><p>Keep a backup, or open the design on another device.</p><div class="row"><button data-x="exp" class="dl">Download file</button><button data-x="imp">Open file</button></div><h2>Share a picture</h2><div class="row"><button data-x="png" class="dl">Download the 3D picture</button></div>`;
}
async function saveD(as) {
  const nm = str($('sb').querySelector('[data-x=dn]')?.value.trim()) || 'My kitchen',
    id = as || !M.id ? 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) : M.id;
  dmsg = 'Saving…';
  sheet();
  try {
    const ref = db.doc('designs/' + id);
    if (id === M.id && !M.force) {
      const o = await ref.get();
      if (o.exists && o.data().updated !== M.rev) {
        M.force = 1;
        dmsg =
          'This design was changed in another tab. Save again to replace it, or open it from the list to see the newer one.';
        sheet();
        return;
      }
    }
    const json = last,
      rev = new Date().toISOString();
    await ref.set({ name: nm, json, updated: rev });
    M = { id, name: nm, rev, json };
    keepM();
    dmsg = 'Saved.';
  } catch (e) {
    dmsg = 'That did not save. Your browser storage may be full or blocked. Download a design file instead.';
  }
  btns();
  if (dz) sheet();
}
async function getFile(name, data) {
  try {
    await dl.save({ filename: name, data });
    return 'Saved.';
  } catch (e) {
    return e && e.code === 'declined' ? 'Download cancelled.' : 'The file could not be saved here.';
  }
}
