import React, { Suspense, useState } from 'react';
import { useSettingsStore } from '../../app/settingsStore.ts';
import { FocusZone, useFocusable } from '../../shared/focus/index.ts';
import { Button, Card, Clock, TextField } from '../../shared/ui/index.ts';
import { Icon } from '../../shared/icons/index.ts';
import { useDesignPx } from '../../shared/utils/designPx.ts';
import { Playlist, PROXY_PRESETS, type ClockHourCycle } from '../../domain/types.ts';
import { PRODUCT_COPYRIGHT, PRODUCT_NAME, PRODUCT_REPOSITORY, PRODUCT_VERSION } from '../../shared/product.ts';
import { db, savePlaylist } from '../../services/storage/db.ts';
import { EpgFirstRunBanner } from './epg/EpgFirstRunBanner.tsx';

// Lazy so the EPG panel (and its worker/refresh code) stays out of the initial
// bundle; it is only needed on the playlist edit screen.
const PlaylistEpgPanel = React.lazy(() =>
  import('./epg/PlaylistEpgPanel.tsx').then((module) => ({ default: module.PlaylistEpgPanel }))
);

/**
 * Clock hour cycles, in the order they appear in the Appearance panel. 12-hour
 * stays first because it is the default (ADR 039).
 */
const CLOCK_CYCLE_OPTIONS: ReadonlyArray<{ id: ClockHourCycle; label: string }> = [
  { id: '12', label: '12-hour (AM/PM)' },
  { id: '24', label: '24-hour' },
];

export interface SettingsViewProps {
  playlists: Playlist[];
  onAddNewPlaylist: () => void;
  onRefreshData: () => void;
}

interface FocusableTileProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'> {
  onPress: () => void;
  focusKey?: string;
}

/**
 * Styled settings tile registered with the spatial-navigation engine.
 * Plain `<button>` elements are invisible to the D-pad: only components that
 * call `useFocusable` are navigation stops and only they receive
 * `onEnterPress` (BUG-020).
 */
