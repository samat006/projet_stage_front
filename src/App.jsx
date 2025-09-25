import React, { useState } from "react";
import { motion } from "framer-motion";

const API_BASE = 'http://localhost:5000'

function humanFileSize(size){
  if(size===0) return '0 B';
  const i = Math.floor(Math.log(size)/Math.log(1024));
  return (size/Math.pow(1024,i)).toFixed(2) + ' ' + ['B','KB','MB','GB'][i];
}

export default function App(){
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('automatic');
  const [manualWords, setManualWords] = useState('');
  const [filters, setFilters] = useState({names:true, phones:true, emails:true, iban:true, bic:true});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function onFile(e){
    setFile(e.target.files[0] || null);
    setMessage('');
    setError('');
    if(e.target.files[0] && e.target.files[0].size > 10*1024*1024){
      setError("Le fichier dépasse 10MB");
      setFile(null);
    }
  }

  function toggleFilter(k){
    setFilters(s=>({...s,[k]:!s[k]}));
  }

  async function handleSubmit(e){
    e.preventDefault();
    setError(''); setMessage('');
    if(!file){ setError('Veuillez sélectionner un fichier PDF.'); return; }
    const form = new FormData();
    form.append('file', file);
    form.append('mode', mode==='manual' ? 'manual' : 'automatic');

    if(mode==='manual'){
      const words = manualWords.split(/[,\n;]+/).map(w=>w.trim()).filter(Boolean);
      form.append('words', JSON.stringify(words));
      form.append('optionManuel','mask');
    } else {
      const active = Object.entries(filters).filter(([k,v])=>v).map(([k])=>k);
      form.append('filters', JSON.stringify(active));
    }

    try{
      setLoading(true);
      const resp = await fetch(`${API_BASE}/api/anonymize-pdf`, {method:'POST', body: form});
      if(!resp.ok){
        const err = await resp.json().catch(()=>null);
        throw new Error(err?.error || `Erreur serveur ${resp.status}`);
      }
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'anonymized.pdf'; document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url);
      setMessage('Téléchargement lancé ✅');
      if(mode==='manual') setManualWords('');
    }catch(err){
      setError(err.message || 'Erreur inconnue');
    }finally{ setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-neutral-50">
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="w-full max-w-3xl bg-white rounded-2xl shadow-xl p-8">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Anonymiseur PDF</h1>
            <p className="text-sm text-neutral-500">Téléversez un PDF, choisissez le mode et récupérez le PDF anonymisé.</p>
          </div>
          <div className="text-xs text-neutral-400">Backend: <code className="bg-neutral-100 px-2 py-1 rounded">/api/anonymize-pdf</code></div>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="border-2 border-dashed border-neutral-200 rounded-xl p-4 flex items-center gap-4">
            <input id="file" type="file" accept="application/pdf" onChange={onFile} className="hidden" />
            <label htmlFor="file" className="flex-1 cursor-pointer">
              <div className="p-6 bg-gradient-to-r from-indigo-50 to-white rounded-lg flex items-center gap-4">
                <svg width="42" height="42" viewBox="0 0 24 24" fill="none" className="text-indigo-500">
                  <path d="M12 3v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M8 7l4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <div>
                  <div className="text-sm font-medium">{file ? file.name : 'Cliquez pour sélectionner un fichier PDF'}</div>
                  <div className="text-xs text-neutral-400">{file ? humanFileSize(file.size) : 'Formats acceptés: PDF'}</div>
                </div>
              </div>
            </label>
            <div className="w-32 text-right">
              <span className="text-xs text-neutral-500">Taille max</span><br/>
              <strong className="text-sm">10 MB</strong>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button type="button" onClick={()=>setMode('automatic')} className={`px-4 py-2 rounded-full ${mode==='automatic' ? 'bg-indigo-600 text-white' : 'bg-neutral-100 text-neutral-700'}`}>Automatique</button>
            <button type="button" onClick={()=>setMode('manual')} className={`px-4 py-2 rounded-full ${mode==='manual' ? 'bg-indigo-600 text-white' : 'bg-neutral-100 text-neutral-700'}`}>Manuel</button>
            <div className="ml-auto text-sm text-neutral-400">Mode: <strong className="text-neutral-700">{mode}</strong></div>
          </div>

          {mode==='manual' ? (
            <div>
              <label className="block text-sm font-medium mb-2">Mots à anonymiser (virgule / saut de ligne)</label>
              <textarea value={manualWords} onChange={e=>setManualWords(e.target.value)} rows={6} className="w-full border rounded-lg p-3 text-sm" placeholder="Jean Dupont, test@example.com, FR76 ..."></textarea>
              <div className="text-xs text-neutral-400 mt-2">Les mots seront remplacés automatiquement.</div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium mb-2">Filtres</label>
              <div className="flex flex-wrap gap-3">
                {Object.keys(filters).map(k=>(
                  <label key={k} className={`px-3 py-2 rounded-lg border ${filters[k] ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-neutral-200'} cursor-pointer text-sm`}>
                    <input type="checkbox" checked={filters[k]} onChange={()=>toggleFilter(k)} className="mr-2" /> {k}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-4">
            <button type="submit" disabled={loading} className="flex items-center gap-3 px-5 py-2 rounded-md bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow">
              {loading ? 'Traitement...' : 'Anonymiser et télécharger'}
            </button>
            <div className="text-sm">
              {error && <span className="text-red-600">{error}</span>}
              {!error && message && <span className="text-green-600">{message}</span>}
              {!error && !message && 'Prêt'}
            </div>
          </div>
        </form>

        <footer className="mt-6 text-xs text-neutral-400">
          <div>Astuce : définissez <code>API_BASE</code> si votre backend est sur un port différent (ex: http://localhost:5000)</div>
        </footer>
      </motion.div>
    </div>
  );
}
