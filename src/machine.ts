/// <reference types="vite/client" />
/// <reference lib="es2021.string" />
import { V86 } from "v86";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import welcome from "./welcome.txt?raw";
import "@xterm/xterm/css/xterm.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-700.css";

const encode = (s: string) => new TextEncoder().encode(s);
export const quote = (s: string) => "'" + s.replaceAll("'", "'\\''") + "'";
export const packText = (s: string) =>
  btoa(Array.from(encode(s), (n) => String.fromCharCode(n)).join(""));
export const unpack = (s: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const term = new Terminal({
  allowTransparency: true,
  fontFamily: '"JetBrains Mono", monospace',
  fontSize: 15,
  lineHeight: 1.16,
  cursorBlink: false,
  cursorInactiveStyle: "block",
  scrollback: 5000,
  theme: {
    background: "#00000000",
    foreground: "#f5effb",
    cursor: "#f8edf9",
    green: "#89e6b0",
    brightGreen: "#89e6b0",
    brightBlue: "#89bdff",
    magenta: "#ff719c",
    brightMagenta: "#ff719c",
    selectionBackground: "#9477b875",
  },
});
const fit = new FitAddon();
term.loadAddon(fit);
let vm: V86,
  started = false,
  pending = "",
  output: number[] = [],
  bridge: number[] = [],
  finish: (v: string) => void;
let readyResolve: () => void;
const ready = new Promise<void>((r) => (readyResolve = r));
let queue = ready;
export function exec(cmd: string) {
  const next = queue.then(
    () =>
      new Promise<string>((resolve) => {
        finish = resolve;
        vm.serial_send_bytes(1, encode(cmd + "\n"));
      }),
  );
  queue = next.then(() => {});
  return next;
}
export async function pause(freeze: boolean) {
  await ready;
  if (freeze) await vm.stop();
  else await vm.run();
}
export function focus() {
  term.focus();
}
export function send(data: string) {
  if (!started) pending += data;
  else vm.serial_send_bytes(0, encode(data));
}
export function clear() {
  term.clear();
  send("\x0c");
}
export function resize(size: number) {
  if (!term.element?.clientWidth) return;
  term.options.fontSize = size;
  fit.fit();
}
export function mount(
  el: HTMLElement,
  size: number,
  setStatus: (s: string) => void,
) {
  if (term.element) return;
  term.open(el);
  resize(size);
  term.focus();
  const compact = term.cols < 68;
  let banner = welcome;
  if (compact)
    banner =
      welcome
        .split("\n")
        .map((l) => l.substring(l.indexOf("\x1b[0m") + 4))
        .filter((l) => l.trim())
        .join("\n") + "\n\n";
  const prompt = "\x1b[1;32mroot@debian\x1b[0m:\x1b[1;34m~\x1b[0m# ";
  term.write(
    prompt +
      "neofetch\r\n" +
      banner.replaceAll("\n", "\r\n") +
      prompt +
      "\x1b[?2004h",
  );
  term.onData(send);
  term.onBell(() => window.dispatchEvent(new Event("bell")));
  term.attachCustomKeyEventHandler((e) => {
    if (e.type === "keydown" && e.ctrlKey && e.shiftKey && e.code === "KeyC") {
      navigator.clipboard?.writeText(term.getSelection());
      return false;
    }
    return true;
  });
  let timer = 0;
  const dimensions = () => {
    clearTimeout(timer);
    timer = window.setTimeout(
      () => exec(`stty rows ${term.rows} cols ${term.cols} </dev/ttyS0`),
      100,
    );
  };
  term.onResize(dimensions);
  dimensions();
  async function start() {
    const res = await fetch("/vm/debian.bin");
    if (!res.ok || !res.body) throw Error("Missing Debian state");
    const buffer = await new Response(
      res.body.pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
    vm = new V86({
      wasm_path: "/vm/v86.wasm",
      initial_state: { buffer },
      memory_size: 256 << 20,
      disable_speaker: true,
      disable_keyboard: true,
      disable_mouse: true,
      uart1: true,
      autostart: true,
    });
    vm.add_listener("serial0-output-byte", (b) => {
      output.push(b);
      if (output.length === 1)
        setTimeout(() => {
          term.write(new Uint8Array(output));
          output = [];
        }, 8);
    });
    vm.add_listener("serial1-output-byte", (b) => {
      if (b === 30) {
        finish?.(new TextDecoder().decode(new Uint8Array(bridge)));
        bridge = [];
      } else bridge.push(b);
    });
    vm.add_listener("emulator-started", () => {
      if (started) return;
      started = true;
      readyResolve();
      setStatus("Running");
      send(pending);
      pending = "";
      exec(`date -s @${Math.floor(Date.now() / 1000)} >/dev/null`);
    });
  }
  start().catch((e) => {
    console.error(e);
    setStatus("Boot failed");
  });
}

import { SerializeAddon } from "@xterm/addon-serialize";
const serializer = new SerializeAddon();
term.loadAddon(serializer);
type Snapshot = { state: ArrayBuffer; screen: string };
async function checkpointStore(
  action: "save" | "restore" | "delete",
  value?: Snapshot,
) {
  const db = await new Promise<IDBDatabase>((ok, fail) => {
    const request = indexedDB.open("debian-v86-494", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("session");
    request.onsuccess = () => ok(request.result);
    request.onerror = () => fail(request.error);
  });
  try {
    return await new Promise<Snapshot | undefined>((ok, fail) => {
      const tx = db.transaction(
        "session",
        action === "restore" ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("session");
      const req =
        action === "restore"
          ? store.get(1)
          : action === "delete"
            ? store.delete(1)
            : store.put(value, 1);
      tx.oncomplete = () => ok(action === "restore" ? req.result : undefined);
      tx.onabort = () => fail(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function checkpoint(action: "save" | "restore" | "delete") {
  if (action === "delete") {
    await checkpointStore(action);
    return;
  }
  const saved = action === "restore" ? await checkpointStore(action) : null;
  if (action === "restore" && !saved)
    throw Error("No checkpoint found in this browser.");
  await queue;
  await vm.stop();
  try {
    await new Promise((r) => setTimeout(r, 30));
    if (saved) {
      await vm.restore_state(saved.state);
      term.reset();
      term.clear();
      term.write(saved.screen);
    } else
      await checkpointStore("save", {
        state: await vm.save_state(),
        screen: serializer.serialize({ scrollback: 500 }),
      });
  } finally {
    await vm.run();
  }
  if (saved) await exec(`stty rows ${term.rows} cols ${term.cols} </dev/ttyS0`);
}
