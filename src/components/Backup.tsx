import { useState, type ChangeEvent } from 'react'
import { t } from '../i18n'
import {
  downloadBackup,
  importBackup,
  planImport,
  readBackup,
  rememberExport,
  type Backup as BackupFile,
  type ImportMode
} from '../lib/backup'
import type { Settings } from '../lib/model'
import { messageOf, type SyncState } from '../lib/useSync'

export function Backup({ sync }: { sync: SyncState }) {
  const text = t.backup
  const [file, setFile] = useState<BackupFile | null>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const settings = sync.rows.find((r) => r.id === 'settings')?.data as Settings | undefined

  const exportAll = async () => {
    // Saved first, so that the date is also in the file.
    await rememberExport()
    await downloadBackup()
    setMessage({ ok: true, text: text.exported })
    await sync.syncNow()
  }

  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const chosen = input.files?.[0]
    if (!chosen) return
    const result = readBackup(await chosen.text())
    // Cleared, so that the same file can be chosen again.
    input.value = ''
    setMessage(typeof result === 'string' ? { ok: false, text: text.problems[result] } : null)
    setFile(typeof result === 'string' ? null : result)
  }

  const run = async (mode: ImportMode) => {
    try {
      if (mode === 'replace') await downloadBackup()
      const { added, changed, removed } = await importBackup(file!, mode)
      setFile(null)
      setMessage({ ok: true, text: text.done(added, changed, removed) })
      await sync.syncNow()
    } catch (e) {
      setMessage({ ok: false, text: messageOf(e) })
    }
  }

  return (
    <section className="panel">
      <h2>{text.title}</h2>
      <p>{text.why}</p>
      <button className="primary" onClick={() => void exportAll()}>
        {text.export}
      </button>
      <p className="muted">
        {settings?.lastExportAt ? text.last(new Date(settings.lastExportAt).toLocaleDateString('sv-SE')) : text.never}
      </p>
      <label className="button">
        {text.import}
        <input className="file" type="file" accept="application/json,.json" onChange={(e) => void choose(e)} />
      </label>
      {file && <Choice file={file} sync={sync} onRun={run} onCancel={() => setFile(null)} />}
      {message && (
        <p role="status" className={message.ok ? 'good' : 'bad'}>
          {message.text}
        </p>
      )}
    </section>
  )
}

interface ChoiceProps {
  file: BackupFile
  sync: SyncState
  onRun(mode: ImportMode): Promise<void>
  onCancel(): void
}

/** Shows what each way of importing would do before anything is changed. */
function Choice({ file, sync, onRun, onCancel }: ChoiceProps) {
  const text = t.backup
  const [sure, setSure] = useState(false)
  const merge = planImport(sync.rows, file, 'merge')
  const replace = planImport(sync.rows, file, 'replace')
  return (
    <div className="choice">
      <p className="big">{text.from(new Date(file.exportedAt).toLocaleDateString('sv-SE'))}</p>
      {sure ? (
        <>
          <p>{text.sure}</p>
          <button className="danger" onClick={() => void onRun('replace')}>
            {text.yes}
          </button>
        </>
      ) : (
        <>
          <button onClick={() => void onRun('merge')}>{text.merge}</button>
          <p className="muted">{text.mergeHint(merge.added, merge.changed)}</p>
          <button onClick={() => setSure(true)}>{text.replace}</button>
          <p className="muted">{text.replaceHint(replace.added, replace.changed, replace.removed)}</p>
        </>
      )}
      <button className="quiet" onClick={onCancel}>
        {text.cancel}
      </button>
    </div>
  )
}
