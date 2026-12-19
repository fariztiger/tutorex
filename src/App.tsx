import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Power,
  Maximize,
  Minimize,
  Minus,
  Square,
  X,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Save,
  History,
  Trash2,
  Search,
  TerminalSquare,
} from "lucide-react";
import Icon, { type AppName } from "./Icon";
import { Editor, Files, Monitor, home, trash } from "./Tools";
import {
  checkpoint,
  mount,
  focus,
  resize,
  pause,
  clear,
  send,
} from "./machine";
const apps: AppName[] = [
  "Files",
  "Terminal",
  "Text Editor",
  "System Monitor",
  "Settings",
];
const positions: Record<AppName, number> = {
  Terminal: 0,
  Files: 1,
  "Text Editor": 2,
  "System Monitor": 3,
  Settings: 4,
};
function Clock() {
  const [date, set] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <time title={date.toDateString()}>
      {date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      })}
      <span>
        {date.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        })}
      </span>
    </time>
  );
}
function WindowFrame({
  app,
  visible,
  active,
  level,
  open,
  hide,
  close,
  children,
}: {
  app: AppName;
  visible: boolean;
  active: boolean;
  level: number;
  open: () => void;
  hide: () => void;
  close: () => void;
  children: React.ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null),
    [max, maximize] = useState(false),
    [pos, move] = useState<{ left: number; top: number } | null>(null);
  const drag = useRef<number[]>([]);
  useEffect(() => {
    const reset = () => move(null);
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, []);
  const i = positions[app];
  return (
    <section
      ref={frame}
      className={
        "window " +
        (active ? "active " : "") +
        (max ? "max " : "") +
        (pos ? "moved " : "") +
        (app === "Terminal" ? "shell" : "")
      }
      style={{
        zIndex: level,
        visibility: visible ? "visible" : "hidden",
        ...(!max && (pos || { marginLeft: i * 18, marginTop: i * 12 })),
      }}
      onPointerDown={open}
    >
      <div
        className="titlebar"
        onDoubleClick={() => maximize(!max)}
        onPointerDown={(e) => {
          if (max || e.button !== 0) return;
          const rect = frame.current!.getBoundingClientRect();
          drag.current = [e.clientX - rect.x, e.clientY - rect.y];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (
            !e.currentTarget.hasPointerCapture(e.pointerId) ||
            !drag.current.length
          )
            return;
          move({
            left: Math.min(
              innerWidth - frame.current!.offsetWidth,
              Math.max(0, e.clientX - drag.current[0]),
            ),
            top: Math.min(
              innerHeight - 85,
              Math.max(40, e.clientY - drag.current[1]),
            ),
          });
        }}
        onPointerUp={() => (drag.current = [])}
      >
        {app === "Terminal" ? (
          <TerminalSquare size={19} strokeWidth={2} />
        ) : (
          <Icon name={app} size={21} />
        )}
        <b>{app}</b>
        <div
          className="controls"
          onDoubleClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button title="Minimize" onClick={hide}>
            <Minus size={16} />
          </button>
          <button
            title={max ? "Restore" : "Maximize"}
            onClick={() => {
              open();
              maximize(!max);
            }}
          >
            {max ? <Copy size={14} /> : <Square size={13} />}
          </button>
          <button className="close" title="Close" onClick={close}>
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="body">{children}</div>
    </section>
  );
}
function App() {
  const [order, stack] = useState<AppName[]>(["Terminal"]),
    [minimized, minimize] = useState<AppName[]>([]),
    [menu, toggle] = useState(""),
    [status, setStatus] = useState("Starting"),
    [path, go] = useState(home),
    [doc, write] = useState(home + "/Untitled.txt"),
    [query, search] = useState(""),
    [full, fullscreen] = useState(false),
    [sound, volume] = useState(true),
    [shade, dim] = useState(0),
    [font, setFont] = useState(
      innerWidth < 600 ? 12 : innerWidth < 1200 ? 14 : 15,
    ),
    [wall, wallpaper] = useState(0);
  const el = useRef<HTMLDivElement>(null),
    paused = status === "Paused";
  const top = order.filter((a) => !minimized.includes(a)).slice(-1)[0];
  function open(a: AppName) {
    toggle("");
    minimize((old) => old.filter((b) => b !== a));
    stack((old) =>
      old[old.length - 1] === a ? old : [...old.filter((b) => b !== a), a],
    );
    if (a === "Terminal") setTimeout(focus);
  }
  const hide = (a: AppName) => minimize((old) => [...old, a]);
  function files(dir: string) {
    go(dir);
    open("Files");
  }
  function edit(p: string) {
    write(p);
    open("Text Editor");
  }
  function menuClick(id: string) {
    search("");
    toggle(menu === id ? "" : id);
  }
  function switchScreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else
      document.documentElement
        .requestFullscreen?.()
        .catch(() => toggle("screen"));
  }
  async function freeze() {
    await pause(!paused);
    setStatus(paused ? "Running" : "Paused");
    toggle("");
  }
  useEffect(() => {
    const screen = () => fullscreen(!!document.fullscreenElement);
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") toggle("");
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        open("Terminal");
      }
    }
    document.addEventListener("fullscreenchange", screen);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", screen);
      document.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    const node = el.current!;
    mount(node, font, setStatus);
    let live = true;
    const fit = () => {
      if (live) resize(font);
    };
    document.fonts.ready.then(fit);
    const obs = new ResizeObserver(fit);
    obs.observe(node);
    fit();
    return () => {
      live = false;
      obs.disconnect();
    };
  }, [font]);
  const [message, notify] = useState(""),
    [saving, block] = useState(false);
  async function snapshot(action: "save" | "restore" | "delete") {
    block(true);
    toggle("");
    notify("");
    try {
      await checkpoint(action);
      if (action === "restore") {
        stack(["Terminal"]);
        minimize([]);
        focus();
      }
      notify(
        action === "save"
          ? "Checkpoint saved on this device."
          : action === "restore"
            ? "Checkpoint restored."
            : "Local checkpoint deleted.",
      );
    } catch (e) {
      notify(
        e instanceof Error
          ? e.message
          : "Checkpoint failed. Check browser storage.",
      );
    } finally {
      block(false);
      window.setTimeout(() => notify(""), 4000);
    }
  }
  const filtered = apps.filter((a) =>
    a.toLowerCase().includes(query.toLowerCase()),
  );
  const settings = (
    <div className="settings">
      <div className="flex items-center gap-4">
        <img src="/debian.svg" width="36" />
        <div>
          <h2>Debian GNU/Linux 12</h2>Bookworm · Linux 6.1 · v86 WebAssembly
        </div>
      </div>
      <p>
        256 MiB RAM · 1 virtual CPU · Offline, in-memory session. Use the power
        menu to save a local checkpoint before restarting.
      </p>
      <label>
        Wallpaper
        <select value={wall} onChange={(e) => wallpaper(+e.target.value)}>
          <option value={0}>Alpine Sunset</option>
          <option value={1}>Blue Hour</option>
          <option value={2}>Golden Haze</option>
        </select>
      </label>
      <label>
        Wallpaper dimming
        <input
          type="range"
          value={shade}
          max="80"
          onChange={(e) => dim(+e.target.value)}
        />
      </label>
      <label>
        Terminal text size · {font}px
        <input
          type="range"
          min="11"
          max="22"
          value={font}
          onChange={(e) => setFont(+e.target.value)}
        />
      </label>
      <label>
        Terminal bell
        <input
          type="checkbox"
          checked={sound}
          onChange={() => volume(!sound)}
        />
      </label>
      <button
        onClick={() => {
          clear();
          open("Terminal");
        }}
      >
        Clear terminal
      </button>
    </div>
  );
  useEffect(() => {
    const bell = () => {
      if (!sound) return;
      const audio = new AudioContext(),
        osc = audio.createOscillator(),
        gain = audio.createGain();
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + 0.1);
      osc.onended = () => audio.close();
    };
    window.addEventListener("bell", bell);
    return () => window.removeEventListener("bell", bell);
  }, [sound]);
  return (
    <main onPointerDown={() => toggle("")}>
      <div
        className="wallpaper"
        style={{
          filter: `brightness(${100 - shade}%) hue-rotate(${[0, -46, 32][wall]}deg)`,
        }}
      />
      <header onPointerDown={(e) => e.stopPropagation()}>
        <div className="left">
          <button className="brand" onClick={() => menuClick("apps")}>
            <img src="/debian.svg" alt="" />
            Debian
          </button>
          <i />
          <button className="appsButton" onClick={() => menuClick("apps")}>
            Applications <ChevronDown size={14} />
          </button>
        </div>
        <Clock />
        <div className="right">
          <button className="running" onClick={() => menuClick("vm")}>
            <u className={status === "Running" ? "green" : ""} />
            <span>{status}</span>
          </button>
          <i />
          <button
            title={full ? "Exit fullscreen" : "Fullscreen"}
            onClick={switchScreen}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
          <button
            title={sound ? "Mute terminal bell" : "Unmute terminal bell"}
            onClick={() => volume(!sound)}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button title="Power" onClick={() => menuClick("vm")}>
            <Power />
          </button>
        </div>
      </header>
      <div className="shortcuts">
        {["Home", "File System", "README.txt"].map((n, i) => (
          <button
            key={n}
            onClick={() =>
              i === 2 ? edit(home + "/README.txt") : files(i ? "/" : home)
            }
          >
            <Icon name={n} size={49} />
            <span>{n}</span>
          </button>
        ))}
      </div>
      {apps.map((app) => {
        const level = order.indexOf(app),
          visible = level >= 0 && !minimized.includes(app);
        if (app !== "Terminal" && level < 0) return null;
        return (
          <WindowFrame
            key={app}
            app={app}
            visible={visible}
            active={app === top}
            level={level + 5}
            open={() => open(app)}
            hide={() => hide(app)}
            close={() => stack((o) => o.filter((a) => a !== app))}
          >
            {app === "Terminal" ? (
              <>
                <div ref={el} className="terminalHost" />
                <div className="mobileKeys">
                  {["Esc", "Tab", "Ctrl+C", "↑", "↓", "←", "→"].map(
                    (key, i) => (
                      <button
                        key={key}
                        onClick={() => {
                          send(
                            [
                              "\x1b",
                              "\t",
                              "\x03",
                              "\x1b[A",
                              "\x1b[B",
                              "\x1b[D",
                              "\x1b[C",
                            ][i],
                          );
                          focus();
                        }}
                      >
                        {key}
                      </button>
                    ),
                  )}
                </div>
              </>
            ) : app === "Files" ? (
              <Files active={top === app} path={path} go={go} edit={edit} />
            ) : app === "Text Editor" ? (
              <Editor key={doc} path={doc} />
            ) : app === "System Monitor" ? (
              visible && <Monitor />
            ) : (
              settings
            )}
          </WindowFrame>
        );
      })}
      <nav onPointerDown={(e) => e.stopPropagation()}>
        {["Applications", ...apps, "Trash"].map((a, i) => (
          <button
            key={a}
            aria-label={a}
            className={
              (order.includes(a as AppName) ? "opened " : "") +
              (top === a ? "current" : "")
            }
            onClick={() => {
              if (i === 0) return menuClick("dock");
              toggle("");
              if (a === "Trash") files(trash);
              else if (a === top) hide(a);
              else open(a as AppName);
            }}
          >
            <Icon name={a} size={i === 0 ? 42 : 49} />
            <span>{a}</span>
          </button>
        ))}
      </nav>
      {(menu === "apps" || menu === "dock") && (
        <div
          className={"popup launcher " + menu}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <label>
            <Search size={17} />
            <input
              autoFocus
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Find applications"
              onKeyDown={(e) => {
                if (e.key === "Enter" && filtered[0]) open(filtered[0]);
              }}
            />
          </label>
          {filtered.map((a) => (
            <button key={a} onClick={() => open(a)}>
              <Icon name={a} size={32} />
              {a}
            </button>
          ))}
          {!filtered.length && <p>No applications found</p>}
        </div>
      )}
      {menu === "vm" && (
        <div className="popup vm" onPointerDown={(e) => e.stopPropagation()}>
          <strong>Debian 12 · {status}</strong>
          <p>WebAssembly · 256 MiB RAM</p>
          <button disabled={!paused && status !== "Running"} onClick={freeze}>
            {paused ? <Play /> : <Pause />}
            {paused ? "Resume" : "Pause"} session
          </button>
          <button
            disabled={status !== "Running"}
            onClick={() => toggle("save")}
          >
            <Save />
            Save checkpoint
          </button>
          <button
            disabled={status !== "Running"}
            onClick={() => toggle("restore")}
          >
            <History />
            Restore checkpoint
          </button>
          <button onClick={() => toggle("delete")}>
            <Trash2 />
            Delete checkpoint
          </button>
          <button onClick={() => toggle("restart")}>
            <RotateCcw />
            Restart Debian
          </button>
        </div>
      )}
      {["save", "restore", "delete"].map(
        (action) =>
          menu === action && (
            <div className="paused" key={action}>
              <div className="popup" onPointerDown={(e) => e.stopPropagation()}>
                <strong className="capitalize">{action} checkpoint?</strong>
                <p>
                  {action === "save"
                    ? "Save Debian memory, files and terminal history in this browser, replacing any earlier checkpoint. Save editor changes first."
                    : action === "restore"
                      ? "This replaces the current Debian session and closes desktop apps. Unsaved changes will be lost."
                      : "Remove the saved session from this browser. The running session is unaffected."}
                </p>
                <button
                  className="capitalize"
                  onClick={() =>
                    snapshot(action as "save" | "restore" | "delete")
                  }
                >
                  {action}
                </button>
                <button onClick={() => toggle("")}>Cancel</button>
              </div>
            </div>
          ),
      )}
      {saving && (
        <div className="paused">
          <div className="popup">Updating checkpoint…</div>
        </div>
      )}
      {message && <div className="popup vm">{message}</div>}
      {paused && !menu && (
        <div className="paused">
          <button onClick={freeze}>
            <Play />
            Resume Debian
          </button>
        </div>
      )}
      {(menu === "restart" || menu === "screen") && (
        <div className="paused">
          <div className="popup" onPointerDown={(e) => e.stopPropagation()}>
            {menu === "restart" ? (
              <>
                <strong>Restart Debian?</strong>
                <p>Unsaved work and all files in this session will be lost.</p>
                <button onClick={() => location.reload()}>Restart</button>
              </>
            ) : (
              <p>
                Fullscreen is unavailable in this browser frame. Try opening the
                desktop in a new tab.
              </p>
            )}
            <button onClick={() => toggle("")}>Cancel</button>
          </div>
        </div>
      )}
    </main>
  );
}
export default App;
