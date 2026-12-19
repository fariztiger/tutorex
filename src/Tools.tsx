import { useEffect, useState } from "react";
import {
  ArrowUp,
  RefreshCw,
  FolderPlus,
  FilePlus,
  Download,
  Trash2,
  Undo2,
  Save,
} from "lucide-react";
import Icon from "./Icon";
import { exec, quote, packText, unpack } from "./machine";

export const home = "/root",
  trash = "/root/.Trash";
const join = (dir: string, name: string) =>
  (dir === "/" ? "" : dir) + "/" + name;
const base = (path: string) => path.split("/").pop()!;
function download(name: string, content: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(content);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Files({
  path,
  go,
  edit,
  active,
}: {
  path: string;
  go: (s: string) => void;
  edit: (p: string) => void;
  active: boolean;
}) {
  const [files, list] = useState<string[]>([]),
    [message, msg] = useState(""),
    [selected, select] = useState(""),
    [hidden, show] = useState(false),
    [adding, add] = useState(false);
  const bin = path === trash,
    full = join(path, selected),
    q = quote(full),
    folder = selected.endsWith("/");
  async function refresh() {
    msg("Reading…");
    select("");
    add(false);
    const text = await exec(
      `mkdir -p /root/.Trash; cd ${quote(path)} && ls -1p${hidden ? "A" : ""} | head -300`,
    );
    list(text.split("\n").filter(Boolean));
    msg("");
  }
  useEffect(() => {
    if (active) refresh();
  }, [active, path, hidden]);
  async function action(cmd: string) {
    const err = await exec(cmd);
    if (err) msg(err);
    else refresh();
  }
  async function save() {
    msg("Preparing download…");
    const data = await exec(
      `test -f ${q} && test $(stat -c %s ${q}) -le 131072 && base64 ${q} || echo ERROR`,
    );
    if (data.includes("ERROR"))
      return msg("Download supports regular files up to 128 KiB.");
    download(
      selected,
      new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]),
    );
    msg("");
  }
  return (
    <div className="tool">
      <div className="toolbar">
        <button
          title="Parent folder"
          disabled={path === "/"}
          onClick={() => go(path.slice(0, path.lastIndexOf("/")) || "/")}
        >
          <ArrowUp />
        </button>
        <button title="Refresh" onClick={refresh}>
          <RefreshCw />
        </button>
        <span className="grow truncate">{bin ? "Trash" : path}</span>
        <button title="New folder" onClick={() => add(!adding)}>
          <FolderPlus />
        </button>
        <button
          title="New document"
          onClick={() => edit(join(path, "Untitled.txt"))}
        >
          <FilePlus />
        </button>
      </div>
      {adding && (
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            const name = new FormData(e.currentTarget).get("name") as string;
            action("mkdir " + quote(join(path, name)));
          }}
        >
          <input
            name="name"
            placeholder="Folder name"
            autoFocus
            required
            pattern="[^/]+"
          />
          <button>Create</button>
        </form>
      )}
      <div className="flex grow min-h-0">
        <aside>
          {[home, home + "/Documents", home + "/Downloads", "/", trash].map(
            (p, i) => (
              <button
                key={p}
                className={path === p ? "chosen" : ""}
                onClick={() => go(p)}
              >
                {["Home", "Documents", "Downloads", "File System", "Trash"][i]}
              </button>
            ),
          )}
        </aside>
        <div className="filegrid" onClick={() => select("")}>
          {files.map((f) => (
            <button
              key={f}
              className={f === selected ? "chosen" : ""}
              onClick={(e) => {
                e.stopPropagation();
                if (selected === f)
                  f.endsWith("/")
                    ? go(join(path, f.slice(0, -1)))
                    : edit(join(path, f));
                else select(f);
              }}
            >
              <Icon name={f.endsWith("/") ? "Folder" : "Document"} size={42} />
              {f.replace(/\/$/, "")}
            </button>
          ))}
          {!files.length && !message && <p>Empty folder</p>}
        </div>
      </div>
      <div className="toolbar footer">
        <label>
          <input
            type="checkbox"
            checked={hidden}
            onChange={(e) => show(e.target.checked)}
          />{" "}
          Hidden
        </label>
        <span className="grow truncate" title={message}>
          {message || selected || `${files.length} items`}
        </span>
        {selected && (
          <>
            <button
              onClick={() => (folder ? go(full.slice(0, -1)) : edit(full))}
            >
              Open
            </button>
            {!folder && (
              <button title="Download" onClick={save}>
                <Download />
              </button>
            )}
            {path.startsWith("/root") && selected !== ".Trash/" && (
              <button
                title={bin ? "Restore to Home" : "Move to Trash"}
                onClick={() =>
                  action(
                    `if test -e ${quote(join(bin ? home : trash, selected.replace(/\/$/, "")))}; then echo 'Name already in use'; else mv ${q} ${bin ? home : trash}/; fi`,
                  )
                }
              >
                {bin ? <Undo2 /> : <Trash2 />}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
export function Editor({ path }: { path: string }) {
  const [file, set] = useState(path),
    [text, change] = useState(""),
    [status, msg] = useState("Opening…"),
    [busy, lock] = useState(true);
  useEffect(() => {
    const q = quote(path);
    exec(
      `if ! test -e ${q}; then echo NEW; elif test -f ${q} && test $(stat -c %s ${q}) -le 32768; then head -c 32768 ${q} | base64; else echo ERROR; fi`,
    ).then((data) => {
      if (data === "ERROR\n")
        return msg("Only regular text files up to 32 KiB can be opened.");
      if (data !== "NEW\n") change(unpack(data));
      msg(data === "NEW\n" ? "New file" : "");
      lock(false);
    });
  }, [path]);
  async function save() {
    if (!file.startsWith("/") || file.includes("\n"))
      return msg("Enter an absolute path.");
    const data = packText(text);
    if (data.length > 43692) return msg("32 KiB limit");
    lock(true);
    msg("Saving…");
    let err = await exec(": >/tmp/.editing");
    for (let i = 0; !err && i < data.length; i += 512)
      err = await exec(
        `echo ${data.slice(i, i + 512)} | base64 -d >>/tmp/.editing`,
      );
    if (!err) err = await exec(`cat /tmp/.editing >${quote(file)}`);
    msg(err || "Saved");
    lock(false);
  }
  return (
    <div className="tool">
      <div className="toolbar">
        <input
          className="grow min-w-0"
          value={file}
          onChange={(e) => set(e.target.value)}
        />
        <button disabled={busy} onClick={save}>
          <Save /> Save
        </button>
        <button
          title="Download"
          onClick={() => download(base(file), new Blob([text]))}
        >
          <Download />
        </button>
      </div>
      <textarea
        spellCheck={false}
        readOnly={busy}
        value={text}
        onChange={(e) => {
          change(e.target.value);
          msg("Modified");
        }}
        onKeyDown={(e) => {
          if (e.ctrlKey && e.key === "s") {
            e.preventDefault();
            if (!busy) save();
          }
        }}
      />
      <div className="toolbar footer">
        {status || "Plain text"}
        <span className="ml-auto">{text.length} characters</span>
      </div>
    </div>
  );
}
export function Monitor() {
  const [stats, set] = useState("");
  useEffect(() => {
    let run = true;
    async function poll() {
      const data = await exec("free -m; echo; uptime; echo; ps | head -40");
      if (run) {
        set(data);
        setTimeout(() => {
          if (run) poll();
        }, 2000);
      }
    }
    poll();
    return () => {
      run = false;
    };
  }, []);
  return (
    <pre className="overflow-auto p-5 h-full text-sm">
      {stats || "Reading Debian system statistics…"}
    </pre>
  );
}
