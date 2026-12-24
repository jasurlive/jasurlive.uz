import { SiArchlinux } from "react-icons/si";

// the Arch logo from neofetch: plain ASCII only, so every font keeps it aligned
const LOGO = [
  "                   -`",
  "                  .o+`",
  "                 `ooo/",
  "                `+oooo:",
  "               `+oooooo:",
  "               -+oooooo+:",
  "             `/:-:++oooo+:",
  "            `/++++/+++++++:",
  "           `/++++++++++++++:",
  "          `/+++ooooooooooooo/`",
  "         ./ooosssso++osssssso+`",
  "        .oossssso-````/ossssss+`",
  "       -osssssso.      :ssssssso.",
  "      :osssssss/        osssso+++.",
  "     /ossssssss/        +ssssooo/-",
  "   `/ossssso+/:-        -:/+osssso+-",
  "  `+sso+:-`                 `.-/+oso:",
  " `++:.                           `-/+/",
  " .`                                 `/",
].join("\n");

const INFO: [string, string][] = [
  ["OS", "Arch Linux"],
  ["Host", "Merseyside, UK 🇬🇧"],
  ["Shell", "bash"],
  ["Terminal", "kitty"],
  ["Uptime", "since 2015, still compiling"],
  ["Browser", navigator.userAgent.split(" ").pop() ?? ""],
];

export default function Neofetch() {
  return (
    <div className="term-line term-fetch">
      <pre className="fetch-logo" aria-hidden="true">{LOGO}</pre>
      {/* phones: the ASCII would be too tiny, so a solid logo */}
      <SiArchlinux className="fetch-icon" aria-hidden="true" />
      <div>
        <div className="fetch-key">guest@jasurlive.uz</div>
        <div>------------------</div>
        {INFO.map(([key, value]) => (
          <div key={key}>
            <span className="fetch-key">{key}</span>: {value}
          </div>
        ))}
      </div>
    </div>
  );
}
