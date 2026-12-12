import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight, Check, CheckCircle2, CircleHelp, File, FileText, FolderOpen,
  FolderPlus, KeyRound, LayoutDashboard, LockKeyhole, Minus, MoreHorizontal,
  Plus, RefreshCw, ShieldCheck, SlidersHorizontal, Sparkles, WandSparkles,
  X, XCircle
} from 'lucide-react'

type FolderState = { path: string; folderName: string; fileCount: number; folderCount: number }
type PlanState = Awaited<ReturnType<typeof window.folderSort.generatePlan>>
type SettingsState = Awaited<ReturnType<typeof window.folderSort.getSettings>>
type ToastState = { kind: 'success' | 'error' | 'info'; message: string }
const ease = [0.22, 1, 0.36, 1] as const

function App() {
  const [folder, setFolder] = useState<FolderState | null>(null)
  const [description, setDescription] = useState('Group files by type and purpose. Keep the structure simple and easy to browse.')
  const [plan, setPlan] = useState<PlanState | null>(null)
  const [view, setView] = useState<'workspace' | 'settings'>('workspace')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<SettingsState | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('https://api.openai.com/v1')
  const [model, setModel] = useState('gpt-4o-mini')
  const [clearApiKey, setClearApiKey] = useState(false)
  const [settingsBusy, setSettingsBusy] = useState(false)
  const [testResult, setTestResult] = useState('')
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<'idle' | 'review' | 'complete'>('idle')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [lastResult, setLastResult] = useState<{ moved: number; foldersCreated: number; failed: string[] } | null>(null)

  const hasApi = Boolean(settings && settings.hasApiKey)
  const changeCount = (plan ? plan.folders.length + plan.moves.length : 0)

  useEffect(() => { void refreshSettings() }, [])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(id)
  }, [toast])

  function notify(kind: ToastState['kind'], message: string) { setToast({ kind, message }) }

  async function refreshSettings() {
    try {
      const current = await window.folderSort.getSettings()
      setSettings(current)
      setBaseUrl(current.baseUrl)
      setModel(current.model)
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Could not load AI settings.')
    }
  }

  async function chooseFolder() {
    try {
      const selected = await window.folderSort.chooseFolder()
      if (!selected) return
      setFolder(selected)
      setPlan(null)
      setLastResult(null)
      setPhase('idle')
      notify('success', 'Folder selected. Its contents are ready to scan.')
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Could not open that folder.')
    }
  }

  async function startPlanning() {
    if (!folder) { notify('info', 'Choose a folder before starting.'); return }
    if (!hasApi) { setSettingsOpen(true); notify('info', 'Connect an AI API to generate an organization plan.'); return }
    setBusy(true)
    setPhase('idle')
    setPlan(null)
    setLastResult(null)
    try {
      const nextPlan = await window.folderSort.generatePlan(description)
      setPlan(nextPlan)
      setPhase('review')
      notify('success', 'Plan ready: ' + nextPlan.moves.length + ' file moves and ' + nextPlan.folders.length + ' new folders.')
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'The AI could not create a plan.')
    } finally { setBusy(false) }
  }

  async function applyPlan() {
    if (!plan) return
    setBusy(true)
    try {
      const result = await window.folderSort.applyPlan(plan.planId)
      setLastResult(result)
      setPhase('complete')
      setPlan(null)
      setFolder((current) => current ? { ...current, folderCount: current.folderCount + result.foldersCreated } : current)
      notify(result.failed.length ? 'info' : 'success', result.message)
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Could not apply the plan.')
    } finally { setBusy(false) }
  }

  async function openSettings() {
    await refreshSettings()
    setSettingsOpen(true)
    setTestResult('')
  }

  async function saveSettings() {
    setSettingsBusy(true)
    setTestResult('')
    try {
      const result = await window.folderSort.saveSettings({ baseUrl, model, apiKey, clearApiKey })
      setApiKey('')
      setClearApiKey(false)
      await refreshSettings()
      notify('success', result.secureStorageAvailable
        ? 'AI settings saved securely on this device.'
        : 'Settings saved. API key remains in memory until the app closes because secure storage is unavailable.')
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Could not save settings.')
    } finally { setSettingsBusy(false) }
  }

  async function testConnection() {
    setSettingsBusy(true)
    setTestResult('')
    try {
      if (apiKey.trim() || clearApiKey) {
        const saved = await window.folderSort.saveSettings({ baseUrl, model, apiKey, clearApiKey })
        setApiKey('')
        setClearApiKey(false)
        await refreshSettings()
        if (!saved.hasApiKey) throw new Error('No API key is saved.')
      }
      const result = await window.folderSort.testConnection()
      setTestResult('Connected · ' + result.model + ' · ' + result.response)
    } catch (error) {
      setTestResult(error instanceof Error ? error.message : 'Connection test failed.')
    } finally { setSettingsBusy(false) }
  }

  const folderLabel = useMemo(() => folder ? folder.path : 'No folder selected', [folder])

  return (
    <div className="app-frame">
      <div className="titlebar">
        <div className="titlebar-left">
          <img src="/logo.png" alt="" className="titlebar-logo" />
          <span className="titlebar-name">FolderSort</span>
          <span className="titlebar-divider" />
          <span className="titlebar-caption">AI FILE ORGANIZER</span>
        </div>
        <div className="window-actions">
          <button aria-label="Minimize" onClick={() => void window.folderSort.minimize()}><Minus size={14} /></button>
          <button aria-label="Maximize" onClick={() => void window.folderSort.toggleMaximize()}><span className="maximize-glyph" /></button>
          <button className="window-close" aria-label="Close" onClick={() => void window.folderSort.close()}><X size={15} /></button>
        </div>
      </div>

      <div className="app-layout">
        <aside className="sidebar">
          <div className="brand-lockup">
            <div className="brand-icon-wrap"><img src="/logo.png" alt="FolderSort" /></div>
            <div><div className="brand-name">FolderSort</div><div className="brand-caption">YOUR FILES, IN ORDER</div></div>
          </div>
          <div className="sidebar-label">WORKSPACE</div>
          <button className={'nav-item ' + (view === 'workspace' ? 'active' : '')} onClick={() => setView('workspace')}>
            <LayoutDashboard size={17} strokeWidth={1.8} /><span>Organizer</span><span className="nav-active-dot" />
          </button>
          <button className={'nav-item ' + (view === 'settings' ? 'active' : '')} onClick={() => { setView('settings'); void openSettings() }}>
            <SlidersHorizontal size={17} strokeWidth={1.8} /><span>AI Settings</span><span className="nav-external">↗</span>
          </button>
          <div className="sidebar-spacer" />
          <motion.div className="safety-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.55, ease }}>
            <div className="safety-icon"><ShieldCheck size={18} /></div>
            <div className="safety-title">Protected by design</div>
            <p>AI can suggest. Only FolderSort can act — inside your selected folder.</p>
            <div className="safety-status"><span /> DELETE DISABLED</div>
          </motion.div>
          <div className="sidebar-footer">
            <div className="avatar">FS</div>
            <div className="footer-copy"><strong>Local workspace</strong><span>Version 1.0.0</span></div>
            <button className="icon-button subtle" onClick={() => void openSettings()} aria-label="Open settings"><MoreHorizontal size={17} /></button>
          </div>
        </aside>

        <main className="main-content">
          <div className="content-topline">
            <div className="breadcrumbs"><span>WORKSPACE</span><span className="crumb-slash">/</span><strong>ORGANIZER</strong></div>
            <div className="topline-right">
              <div className={'api-indicator ' + (hasApi ? 'connected' : '')}><span />{hasApi ? 'AI CONNECTED' : 'API NOT CONNECTED'}</div>
              <button className="settings-shortcut" onClick={() => void openSettings()}><SlidersHorizontal size={14} /> Settings</button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={view} className="page-content" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: 0.35, ease }}>
              <section className="page-heading">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> A CALMER WAY TO ORGANIZE</div>
                  <h1>Make room for <span>what matters.</span></h1>
                  <p>Give your files a little structure. Your AI plans it, you approve every change.</p>
                </div>
                <div className="heading-orb" aria-hidden="true"><div className="orb-ring ring-one" /><div className="orb-ring ring-two" /><Sparkles size={30} /></div>
              </section>

              <section className="stats-row">
                <div className="stat-card"><div className="stat-icon violet"><FolderOpen size={17} /></div><div><div className="stat-value">{folder ? folder.folderCount : '—'}</div><div className="stat-label">FOLDERS FOUND</div></div><div className="stat-foot">IN SELECTED LOCATION</div></div>
                <div className="stat-card"><div className="stat-icon blue"><FileText size={17} /></div><div><div className="stat-value">{folder ? folder.fileCount.toLocaleString() : '—'}</div><div className="stat-label">FILES DETECTED</div></div><div className="stat-foot">NAMES + METADATA ONLY</div></div>
                <div className="stat-card"><div className="stat-icon green"><ShieldCheck size={17} /></div><div><div className="stat-value">0</div><div className="stat-label">FILES DELETED</div></div><div className="stat-foot">DELETION IS NOT AVAILABLE</div></div>
              </section>

              <section className="workspace-grid">
                <div className="main-column">
                  <div className="section-head"><div><div className="section-kicker">01 / SOURCE</div><h2>Choose your folder</h2></div><span className="step-pill">STEP 1</span></div>
                  <motion.div className={'folder-picker ' + (folder ? 'has-folder' : '')} whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
                    <div className="folder-picker-icon"><FolderOpen size={22} /></div>
                    <div className="folder-picker-copy"><strong>{folder ? folder.folderName : 'Start with a folder'}</strong><span title={folderLabel}>{folder ? folderLabel : 'Select one folder. FolderSort stays inside it.'}</span></div>
                    <button className="outline-button" onClick={() => void chooseFolder()}><Plus size={15} /> {folder ? 'Change folder' : 'Browse folders'}</button>
                  </motion.div>

                  <div className="section-head prompt-head"><div><div className="section-kicker">02 / INSTRUCTIONS</div><h2>How should it look?</h2></div><span className="step-pill">STEP 2</span></div>
                  <div className="prompt-card">
                    <div className="prompt-top"><div className="prompt-ai-icon"><WandSparkles size={16} /></div><div><strong>Tell your AI what you need</strong><span>Be specific, or keep it simple.</span></div><div className="prompt-private"><LockKeyhole size={12} /> PRIVATE BY DEFAULT</div></div>
                    <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1600} placeholder="Example: Group PDFs by topic, put photos by year, and keep everything else in place..." />
                    <div className="prompt-bottom">
                      <div className="suggestions">
                        <button onClick={() => setDescription('Group files by type: documents, images, videos, audio, and archives. Keep the folder structure shallow.')}>By file type</button>
                        <button onClick={() => setDescription('Organize this project into clear folders for documents, design assets, exports, and references. Keep source files intact.')}>Project files</button>
                        <button onClick={() => setDescription('Group photos and videos by year, and place documents in a separate folder. Leave unclear files untouched.')}>Photos &amp; docs</button>
                      </div>
                      <span className="char-count">{description.length}/1600</span>
                    </div>
                  </div>

                  <div className="action-row">
                    <div className="action-note"><LockKeyhole size={13} /><span>No file content is sent to the AI.</span></div>
                    <motion.button className="primary-button" onClick={() => void startPlanning()} disabled={busy || !folder || description.trim().length < 4} whileHover={{ scale: busy ? 1 : 1.015 }} whileTap={{ scale: 0.985 }}>
                      {busy && phase === 'idle' ? <span className="spinner" /> : <Sparkles size={16} />}
                      {busy && phase === 'idle' ? 'Creating plan...' : 'Create organization plan'}
                      {!busy && <ArrowRight size={16} />}
                    </motion.button>
                  </div>

                  <AnimatePresence>
                    {phase === 'review' && plan && (
                      <motion.section className="plan-panel" initial={{ opacity: 0, y: 18, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.42, ease }}>
                        <div className="plan-header"><div className="plan-symbol"><Sparkles size={18} /></div><div className="plan-title-wrap"><div className="plan-eyebrow">03 / REVIEW &amp; APPROVE</div><h2>Your organization plan</h2></div><span className="review-badge">REVIEW REQUIRED</span></div>
                        <p className="plan-summary">{plan.summary}</p>
                        {plan.truncated && <div className="inline-warning"><CircleHelp size={14} /> The scan reached its safety limit. The AI only considered the entries shown to it.</div>}
                        <div className="plan-counts"><div><FolderPlus size={15} /><strong>{plan.folders.length}</strong><span>new folders</span></div><div><ArrowRight size={15} /><strong>{plan.moves.length}</strong><span>file moves</span></div><div><ShieldCheck size={15} /><strong>0</strong><span>deletions</span></div></div>
                        {plan.folders.length > 0 && <div className="change-group"><div className="change-group-title">NEW FOLDERS</div>{plan.folders.map((name) => <div className="change-row" key={name}><span className="change-file-icon folder"><FolderPlus size={15} /></span><span className="change-name">{name}</span><span className="change-action">CREATE</span></div>)}</div>}
                        {plan.moves.length > 0 && <div className="change-group"><div className="change-group-title">FILE MOVES</div>{plan.moves.map((move) => <div className="change-row move-row" key={move.source}><span className="change-file-icon"><File size={15} /></span><span className="change-name" title={move.source}>{move.source}</span><span className="move-arrow">→</span><span className="change-destination" title={move.destination}>{move.destination}</span></div>)}</div>}
                        {changeCount === 0 && <div className="empty-plan"><CheckCircle2 size={20} /><strong>No changes suggested</strong><span>Try a more specific description. Your files have not been changed.</span></div>}
                        <div className="plan-footer"><button className="text-button" onClick={() => { setPlan(null); setPhase('idle') }}><X size={14} /> Discard plan</button><button className="primary-button apply-button" onClick={() => void applyPlan()} disabled={busy || changeCount === 0}><Check size={16} /> {busy ? 'Applying...' : 'Approve &amp; apply changes'}</button></div>
                      </motion.section>
                    )}
                  </AnimatePresence>

                  <AnimatePresence>
                    {phase === 'complete' && lastResult && (
                      <motion.section className="complete-panel" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease }}>
                        <div className="complete-icon"><CheckCircle2 size={21} /></div>
                        <div className="complete-copy"><strong>Organization complete</strong><span>{lastResult.moved} files moved · {lastResult.foldersCreated} folders created · {lastResult.failed.length} skipped</span></div>
                        <button className="text-button" onClick={() => { setPhase('idle'); setLastResult(null) }}>Done</button>
                      </motion.section>
                    )}
                  </AnimatePresence>
                </div>

                <aside className="side-column">
                  <div className="side-card how-card">
                    <div className="side-card-top"><div className="side-card-icon"><span>✦</span></div><span>THE WORKFLOW</span><MoreHorizontal size={16} className="muted-icon" /></div>
                    <h3>Small steps.<br /><span>Clear results.</span></h3>
                    <div className="workflow-list">
                      <div className="workflow-item"><span className="workflow-number done">01</span><div><strong>Choose a folder</strong><span>One safe boundary</span></div><Check size={14} className="workflow-check" /></div>
                      <div className="workflow-item"><span className="workflow-number">02</span><div><strong>Describe the goal</strong><span>Tell AI what belongs together</span></div></div>
                      <div className="workflow-item"><span className="workflow-number">03</span><div><strong>Review the plan</strong><span>Nothing changes yet</span></div></div>
                      <div className="workflow-item"><span className="workflow-number">04</span><div><strong>Approve changes</strong><span>You stay in control</span></div></div>
                    </div>
                  </div>
                  <div className="side-card guard-card">
                    <div className="guard-head"><ShieldCheck size={16} /><span>SAFETY BOUNDARIES</span></div>
                    <div className="guard-row"><CheckCircle2 size={14} /><span>Moves stay inside this folder</span></div>
                    <div className="guard-row"><CheckCircle2 size={14} /><span>Existing files are never overwritten</span></div>
                    <div className="guard-row"><CheckCircle2 size={14} /><span>AI never reads file contents</span></div>
                    <div className="guard-row disabled"><XCircle size={14} /><span>Delete operation is unavailable</span></div>
                    <div className="guard-row disabled"><XCircle size={14} /><span>External moves are blocked</span></div>
                  </div>
                  <div className="tip-card"><div className="tip-spark"><Sparkles size={15} /></div><div><strong>A good prompt goes a long way</strong><p>Tell FolderSort what belongs together, not just what file types you have.</p></div></div>
                </aside>
              </section>
            </motion.div>
          </AnimatePresence>

          <div className="bottom-bar"><span><span className="bottom-dot" /> ALL FILE OPERATIONS RUN LOCALLY</span><span>BUILT FOR CONTROL <span className="bottom-sep">·</span> FOLDERSORT</span></div>
        </main>
      </div>

      <AnimatePresence>
        {settingsOpen && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setSettingsOpen(false) }}>
            <motion.div className="settings-modal" initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.99 }} transition={{ duration: 0.28, ease }}>
              <div className="modal-heading">
                <div className="modal-heading-icon"><KeyRound size={18} /></div>
                <div><div className="section-kicker">CUSTOM AI PROVIDER</div><h2>AI Settings</h2><p>Connect an OpenAI-compatible chat completions API.</p></div>
                <button className="icon-button modal-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={17} /></button>
              </div>
              <div className="settings-fields">
                <label>API BASE URL <span>Compatible endpoint</span></label>
                <input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.openai.com/v1" spellCheck={false} />
                <label>MODEL <span>Provider model ID</span></label>
                <input value={model} onChange={(event) => setModel(event.target.value)} placeholder="gpt-4o-mini" spellCheck={false} />
                <label>API KEY <span>{hasApi ? 'A key is saved on this device' : 'Stored using Windows secure storage'}</span></label>
                <input type="password" value={apiKey} onChange={(event) => { setApiKey(event.target.value); setClearApiKey(false) }} placeholder={hasApi ? 'Enter a new key to replace the saved key' : 'Paste your API key'} autoComplete="new-password" />
                {hasApi && <button className="remove-key" onClick={() => { setClearApiKey(true); setApiKey('') }}>{clearApiKey ? 'Key will be removed when saved' : 'Remove saved API key'}</button>}
                {settings && !settings.secureStorageAvailable && <div className="inline-warning"><CircleHelp size={14} /> OS secure storage is unavailable. The key will not be written to disk.</div>}
                {testResult && <div className={'connection-result ' + (testResult.startsWith('Connected') ? 'ok' : 'bad')}>{testResult.startsWith('Connected') ? <CheckCircle2 size={14} /> : <XCircle size={14} />}{testResult}</div>}
              </div>
              <div className="modal-foot">
                <div className="modal-security"><LockKeyhole size={13} /> API key is sent only to your configured provider.</div>
                <div className="modal-actions">
                  <button className="outline-button" disabled={settingsBusy || (!hasApi && !apiKey.trim())} onClick={() => void testConnection()}><RefreshCw size={14} /> Test</button>
                  <button className="primary-button save-button" disabled={settingsBusy} onClick={() => void saveSettings()}>{settingsBusy ? <span className="spinner" /> : <Check size={15} />} Save settings</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <motion.div className={'toast toast-' + toast.kind} initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.22 }}><span className="toast-icon">{toast.kind === 'success' ? <CheckCircle2 size={16} /> : toast.kind === 'error' ? <XCircle size={16} /> : <CircleHelp size={16} />}</span>{toast.message}<button onClick={() => setToast(null)} aria-label="Dismiss"><X size={14} /></button></motion.div>}
      </AnimatePresence>
    </div>
  )
}

export default App
