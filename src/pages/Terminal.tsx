import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import "../css/terminal.css";
import Neofetch from "../components/Neofetch";
import { experience, profile, projects, quotes, skills, social } from "../data/site";
import { awards, talks } from "../data/content";
import { navigate, previousPage } from "../hooks/LOCAL/useRoute";
import { setTheme } from "../hooks/LOCAL/useTheme";
import { THEMES, isTheme } from "../lib/themes";

type Line = { text: string; href?: string; kind?: "cmd" | "err" | "ok" | "dir" | "fetch" };

// same as my bash PS1: "\u@\h \w$(git_branch)❯ " (colors in terminal.css)
const Prompt = () => (
  <span className="term-prompt">
    <span className="ps-user">guest@jasurlive.uz</span> <span className="ps-path">~</span>
    <span className="ps-git">(main)</span>
    <span className="ps-arrow">❯</span>{" "}
  </span>
);

// back to the page you opened the terminal from
const leave = () => navigate(previousPage("/terminal"));
const PAGES = ["home", "resume", "awards", "blogs", "playlist", "settings"];
const LINKS = [...projects, ...social];

const out = (...rows: string[]): Line[] => rows.map((text) => ({ text }));
const link = (text: string, href: string): Line => ({ text, href });

// typed: the result is typed out letter by letter instead of printed at once
type Command = { desc: string; typed?: boolean; run: (args: string[]) => Line[] | void };

// typing speed of the results (1 word = 5 letters)
const WPM = 250;
const LETTER_MS = 60_000 / (WPM * 10);

type Typing = { rows: Line[]; shown: number };
const typedSoFar = ({ rows, shown }: Typing): Line[] => {
  const result: Line[] = [];
  for (const l of rows) {
    if (shown <= 0) break;
    const letters = [...l.text]; // whole emojis, not halves
    result.push({ ...l, text: letters.slice(0, shown).join("") });
    shown -= letters.length;
  }
  return result;
};

const commands: Record<string, Command> = {
  help: {
    desc: "list commands",
    run: () =>
      Object.entries(commands).map(([name, c]) => ({
        text: `  ${name.padEnd(10)} ${c.desc}`,
      })),
  },
  whoami: { desc: "who is Jasur", typed: true, run: () => out(profile.name, profile.role, "", profile.about) },
  resume: {
    desc: "work & education",
    typed: true,
    run: () => experience.map((e) => ({ text: `${e.icon} ${e.date.padEnd(20)} ${e.title}` })),
  },
  skills: { desc: "tools I use", typed: true, run: () => out(skills.join(" · ")) },
  projects: {
    desc: "web projects",
    typed: true,
    run: () => [
      ...projects.map((p) => link(`  ${p.name.padEnd(12)} ${p.title}`, p.url)),
      { text: "tip: open <name>", kind: "ok" },
    ],
  },
  awards: { desc: "certificates", run: () => awards.map((a) => ({ text: `🏅 ${a.date.padEnd(9)} ${a.title}` })) },
  talks: { desc: "speeches & interviews", run: () => talks.map((t) => link(`🎤 ${t.date.padEnd(9)} ${t.title}`, t.url)) },
  social: {
    desc: "find me online",
    run: () => social.map((s) => link(`  ${s.name.padEnd(10)} ${s.url}`, s.url)),
  },
  open: {
    desc: "open <project|social>",
    run: ([name]) => {
      const item = LINKS.find((l) => l.name === name?.toLowerCase());
      if (!item) return [{ text: `open: '${name ?? ""}' not found. try 'projects' or 'social'`, kind: "err" }];
      window.open(item.url, "_blank", "noopener");
      return [{ text: `opening ${item.url} ...`, kind: "ok" }];
    },
  },
  cd: {
    desc: `go to page: ${PAGES.join(" | ")}`,
    run: ([page = "home"]) => {
      const p = page.replace(/^\/|\/$/g, "").toLowerCase();
      if (p === "~" || p === "home" || p === "") return navigate("/");
      if (!PAGES.includes(p)) return [{ text: `cd: no such page: ${page}`, kind: "err" }];
      navigate(`/${p}`);
    },
  },
  // folders as name/, like _ls in my bashrc
  ls: { desc: "list pages", run: () => [{ text: PAGES.map((p) => `${p}/`).join("  "), kind: "dir" }] },
  playlist: {
    desc: "open my music player (playlistGo)",
    run: () => {
      navigate("/playlist");
      return [{ text: "♫ opening playlist ...", kind: "ok" }];
    },
  },
  wisdom: { desc: "random wisdom", typed: true, run: () => [{ text: randomQuote(), kind: "ok" }] },
  theme: {
    desc: `switch theme: ${THEMES.join(" | ")}`,
    run: ([name]) => {
      const current = document.documentElement.dataset.theme;
      const next = name?.toLowerCase() ?? THEMES[(THEMES.indexOf(current as never) + 1) % THEMES.length];
      if (!isTheme(next)) return [{ text: `theme: unknown '${name}'. try ${THEMES.join(", ")}`, kind: "err" }];
      setTheme(next);
      return [{ text: `theme: ${next}`, kind: "ok" }];
    },
  },
  neofetch: { desc: "system info", run: () => [{ text: "", kind: "fetch" }] },
  date: { desc: "current date", run: () => out(new Date().toString()) },
  echo: { desc: "print text", run: (args) => out(args.join(" ")) },
  history: { desc: "command history", run: () => [] },
  sudo: { desc: "try it", run: () => [{ text: "nice try 😏 guest is not in the sudoers file.", kind: "err" }] },
  clear: { desc: "clear screen (ctrl+l)", run: () => [] },
  exit: { desc: "close the terminal", run: () => leave() },
};

