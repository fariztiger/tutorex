import { useId } from "react";
import { Settings, House, Trash2 } from "lucide-react";
export type AppName =
  "Terminal" | "Files" | "Text Editor" | "System Monitor" | "Settings";
export default function Icon({
  name,
  size = 48,
}: {
  name: string;
  size?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const tile = (a: string, b: string) => (
    <>
      <defs>
        <linearGradient id={uid} x2="0" y2="100%">
          <stop stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="13"
        fill={`url(#${uid})`}
        stroke="#ffffff75"
        strokeWidth="1.5"
      />
    </>
  );
  const folder = ["Files", "Home", "Folder"].includes(name);
  return (
    <svg
      style={{ flexShrink: 0, filter: "drop-shadow(0 2px 2px #100b2340)" }}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {folder ? (
        <>
          <defs>
            <linearGradient id={uid} x2="0" y2="100%">
              <stop stopColor="#87dfff" />
              <stop offset="1" stopColor="#3984f4" />
            </linearGradient>
          </defs>
          <path
            d="M2 49V13Q2 7 8 7H21L28 13H55Q62 13 62 20V49Z"
            fill="#3379dc"
            stroke="#95ccff"
          />
          <rect x="6" y="16" width="52" height="26" rx="4" fill="#d9f6ff" />
          <path
            d="M2 25Q2 20 7 20H57Q62 20 62 25V50Q62 56 56 56H8Q2 56 2 50Z"
            fill={`url(#${uid})`}
            stroke="#b0e6ff"
            strokeWidth="1.2"
          />
          {name !== "Folder" && (
            <House
              x={20}
              y={25}
              width={24}
              height={24}
              stroke="#f2faff"
              fill="#ecfbff"
              strokeWidth={1.4}
            />
          )}
          <path d={name !== "Folder" ? "M29 47V39H35V47" : ""} fill="#59a4f9" />
        </>
      ) : name === "Terminal" ? (
        <>
          {tile("#454352", "#141420")}
          <rect
            x="7"
            y="7"
            width="50"
            height="50"
            rx="10"
            stroke="#9b9aa9"
            strokeWidth="1.5"
          />
          <path
            d="M17 21L28 31L17 41M32 42H45"
            stroke="#fafaff"
            strokeWidth="4.4"
          />
        </>
      ) : name === "Text Editor" ? (
        <>
          {tile("#fbfcff", "#c9dbff")}
          <path
            d="M15 18H44M15 26H39M15 34H32M15 42H25"
            stroke="#8197c6"
            strokeWidth="3"
          />
          <g transform="rotate(39 43 35)">
            <path
              d="M36 10H50V49L43 62L36 49Z"
              fill="#ffc04b"
              stroke="#98601e"
            />
            <path d="M36 48L43 61L50 48Z" fill="#ffe8b7" />
            <path d="M40 56H46L43 62Z" fill="#373341" />
            <rect x="36" y="6" width="14" height="10" rx="3" fill="#ff6889" />
            <rect x="36" y="15" width="14" height="4" fill="#aaaeca" />
            <path d="M40 21V45" stroke="#fff4ae" strokeWidth="3" />
          </g>
        </>
      ) : name === "Settings" ? (
        <>
          {tile("#dadcec", "#75798d")}
          <Settings
            x={8}
            y={8}
            width={48}
            height={48}
            stroke="#505366"
            fill="#ebebf4"
            strokeWidth={1.45}
          />
          <circle cx="32" cy="32" r="7" fill="#444658" />
        </>
      ) : name === "System Monitor" ? (
        <>
          {tile("#32485b", "#152235")}
          <path
            d="M10 19H54M10 32H54M10 45H54M19 10V54M32 10V54M45 10V54"
            stroke="#89aab13a"
          />
          <path
            d="M9 34H19L25 21L32 47L40 15L45 34H55"
            stroke="#69fbb5"
            strokeWidth="3.5"
          />
        </>
      ) : name === "Trash" ? (
        <>
          <path
            d="M10 15H54L50 55Q49 60 43 60H21Q15 60 14 55Z"
            fill="#d5e4f5"
          />
          <Trash2
            x={3}
            y={2}
            width={58}
            height={58}
            stroke="#f5fbff"
            strokeWidth={1.7}
          />
          <path d="M25 25L26 48M39 25L38 48" stroke="#95a7c3" strokeWidth="4" />
        </>
      ) : name === "File System" ? (
        <>
          <path
            d="M3 41L11 12Q12 8 17 8H47Q52 8 53 12L61 41V51Q61 57 55 57H9Q3 57 3 51Z"
            fill="#d7deed"
            stroke="#fff"
          />
          <rect x="3" y="39" width="58" height="17" rx="5" fill="#8893a9" />
          <path d="M11 48H34" stroke="#41475d" strokeWidth="4" />
          <circle cx="51" cy="48" r="3" fill="#89ffbd" />
          <path
            d="M24 26L32 19L40 26M32 20V33"
            stroke="#808aa0"
            strokeWidth="3"
          />
        </>
      ) : name === "Applications" ? (
        Array.from({ length: 9 }, (_, i) => (
          <rect
            key={i}
            x={9 + (i % 3) * 18}
            y={9 + Math.floor(i / 3) * 18}
            width="11"
            height="11"
            rx="3"
            fill="#faf8ff"
          />
        ))
      ) : (
        <>
          <path
            d="M11 6Q11 3 15 3H40L54 17V57Q54 61 50 61H15Q11 61 11 57Z"
            fill="#f6f7ff"
          />
          <path d="M40 3V17H54" fill="#a3b8e5" />
          <path
            d="M20 25H44M20 32H44M20 39H44M20 46H36"
            stroke="#8897b4"
            strokeWidth="3"
          />
        </>
      )}
    </svg>
  );
}
