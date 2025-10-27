const btnSubmit = document.getElementById('submit');
const inputName = document.getElementById('name');
const inputAge = document.getElementById('age');
const inputEmail = document.getElementById('email');
const results = document.getElementById('results');

// crear bd con pouchdb
const db = new PouchDB('personas');

// Helper: render all docs into the results container
async function renderAll(){
    try{
        const res = await db.allDocs({ include_docs: true });
        // sort newest first by id (ISO date strings)
        const docs = res.rows.map(r => r.doc).filter(Boolean).sort((a,b) => b._id.localeCompare(a._id));
        results.innerHTML = '';
        if (docs.length === 0){
            results.innerHTML = '<div style="padding:12px;color:#666">No hay registros aún</div>';
            return;
        }

        docs.forEach(doc => {
            const item = document.createElement('div');
            item.className = 'result-item';
            item.innerHTML = `
                <div class="result-meta">
                    <div><strong>${escapeHtml(doc.name || '')}</strong></div>
                    <div style="font-size:13px;color:#666">${escapeHtml(doc.email || '')} • ${escapeHtml(doc.age || '')}</div>
                </div>
                <div class="result-actions">
                    <button data-id="${doc._id}">Eliminar</button>
                </div>
            `;
            results.appendChild(item);
        });
        // keep scroll at top of results (newest first)
        results.scrollTop = 0;
    }catch(err){
        console.error('Error renderizando documentos', err);
    }
}

// Basic HTML-escape for inserted fields
function escapeHtml(str){
    return String(str || '').replace(/[&<>"]+/g, (s) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
}

// Submit handler: validate and store
btnSubmit.addEventListener('click', async (event) => {
    event.preventDefault();
    const name = inputName.value.trim();
    const age = inputAge.value.trim();
    const email = inputEmail.value.trim();
    if (!name){
        inputName.focus();
        return;
    }
    const persona = {
        _id: new Date().toISOString(),
        name,
        age,
        email,
        estatus: 'pending'
    };
    try{
        await db.put(persona);
        inputName.value = '';
        inputAge.value = '';
        inputEmail.value = '';
        // refresh list
        await renderAll();
    }catch(error){
        console.error('Error al guardar el documento', error);
    }
});

// No refresh button: renderAll is called on submit and live changes

// Delegate delete clicks
results.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-id]');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    try{
        const doc = await db.get(id);
        await db.remove(doc);
        await renderAll();
    }catch(err){
        console.error('Error eliminando documento', err);
        // try force remove if we have id+rev missing
    }
});

// Keep UI in sync: listen for live changes and re-render
db.changes({ since: 'now', live: true, include_docs: true })
    .on('change', () => renderAll())
    .on('error', (err) => console.error('Changes error', err));

// Initial render
renderAll();

