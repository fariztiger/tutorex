# Debian WebAssembly Desktop

Run `npm install` and `npm run dev` to develop, or `npm run build` and `npm run preview` to serve the production build. Serve the **entire** dist directory from the site root, including vm/ and the wallpaper. The VM requires WebAssembly and DecompressionStream. No server-side VM or remote terminal connection is required.

## Environment

The React desktop wraps a real v86 x86 virtual machine. Debian 12.15 i386 boots from a pre-initialized RAM snapshot with the Debian 6.1.0-50-686 installer kernel, Bash, Nano and BusyBox utilities. The desktop uses xterm.js on ttyS0 and a second serial channel for files and process information. The windowing interface is implemented in the browser, not a guest X11 or GNOME installation. This compact guest does not include networking, apt or a persistent virtual disk. The terminal runs as root inside the guest. Use this for local experiments, not as a security boundary or for handling secrets.

Use the power menu to save one local checkpoint (VM memory and terminal, not unsaved GUI buffers) to IndexedDB. Restore manually after reopening the page. This is unencrypted browser storage; deleting site data or browser eviction removes it. Use downloads for important files. The editor handles 32 KiB text files and Files exports regular files up to 128 KiB. Ctrl+Alt+T focuses the terminal; Ctrl+Shift+C copies selected terminal text.

## Runtime sources

- v86 0.5.494, https://github.com/copy/v86 (BSD-2-Clause, public/vm/LICENSE). The WebAssembly binary, saved state format and JS library must stay matched. SeaBIOS and VGA BIOS used to boot the guest are from the v86 bios directory.
- Debian binaries from https://deb.debian.org/debian/ (bookworm/main): installer-i386 netboot linux, base-files, busybox-static, bash, libc6, libtinfo6, nano, libncursesw6 and ncurses-base. Debian package notices in /usr/share/doc and /usr/share/common-licenses inside the guest. Source packages: https://sources.debian.org/ and https://snapshot.debian.org/ (Linux 6.1.176-1, GPL-2.0). When redistributing binaries, provide corresponding source as required by the package licenses.
- Debian open use logo from https://www.debian.org/logos/. Independent web desktop, not an official Debian product.
