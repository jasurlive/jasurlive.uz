import { useId, type ReactNode } from "react";
import { FiCheck, FiMaximize, FiMinimize } from "react-icons/fi";
import Header from "../components/Header";
import { useTheme } from "../hooks/LOCAL/useTheme";
import { useFullscreen } from "../hooks/LOCAL/useFullscreen";
import { THEME_LABELS, isDarkTheme, type Theme } from "../lib/themes";
import { THEME_ICONS } from "../shared/ThemeIcons";
import "../css/settings.css";

// layout ported from jasurlive/django-react (front/src/pages/Settings.tsx)
// how to use the site: keep in sync when you add shortcuts (see Menu.tsx) or features
const SHORTCUTS = [
  { keys: ["Ctrl", "J"], label: "Next theme" },
  { keys: ["`"], label: "Toggle sidebar" },
  { keys: ["Esc"], label: "Leave fullscreen" },
];

const TIPS: ReactNode[] = [
  "Your theme is saved in this browser.",
  <>
    Type <code>theme sega</code> in the terminal to switch themes from there.
  </>,
  "Page broken? Reload it.",
];

// section = title with a divider line, then its content
function Section({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className={`settings-section ${className}`} aria-labelledby={id}>
      <h2 id={id} className="settings-section-title">{title}</h2>
      {children}
    </section>
  );
}

// a tile that renders in its own palette (data-theme scopes the CSS variables)
function ThemeTile({ t, active, onPick }: { t: Theme; active: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={active} aria-label={THEME_LABELS[t]} className="theme-tile" onClick={onPick}>
      <span className="theme-preview" data-theme={t} aria-hidden="true">
        <span className="theme-preview-side" />
        <span className="theme-preview-body">
          <span className="theme-preview-line is-strong" />
          <span className="theme-preview-line" />
          <span className="theme-preview-chip" />
        </span>
      </span>
      <span className="theme-tile-label">
        {THEME_ICONS[t]}
        {THEME_LABELS[t]}
        {active && <FiCheck className="theme-tile-check" />}
      </span>
    </button>
  );
}

export default function Settings() {
  const { theme, setTheme, themes } = useTheme();
  const { fullscreen, toggleFullscreen, supported } = useFullscreen();

  const groups = [
    { label: "Light", list: themes.filter((th) => !isDarkTheme(th)) },
    { label: "Dark", list: themes.filter(isDarkTheme) },
  ];

  return (
    <main className="page settings">
      <Header title="Settings" />

      <Section title="Display">
        {supported ? (
          <button
            type="button"
            role="switch"
            aria-checked={fullscreen}
            className="settings-card settings-switch"
            onClick={toggleFullscreen}
          >
            <span className="settings-switch-icon">{fullscreen ? <FiMinimize /> : <FiMaximize />}</span>
            <span className="settings-switch-text">
              Fullscreen
              <small>Hide browser bars</small>
            </span>
            <span className="settings-knob" />
          </button>
        ) : (
          <p className="settings-card settings-text">Fullscreen isn't supported in this browser.</p>
        )}
      </Section>

      <Section title="Theme">
        <div role="radiogroup" aria-label="Theme" className="settings-card theme-groups">
          {groups.map((g) => (
            <div key={g.label}>
              <span className="settings-label">{g.label}</span>
              <div className="theme-grid">
                {g.list.map((th) => (
                  <ThemeTile key={th} t={th} active={th === theme} onPick={() => setTheme(th)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Shortcuts" className="settings-shortcuts">
        <ul className="settings-card settings-rows">
          {SHORTCUTS.map((s) => (
            <li key={s.label}>
              <span>{s.label}</span>
              <span className="shortcut-keys">
                {s.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <p className="settings-note">On Mac, use ⌘ instead of Ctrl.</p>
      </Section>

      <Section title="Tips">
        <ol className="settings-card settings-rows tip-list">
          {TIPS.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ol>
      </Section>

      <footer className="settings-footer">
        © 2026 Jasur · <a href="https://jasurlive.uz">jasurlive.uz</a> · Feedback:{" "}
        <a href="https://t.me/jasurlive_bot">@jasurlive_bot</a>
      </footer>
    </main>
  );
}
