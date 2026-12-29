import React, { useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FolderOpen,
  HardDrive,
  History,
  LogOut,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  UploadCloud,
} from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { ThemeThumbnail } from '../components/artwork/ThemeThumbnail';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { THEMES } from '../themes/themeConfig';
import { ThemeId } from '../types/planner';
import {
  DriveRevisionInfo,
  downloadPlannerDriveRevision,
  fetchPlannerDriveRevisions,
  mergePlannerStates,
} from '../utils/gdriveSync';
import { getStorageBytesUsed, stripTokensForExport, validateBackupJson } from '../utils/storage';

const THEME_IDS: ThemeId[] = ['winter', 'spring', 'summer', 'autumn'];

export const SettingsView: React.FC = () => {
  const {
    state,
    tokens,
    updateState,
    setTheme,
    replaceFullState,
    loadShowcaseDemo,
    clearToBlank,
    folderBackupName,
    connectFolderBackup,
    disconnectFolderBackup,
    driveConnected,
    driveSyncState,
    connectGoogleDrive,
    disconnectGoogleDrive,
    syncGoogleDrive,
    toggleDriveAutoSync,
    pushToast,
  } = usePlanner();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState<'none' | 'blank' | 'demo'>('none');
  const [confirmForcePush, setConfirmForcePush] = useState(false);

  // Cloud Revision History Modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [revisions, setRevisions] = useState<DriveRevisionInfo[]>([]);

  const bytesUsed = getStorageBytesUsed();
  const kbUsed = (bytesUsed / 1024).toFixed(1);
  const supportsFolderPicker = typeof window.showDirectoryPicker === 'function';
  const hasSavedAccount = Boolean(state.gdrive.lockedEmail || state.gdrive.userEmail);

  const handleExportJson = () => {
    const clean = stripTokensForExport(state);
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `2027-life-planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Backup JSON downloaded to your device.', 'success');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = validateBackupJson(text);
    if (!res.ok) {
      pushToast(res.error, 'error');
    } else {
      replaceFullState(res.state);
      pushToast('Backup restored and saved locally.', 'success');
    }
    e.target.value = '';
  };

  const openHistoryModal = async () => {
    setHistoryOpen(true);
    setLoadingRevisions(true);
    try {
      const list = await fetchPlannerDriveRevisions(state);
      setRevisions(list);
    } catch {
      setRevisions([]);
    } finally {
      setLoadingRevisions(false);
    }
  };

  const restoreRevision = async (revId: string) => {
    pushToast('Downloading cloud revision snapshot...', 'info');
    const remote = await downloadPlannerDriveRevision(state, revId);
    if (!remote) {
      pushToast('Could not download this snapshot.', 'error');
      return;
    }
    const merged = mergePlannerStates(state, remote);
    replaceFullState(merged);
    setHistoryOpen(false);
    pushToast('Merged cloud snapshot safely into your planner!', 'success');
    window.setTimeout(() => syncGoogleDrive({ silent: true }), 400);
  };

  const lastSyncFormatted = state.gdrive.lastSyncTime
    ? new Date(state.gdrive.lastSyncTime).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Never';

  return (
    <div className="space-y-5">
      <PageHeading title="Settings and backup" tokens={tokens} />

      {/* Google Drive Multi-Device Incremental Sync Hero Card */}
      <section
        className="glass-dark-card rounded-[24px] p-5 sm:p-6 border border-white/15 text-white space-y-4"
        style={{ background: tokens.darkCardGradient }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/12 flex items-center justify-center shrink-0">
              {driveConnected ? (
                <Cloud className="w-5 h-5 text-emerald-300" />
              ) : (
                <CloudOff className="w-5 h-5 text-white/65" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-medium" style={{ color: tokens.accentGold }}>
                  Google Drive Multi-Device Sync
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    driveSyncState === 'syncing'
                      ? 'bg-sky-400/20 text-sky-200'
                      : driveConnected
                      ? 'bg-emerald-400/20 text-emerald-200'
                      : hasSavedAccount
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'bg-white/15 text-white/75'
                  }`}
                >
                  {driveSyncState === 'syncing'
                    ? 'Syncing...'
                    : driveConnected
                    ? 'Locked & Synced'
                    : hasSavedAccount
                    ? 'Session Expired (Tap Reconnect)'
                    : 'Disconnected'}
                </span>
              </div>
              <p className="text-xs text-white/75 mt-1 max-w-2xl">
                Sign in with the same Gmail on mobile and desktop to incrementally merge schedules, tasks, health logs, finances, notes, and journal entries without losing edits on any device.
              </p>
            </div>
          </div>
        </div>

        {(driveConnected || hasSavedAccount) && (
          <div className="rounded-2xl bg-white/10 border border-white/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div>
                <span className="text-white/65">Locked Account: </span>
                <strong className="text-white">
                  {state.gdrive.lockedEmail || state.gdrive.userEmail}
                </strong>
              </div>
              <div className="text-white/70">
                Last Cloud Sync: <span className="text-emerald-300 font-medium">{lastSyncFormatted}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={state.gdrive.autoSync}
                  onChange={(e) => toggleDriveAutoSync(e.target.checked)}
                  className="w-4 h-4"
                />
                <span>Auto-sync edits</span>
              </label>
              <button
                type="button"
                onClick={disconnectGoogleDrive}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 text-rose-100 font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          {!driveConnected && (
            <button
              type="button"
              onClick={() => connectGoogleDrive({ interactive: true })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-white text-slate-900 hover:bg-white/90 shadow-sm cursor-pointer"
            >
              <Cloud className="w-4 h-4 text-sky-600" />
              <span>
                {hasSavedAccount
                  ? `Reconnect (${state.gdrive.lockedEmail || state.gdrive.userEmail})`
                  : 'Connect with Google Drive'}
              </span>
            </button>
          )}

          {driveConnected && (
            <>
              <button
                type="button"
                disabled={driveSyncState === 'syncing'}
                onClick={() => syncGoogleDrive({ isManual: true })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-white text-slate-900 hover:bg-white/90 shadow-sm cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 ${driveSyncState === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>Sync Now (Incremental Merge)</span>
              </button>

              <button
                type="button"
                onClick={openHistoryModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-white/14 hover:bg-white/22 text-white cursor-pointer"
              >
                <History className="w-4 h-4" />
                <span>Cloud History</span>
              </button>

              {!confirmForcePush ? (
                <button
                  type="button"
                  onClick={() => setConfirmForcePush(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-white/14 hover:bg-white/22 text-white cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Force Push Master</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 bg-rose-950/60 border border-rose-300/35 px-3 py-1.5 rounded-xl text-xs">
                  <span>Overwrite cloud with this device?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmForcePush(false)}
                    className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmForcePush(false);
                      syncGoogleDrive({ isManual: true, forceUpload: true });
                    }}
                    className="px-2 py-1 rounded bg-rose-600 text-white font-medium cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Profile & Preferences */}
        <section
          className="lg:col-span-6 glass-card rounded-[22px] p-5 sm:p-6 border space-y-4"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <h2 className="font-display text-2xl font-medium text-slate-900">Personalize</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Your name</label>
              <input
                type="text"
                value={state.settings.userName}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      userName: e.target.value,
                      updatedAt: new Date().toISOString(),
                    },
                  }))
                }
                placeholder="Enter your name"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Planner year</label>
              <input
                type="number"
                min={2024}
                max={2035}
                value={state.settings.year}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      year: Number(e.target.value) || 2027,
                      updatedAt: new Date().toISOString(),
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Time format</label>
              <select
                value={state.settings.timeFormat}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      timeFormat: e.target.value as '12h' | '24h',
                      updatedAt: new Date().toISOString(),
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                <option value="12h">12-hour (9:41 AM)</option>
                <option value="24h">24-hour (09:41)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Currency symbol</label>
              <select
                value={state.settings.currency}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      currency: e.target.value,
                      updatedAt: new Date().toISOString(),
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                <option value="$">$ USD</option>
                <option value="₹">₹ INR</option>
                <option value="€">€ EUR</option>
                <option value="£">£ GBP</option>
                <option value="¥">¥ JPY</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Week starts on</label>
              <select
                value={state.settings.weekStartsOn}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      weekStartsOn: e.target.value as 'sunday' | 'monday',
                      updatedAt: new Date().toISOString(),
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
              </select>
            </div>

            <div className="flex items-center justify-between bg-white/80 rounded-xl px-3.5 py-2 border border-slate-200">
              <span className="text-xs font-medium text-slate-700">Ambient motion</span>
              <input
                type="checkbox"
                checked={state.settings.ambientMotion}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, ambientMotion: e.target.checked },
                  }))
                }
                className="w-4 h-4"
              />
            </div>
          </div>

          {/* Seasonal Theme Selector */}
          <div className="pt-2 border-t border-slate-200/70">
            <p className="text-xs font-medium text-slate-600 mb-3">Seasonal artwork theme</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {THEME_IDS.map((id) => {
                const active = state.settings.theme === id;
                return (
                  <div
                    key={id}
                    onClick={() => setTheme(id)}
                    className={`rounded-2xl p-2.5 border flex flex-col items-center text-center gap-1.5 cursor-pointer transition-all ${
                      active ? 'bg-white shadow-sm border-slate-700' : 'bg-white/60 border-white hover:bg-white'
                    }`}
                  >
                    <ThemeThumbnail
                      theme={id}
                      title={THEMES[id].name}
                      active={active}
                      onClick={() => setTheme(id)}
                    />
                    <span className="text-xs font-medium text-slate-800">{THEMES[id].name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Local Storage & JSON Backup */}
        <section
          className="lg:col-span-6 glass-card rounded-[22px] p-5 sm:p-6 border space-y-5"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div>
            <h2 className="font-display text-2xl font-medium text-slate-900">Device storage &amp; JSON backup</h2>
            <p className="text-xs text-slate-600 mt-1">
              Changes save instantly to your browser&apos;s local storage on this device and sync to Google Drive when connected.
            </p>
          </div>

          <div className="bg-white/80 rounded-2xl p-4 border border-slate-200/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: tokens.buttonPrimaryBg }}
              >
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-medium text-slate-900">Local browser storage active</div>
                <div className="text-xs text-slate-500">Using {kbUsed} KB on this device</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800">
              Auto-saving
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium shadow-xs cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              <Download className="w-4 h-4" />
              <span>Export backup (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Restore from JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          {/* Optional Desktop Folder Auto-Copy */}
          <div className="bg-white/70 rounded-2xl p-4 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <FolderOpen className="w-4 h-4 text-slate-600" />
                <span>Folder auto-copy</span>
              </div>
              {supportsFolderPicker ? (
                folderBackupName ? (
                  <button
                    type="button"
                    onClick={disconnectFolderBackup}
                    className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                  >
                    Turn off ({folderBackupName})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await connectFolderBackup();
                      if (ok) pushToast('Folder auto-copy connected!', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Choose folder
                  </button>
                )
              ) : (
                <span className="text-[11px] text-slate-500">Desktop Chrome/Edge only</span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Optionally mirror a JSON file into a local desktop folder whenever you edit.
            </p>
          </div>

          {/* Data management */}
          <div className="pt-2 border-t border-slate-200/70 space-y-2.5">
            <p className="text-xs font-medium text-slate-600">Data management</p>
            {confirmReset === 'none' ? (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset('blank')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear all planner data</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset('demo')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Load sample showcase entries</span>
                </button>
              </div>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-rose-900">
                  {confirmReset === 'blank'
                    ? 'Clear all entries on this device?'
                    : 'Replace current planner with sample showcase entries?'}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset('none')}
                    className="px-3 py-1 rounded-lg text-xs bg-white text-slate-700 border border-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmReset === 'blank') clearToBlank();
                      else loadShowcaseDemo();
                      setConfirmReset('none');
                    }}
                    className="px-3 py-1 rounded-lg text-xs bg-rose-600 text-white font-medium cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Cloud Revision History Modal */}
      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Google Drive Cloud History"
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Google Drive retains recent snapshots of your planner backup. Merging a snapshot restores missing entries safely without overwriting newer edits.
          </p>
          {loadingRevisions ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Loading cloud revision history...
            </div>
          ) : revisions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No previous revisions found on Google Drive yet.
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-2">
              {revisions.map((rev, idx) => (
                <div
                  key={rev.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200/80 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">
                      {new Date(rev.modifiedTime).toLocaleString()}{' '}
                      {idx === 0 && (
                        <span className="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px]">
                          Latest
                        </span>
                      )}
                    </div>
                    {rev.size && (
                      <div className="text-slate-500 mt-0.5">
                        {(Number(rev.size) / 1024).toFixed(1)} KB
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => restoreRevision(rev.id)}
                    className="px-3 py-1.5 rounded-lg font-medium bg-slate-900 text-white hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    Merge
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