const NAMES = Object.keys(commands);
const randomQuote = () => quotes[Math.floor(Math.random() * quotes.length)];
const WELCOME: Line[] = [
  { text: `Last login: ${new Date().toString().slice(0, 24)} on pts/0` },
  { text: "type 'help' to see commands. tab completes, ↑/↓ for history, esc closes." },
  { text: "" },
];

export default function Terminal() {
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && leave();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [lines, setLines] = useState<Line[]>(WELCOME);
  const [typing, setTyping] = useState<Typing | null>(null);
  const [input, setText] = useState("");
  const [caret, setCaret] = useState(0);
  // changes the input and moves the block cursor (to the end by default)
  const setInput = (text: string, at = text.length) => {
    setText(text);
    setCaret(at);
  };
  const [past, setPast] = useState<string[]>([]);
  const [pos, setPos] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);

  // keep the input above the on-screen keyboard on phones
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => {
      rootRef.current?.style.setProperty("--term-h", `${vv.height}px`);
      endRef.current?.scrollIntoView({ block: "end" });
    };
    fit();
    vv.addEventListener("resize", fit);
    return () => vv.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lines, typing]);

  // types the next letters, then moves the finished result into lines
  useEffect(() => {
    if (!typing) return;
    const { rows, shown } = typing;
    const letters = rows.flatMap((l) => [...l.text]);
    const t = setTimeout(() => {
      if (shown < letters.length) {
        let next = shown + 1;
        while (letters[next - 1] === " " && letters[next] === " ") next++; // column gaps in one go
        return setTyping({ rows, shown: next });
      }
      setLines((l) => [...l, ...rows]);
      setTyping(null);
    }, LETTER_MS);
    return () => clearTimeout(t);
  }, [typing]);

  const run = (raw: string) => {
    const cmd = raw.trim();
    const [name = "", ...args] = cmd.split(/\s+/);
    const echo: Line = { text: cmd, kind: "cmd" };

    if (cmd) setPast((p) => [...p, cmd]);
    setPos(-1);
    setInput("");

    // still typing the last result? print the rest of it now
    if (typing) {
      setLines((l) => [...l, ...typing.rows]);
      setTyping(null);
      if (!cmd) return; // just Enter: skip the typing
    }

    if (name === "clear") return setLines([]);
    if (name === "history") {
      return setLines((l) => [...l, echo, ...past.map((h, i) => ({ text: `${String(i + 1).padStart(4)}  ${h}` }))]);
    }

    const command = commands[name.toLowerCase()];
    const result: Line[] = !cmd
      ? []
      : command
        ? (command.run(args) ?? [])
        : [{ text: `bash: ${name}: command not found. type 'help'`, kind: "err" }];

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (command?.typed && !still) {
      setLines((l) => [...l, echo]);
      return setTyping({ rows: result, shown: 0 });
    }
    setLines((l) => [...l, echo, ...result]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") return run(input);

    if (e.key === "Tab") {
      e.preventDefault();
      const [first, second] = input.split(" ");
      const pool = second === undefined ? NAMES : first === "cd" ? PAGES : first === "open" ? LINKS.map((l) => l.name) : first === "theme" ? [...THEMES] : [];
      const word = second ?? first;
      const hits = pool.filter((n) => n.startsWith(word));
      if (hits.length === 1) setInput(second === undefined ? hits[0] + " " : `${first} ${hits[0]}`);
      else if (hits.length > 1) setLines((l) => [...l, { text: input, kind: "cmd" }, { text: hits.join("  ") }]);
      return;
    }

    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (!past.length) return;
      const next =
        e.key === "ArrowUp"
          ? pos === -1 ? past.length - 1 : Math.max(0, pos - 1)
          : pos === -1 ? -1 : pos + 1 >= past.length ? -1 : pos + 1;
      setPos(next);
      setInput(next === -1 ? "" : past[next]);
      return;
    }

    if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setTyping(null);
      setLines([]);
    }
  };

  return (
    <main className="term" ref={rootRef} onClick={() => window.getSelection()?.isCollapsed && inputRef.current?.focus()}>
      <div className="term-window">
        <div className="term-body">
          {[...lines, ...(typing ? typedSoFar(typing) : [])].map((l, i) =>
            l.href ? (
              <a key={i} className="term-line term-link" href={l.href} target="_blank" rel="noreferrer">
                {l.text}
              </a>
            ) : l.kind === "fetch" ? (
              <Neofetch key={i} />
            ) : l.kind === "cmd" ? (
              <div key={i} className="term-line term-cmd">
                <Prompt />{l.text}
              </div>
            ) : (
              <div key={i} className={`term-line ${l.kind ? `term-${l.kind}` : ""}`}>
                {l.text || " "}
              </div>
            ),
          )}

          <div className={`term-input ${typing ? "term-busy" : ""}`} ref={endRef}>
            <Prompt />
            {/* the real input is invisible: the text and kitty's block cursor are drawn below */}
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value, e.target.selectionStart ?? undefined)}
              onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? input.length)}
              onKeyDown={onKeyDown}
              autoFocus
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              aria-label="terminal input"
            />
            <span className="term-typed" aria-hidden="true">
              {input.slice(0, caret)}
              <span className="term-cursor">{input[caret] ?? " "}</span>
              {input.slice(caret + 1)}
            </span>
          </div>
        </div>
      </div>

      <div className="term-keys">
        {["help", "whoami", "playlist", "wisdom", "projects", "resume", "social", "theme", "clear", "exit"].map((k) => (
          <button key={k} onClick={() => run(k)}>{k}</button>
        ))}
      </div>
    </main>
  );
}
