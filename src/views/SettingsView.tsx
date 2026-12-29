import React, { useRef, useState } from 'react';
import { Download, FolderOpen, HardDrive, RefreshCcw, Trash2, Upload } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { ThemeThumbnail } from '../components/artwork/ThemeThumbnail';
import { usePlanner } from '../context/PlannerContext';
import { THEMES } from '../themes/themeConfig';
import { ThemeId } from '../types/planner';
import { getStorageBytesUsed, validateBackupJson } from '../utils/storage';

const THEME_IDS: ThemeId[] = ['winter', 'spring', 'summer', 'autumn'];

export const SettingsView: React.FC = () => {
  const {
    state,
    tokens,
    updateState,
    setTheme,
    replaceFullState,
    resetToDemo,
    clearToBlank,
    folderBackupName,
    connectFolderBackup,
    disconnectFolderBackup,
  } = usePlanner();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState<'none' | 'blank' | 'demo'>('none');

  const bytesUsed = getStorageBytesUsed();
  const kbUsed = (bytesUsed / 1024).toFixed(1);
  const supportsFolderPicker = typeof window.showDirectoryPicker === 'function';

  const notify = (kind: 'ok' | 'err', text: string) => {
    setStatusMessage({ kind, text });
    window.setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `2027-life-planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('ok', 'Backup JSON downloaded to your device.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = validateBackupJson(text);
    if (!res.ok) {
      notify('err', res.error);
    } else {
      replaceFullState(res.state);
      notify('ok', 'Backup restored and saved locally.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <PageHeading title="Settings and backup" tokens={tokens} />

      {statusMessage && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
            statusMessage.kind === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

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
                    settings: { ...prev.settings, userName: e.target.value },
                  }))
                }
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
                    settings: { ...prev.settings, year: Number(e.target.value) || 2027 },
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
                    settings: { ...prev.settings, timeFormat: e.target.value as '12h' | '24h' },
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
                    settings: { ...prev.settings, currency: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                <option value="$">$ USD</option>
                <option value="€">€ EUR</option>
                <option value="£">£ GBP</option>
                <option value="₹">₹ INR</option>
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

        {/* Local Storage & Backup */}
        <section
          className="lg:col-span-6 glass-card rounded-[22px] p-5 sm:p-6 border space-y-5"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div>
            <h2 className="font-display text-2xl font-medium text-slate-900">Device storage &amp; backup</h2>
            <p className="text-xs text-slate-600 mt-1">
              Everything you write is saved privately in this browser&apos;s local storage on your device — no account or cloud server needed.
            </p>
          </div>

          {/* Storage meter */}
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

          {/* Export / Import */}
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
              <span>Restore from backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          {/* Optional Folder Auto-Copy */}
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
                      if (ok) notify('ok', 'Folder auto-copy connected!');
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
              Optionally mirror a JSON copy into a local folder on desktop browsers whenever you edit. On mobile, use Export/Restore above to move backups between devices.
            </p>
          </div>

          {/* Reset / Clear Data */}
          <div className="pt-2 border-t border-slate-200/70 space-y-2.5">
            <p className="text-xs font-medium text-slate-600">Reset planner data</p>
            {confirmReset === 'none' ? (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset('blank')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Start fresh (clear sample data)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset('demo')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  <span>Restore sample 2027 data</span>
                </button>
              </div>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-rose-900">
                  {confirmReset === 'blank'
                    ? 'Clear all entries and start with a blank planner?'
                    : 'Replace current data with sample 2027 demo entries?'}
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
                      if (confirmReset === 'blank') {
                        clearToBlank();
                        notify('ok', 'Planner cleared — ready for your own entries.');
                      } else {
                        resetToDemo();
                        notify('ok', 'Sample data restored.');
                      }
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
    </div>
  );
};