const FocusableTile: React.FC<FocusableTileProps> = ({
  onPress,
  focusKey,
  className = '',
  children,
  ...props
}) => {
  const { ref, focused } = useFocusable({ focusKey, onEnterPress: onPress });

  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      onClick={onPress}
      className={`
        tv-focus-target cursor-pointer outline-none
        ${focused ? 'tv-focused' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  playlists,
  onAddNewPlaylist,
  onRefreshData,
}) => {
  const { settings, updateSettings, resetSettings } = useSettingsStore();
  const designPx = useDesignPx();
  const screenFit = designPx / Math.max(0.0001, settings.uiScale);
  const [activeTab, setActiveTab] = useState<'appearance' | 'playback' | 'playlists' | 'network' | 'about'>('appearance');
  const [proxyTemplate, setProxyTemplate] = useState(settings.proxyUrlTemplate);
  const [pinCode, setPinCode] = useState(settings.parentalPin);
  const [isSavedMessage, setIsSavedMessage] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);

  const handleSaveNetwork = () => {
    updateSettings({ proxyUrlTemplate: proxyTemplate, parentalPin: pinCode });
    setIsSavedMessage(true);
    setTimeout(() => setIsSavedMessage(false), 2500);
  };

  const handleClearAllData = async () => {
    if (window.confirm('Are you sure you want to clear all playlists, channels, and cached guide data?')) {
      await db.delete();
      resetSettings();
      window.location.reload();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-6 text-[var(--md-sys-color-on-surface)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Settings & Configuration</h2>
          <p className="text-xs text-[var(--md-sys-color-outline)]">Configure 10-foot TV display, playback engines, and network proxies.</p>
        </div>
        {isSavedMessage && (
          <span className="text-xs font-semibold text-[var(--sw-status-active)] status-active-surface border px-3 py-1.5 rounded-full flex items-center gap-1.5 animate-fade-in">
            <Icon name="check" size={16} />
            Settings Saved
          </span>
        )}
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-2 pb-4 border-b border-[var(--md-sys-color-outline-variant)]">
        <FocusZone focusKey="SETTINGS_TABS" ownsChildren className="flex items-center gap-2 overflow-x-auto whitespace-nowrap px-[var(--focus-ring-pad)] -mx-[var(--focus-ring-pad)] py-[var(--focus-ring-pad)] -my-[var(--focus-ring-pad)]">
          {[
            { id: 'appearance', label: 'Appearance & TV Safe Area', icon: 'palette' },
            { id: 'playback', label: 'Playback & Engines', icon: 'play_circle' },
            { id: 'playlists', label: 'Manage Playlists', icon: 'featured_play_list' },
            { id: 'network', label: 'Network & CORS Proxy', icon: 'lan' },
            { id: 'about', label: 'About & Legal Disclaimer', icon: 'info' },
          ].map((tab) => (
            <FocusableTile
              key={tab.id}
              focusKey={`SETTINGS_TAB_${tab.id}`}
              onPress={() => setActiveTab(tab.id as typeof activeTab)}
              className={`
                px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-2
                ${activeTab === tab.id
                  ? 'state-selected state-selected-underline'
                  : 'action-secondary'}
              `}
            >
              <Icon name={tab.icon} size={16} />
              <span>{tab.label}</span>
            </FocusableTile>
          ))}
        </FocusZone>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-y-auto py-6 max-w-3xl">
        {/* APPEARANCE */}
        {activeTab === 'appearance' && (
          <FocusZone className="flex flex-col gap-6">
            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_THEME" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg">Display Theme</h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'dark', label: 'Dark Mode (Default)', icon: 'dark_mode' },
                  { id: 'amoled', label: 'AMOLED Pure Black', icon: 'contrast' },
                  { id: 'light', label: 'Light Mode', icon: 'light_mode' },
                ].map((th) => (
                  <Button
                    key={th.id}
                    variant="tonal"
                    selected={settings.theme === th.id}
                    icon={th.icon}
                    onClick={() => updateSettings({ theme: th.id as 'dark' | 'amoled' | 'light' })}
                    className="!py-3 text-xs"
                  >
                    {th.label}
                  </Button>
                ))}
              </div>
              </FocusZone>
            </Card>

            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_SAFE_AREA" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg">TV Overscan Safe Area</h3>
              <p className="text-xs text-[var(--md-sys-color-outline)]">
                Adds 48 design-px horizontal & 32 design-px vertical margins to prevent UI clipping on older Smart TV screens.
              </p>
              <div className="flex items-center gap-3">
                <Button
                  variant="tonal"
                  selected={settings.safePadding}
                  icon={settings.safePadding ? 'check_box' : 'check_box_outline_blank'}
                  onClick={() => updateSettings({ safePadding: !settings.safePadding })}
                >
                  {settings.safePadding ? 'Safe Padding Enabled' : 'Safe Padding Disabled'}
                </Button>
              </div>
              </FocusZone>
            </Card>

            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_HINTS" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg">Remote Hint Bar</h3>
              <p className="text-xs text-[var(--md-sys-color-outline)]">
                Shows the color-key legend (Favs / Guide / Search / Settings) in the content footer on browse screens.
              </p>
              <div className="flex items-center gap-3">
                <Button
                  variant="tonal"
                  selected={settings.showRemoteHints}
                  icon={settings.showRemoteHints ? 'check_box' : 'check_box_outline_blank'}
                  onClick={() => updateSettings({ showRemoteHints: !settings.showRemoteHints })}
                >
                  {settings.showRemoteHints ? 'Remote Hints Shown' : 'Remote Hints Hidden'}
                </Button>
              </div>
              </FocusZone>
            </Card>

            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_CLOCK" ownsChildren className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-6">
                <div className="flex flex-col gap-2">
                  <h3 className="font-bold text-lg">Clock Format</h3>
                  <p className="text-xs text-[var(--md-sys-color-outline)]">
                    Applies to the clock in the content footer and the clock shown alongside the
                    player controls. 12-hour keeps AM/PM; 24-hour drops the period entirely.
                  </p>
                </div>
                {/* Live sample of the selected format; inert, never a D-pad stop. */}
                <span className="shrink-0 flex items-center gap-3 rounded-xl bg-[var(--md-sys-color-surface-container-high)] px-4 py-2">
                  <span className="text-[0.625rem] font-bold uppercase tracking-wide text-[var(--md-sys-color-outline)]">
                    Preview
                  </span>
                  <Clock
                    hourCycle={settings.clockHourCycle}
                    testId="settings-clock-preview"
                    className="font-semibold leading-none text-[length:var(--clock-font-size)] text-[var(--md-sys-color-on-surface)]"
                    dayPeriodClassName="font-semibold text-[length:0.62em] text-[var(--md-sys-color-on-surface-variant)]"
                  />
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {CLOCK_CYCLE_OPTIONS.map((option) => (
                  <Button
                    key={option.id}
                    variant="tonal"
                    selected={settings.clockHourCycle === option.id}
                    onClick={() => updateSettings({ clockHourCycle: option.id })}
                    className="!px-4 !py-2 text-xs"
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
              </FocusZone>
            </Card>

            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_SCALE" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg">TV UI Scale (relative to screen fit)</h3>
              <p className="text-xs text-[var(--md-sys-color-outline)]">
                Screen fit {Math.round(screenFit * 100)}% → effective {Math.round(designPx * 100)}% of the 1920×1080 design canvas.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                {[0.6, 0.75, 0.9, 1.0, 1.1, 1.25, 1.5].map((scale) => (
                  <Button
                    key={scale}
                    variant="tonal"
                    selected={settings.uiScale === scale}
                    onClick={() => updateSettings({ uiScale: scale })}
                    className="!px-4 !py-2 text-xs"
                  >
                    {Math.round(scale * 100)}%
                  </Button>
                ))}
              </div>
              </FocusZone>
            </Card>
          </FocusZone>
        )}

        {/* PLAYBACK */}
        {activeTab === 'playback' && (
          <FocusZone className="flex flex-col gap-6">
            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_ENGINE" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg">Default Playback Engine</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'auto', label: 'Auto (Recommended)', desc: 'Chooses best engine by stream format' },
                  { id: 'hls', label: 'HLS.js Engine', desc: 'Optimized for adaptive m3u8 streams' },
                  { id: 'mpegts', label: 'MPEG-TS Engine', desc: 'Direct transport stream decoding' },
                  { id: 'native', label: 'Native HTML5 Video', desc: 'Hardware-accelerated browser fallback' },
                ].map((eng) => (
                  <FocusableTile
                    key={eng.id}
                    focusKey={`SETTINGS_ENGINE_${eng.id}`}
                    onPress={() => updateSettings({ defaultEngine: eng.id as 'auto' | 'hls' | 'mpegts' | 'native' })}
                    className={`
                      p-4 rounded-2xl text-left border
                      ${settings.defaultEngine === eng.id
                        ? 'state-selected state-selected-underline'
                        : 'action-secondary border-transparent'
                      }
                    `}
                  >
                    <div className="font-bold text-sm">{eng.label}</div>
                    <div className="text-xs opacity-70 mt-1">{eng.desc}</div>
                  </FocusableTile>
                ))}
              </div>
              </FocusZone>
            </Card>

            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_SOUND" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg">Channel Switch Sound</h3>
              <p className="text-xs text-[var(--md-sys-color-outline)]">
                Plays a short confirmation tone when you change channel with the remote. Turn it off to keep zapping silent.
              </p>
              <div className="flex items-center gap-3">
                <Button
                  focusKey="SETTINGS_SOUND_TOGGLE"
                  variant="tonal"
                  selected={settings.channelSwitchSound}
                  icon={settings.channelSwitchSound ? 'volume_up' : 'volume_off'}
                  onClick={() => updateSettings({ channelSwitchSound: !settings.channelSwitchSound })}
                >
                  {settings.channelSwitchSound ? 'Switch Sound On' : 'Switch Sound Off'}
                </Button>
              </div>
              </FocusZone>
            </Card>

            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_NERD" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg">Technical Nerd Diagnostics</h3>
              <Button
                variant="tonal"
                selected={settings.showNerdStats}
                icon="query_stats"
                onClick={() => updateSettings({ showNerdStats: !settings.showNerdStats })}
              >
                {settings.showNerdStats ? 'Always Show Nerd Stats on Playback' : 'Nerd Stats Hidden by Default'}
              </Button>
              </FocusZone>
            </Card>
          </FocusZone>
        )}

        {/* PLAYLISTS */}
        {activeTab === 'playlists' && (
          editingPlaylist ? (
            <FocusZone focusKey="SETTINGS_SECTION_EPG" ownsChildren className="h-full min-h-0">
              <Suspense fallback={<p className="text-sm text-[var(--md-sys-color-outline)]">Loading EPG settings…</p>}>
                <PlaylistEpgPanel
                  playlist={editingPlaylist}
                  onClose={() => setEditingPlaylist(null)}
                  onChanged={onRefreshData}
                />
              </Suspense>
            </FocusZone>
          ) : (
            <FocusZone focusKey="SETTINGS_SECTION_PLAYLISTS" ownsChildren className="flex flex-col gap-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-lg">Installed Playlists</h3>
                <Button variant="filled" icon="add" onClick={onAddNewPlaylist}>
                  Add New Source
                </Button>
              </div>

              {playlists.map((pl) => (
                <div key={pl.id} className="flex flex-col gap-2">
                  {!pl.epgUrl && !pl.epgPromptDismissed && (
                    <EpgFirstRunBanner
                      playlist={pl}
                      onAddGuide={() => setEditingPlaylist(pl)}
                      onDismiss={() => {
                        void savePlaylist({ ...pl, epgPromptDismissed: true }).then(onRefreshData);
                      }}
                    />
                  )}
                  <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-base">{pl.name}</h4>
                        {pl.isActive && (
                          <span className="text-xs px-2 py-0.5 rounded-full status-active-surface text-[var(--sw-on-status-active)] border font-semibold">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--md-sys-color-outline)] mt-0.5">
                        {pl.channelCount} channels • Type: {pl.type.toUpperCase()} • Synced: {new Date(pl.lastSyncedAt).toLocaleDateString()}
                        {pl.epgUrl ? ' • EPG attached' : ' • No EPG'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="tonal"
                        icon="schedule"
                        onClick={() => setEditingPlaylist(pl)}
                        className="!px-3 !py-1.5 text-xs"
                      >
                        Edit EPG
                      </Button>
                      <Button
                        variant="tonal"
                        icon="refresh"
                        onClick={onRefreshData}
                        className="!px-3 !py-1.5 text-xs"
                      >
                        Refresh
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </FocusZone>
          )
        )}

        {/* NETWORK & PROXY */}
        {activeTab === 'network' && (
          <FocusZone className="flex flex-col gap-6">
            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_PROXY" ownsChildren className="flex flex-col gap-4">
              <div>
                <h3 className="font-bold text-lg">CORS Proxy Configuration</h3>
                <p className="text-xs text-[var(--md-sys-color-outline)] leading-relaxed mt-1">
                  If your IPTV provider rejects browser cross-origin requests or uses unencrypted HTTP streams on HTTPS,
                  a CORS proxy routes and decrypts the stream to permit uninterrupted playback.
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-[var(--md-sys-color-on-surface)] uppercase tracking-wider mb-2">
                  1-Click Presets for TV Remote
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {PROXY_PRESETS.map((preset) => {
                    const isSelected = proxyTemplate === preset.template;
                    return (
                      <FocusableTile
                        key={preset.id}
                        focusKey={`SETTINGS_PROXY_${preset.id}`}
                        onPress={() => {
                          setProxyTemplate(preset.template);
                          updateSettings({ proxyUrlTemplate: preset.template });
                          setIsSavedMessage(true);
                          setTimeout(() => setIsSavedMessage(false), 2000);
                        }}
                        className={`
                          p-3.5 rounded-2xl text-left border
                          ${isSelected
                            ? 'state-selected state-selected-underline'
                            : 'action-secondary border-transparent'
                          }
                        `}
                      >
                        <div className="font-bold text-xs flex items-center justify-between">
                          <span>{preset.name}</span>
                          {isSelected && (
                            <span className="text-[0.625rem] px-2 py-0.5 rounded-full status-active-surface text-[var(--sw-on-status-active)] font-bold border">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[0.6875rem] opacity-75 mt-1 leading-snug">
                          {preset.description}
                        </div>
                      </FocusableTile>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 pt-4 border-t border-[var(--md-sys-color-outline-variant)]">
                <TextField
                  label="Custom Proxy URL Template"
                  value={proxyTemplate}
                  onChange={setProxyTemplate}
                  placeholder="https://my-proxy.example.com/?url={url}"
                  hint="Token {url} will be replaced with the stream URL"
                />

                <div className="flex justify-end mt-3">
                  <Button variant="filled" icon="save" onClick={handleSaveNetwork}>
                    Save Custom Proxy
                  </Button>
                </div>
              </div>
              </FocusZone>
            </Card>

            <Card variant="filled" isInteractive={false} className="p-6 flex flex-col gap-4">
              <FocusZone focusKey="SETTINGS_SECTION_DANGER" ownsChildren className="flex flex-col gap-4">
              <h3 className="font-bold text-lg text-[var(--md-sys-color-error)]">Danger Zone</h3>
              <p className="text-xs text-[var(--md-sys-color-outline)]">
                Purge all downloaded channel lists, EPG program guides, and history from local IndexedDB storage.
              </p>
              <div>
                <Button variant="outlined" icon="delete_forever" onClick={handleClearAllData} className="border-[var(--md-sys-color-error)] text-[var(--md-sys-color-error)]">
                  Clear All Local Data & Reset
                </Button>
              </div>
              </FocusZone>
            </Card>
          </FocusZone>
        )}

        {/* ABOUT & LEGAL */}
        {activeTab === 'about' && (
          <Card variant="filled" isInteractive={false} className="p-8 flex flex-col gap-4 leading-relaxed">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold">
                <Icon name="live_tv" size={28} />
              </div>
              <div>
                <h3 className="font-bold text-xl">{PRODUCT_NAME} TV Player</h3>
                <p className="text-xs text-[var(--md-sys-color-outline)]">Version {PRODUCT_VERSION} • Client-Side Progressive Web App</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-high)] border border-[var(--md-sys-color-outline-variant)] text-xs text-[var(--md-sys-color-on-surface-variant)] space-y-2">
              <h4 className="font-bold text-[var(--md-sys-color-on-surface)] text-sm">Legal Notice & Disclaimer</h4>
              <p>
                {PRODUCT_NAME} is purely a client-side media player software application. It does not provide, host, bundle, or distribute any copyrighted media streams or TV channels.
              </p>
              <p>
                Users are solely responsible for providing their own legally obtained M3U playlists and Xtream credentials. The included demo playlist consists exclusively of public domain, open-source Blender Foundation movies, and authorized public test feeds.
              </p>
            </div>

            {/* Same credit as the shell footer, with the full repository URL and
                no link behaviour: a remote cannot open links. */}
            <div
              data-testid="settings-copyright-credit"
              className="pt-3 border-t border-[var(--md-sys-color-outline-variant)] text-xs text-[var(--md-sys-color-outline)] select-text"
            >
              <p>{PRODUCT_COPYRIGHT}</p>
              <p>{PRODUCT_REPOSITORY}</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
