/**
 * Lucide icons as hast, for markup built at compile time. The path data comes
 * from lucide-react's per-icon modules, so the build and the React components
 * draw the same glyphs.
 */
import * as arrowRight from "lucide-react/icons/arrow-right";
import * as check from "lucide-react/icons/check";
import * as copy from "lucide-react/icons/copy";
import * as fileCode from "lucide-react/icons/file-code";
import * as info from "lucide-react/icons/info";
import * as link from "lucide-react/icons/link";
import * as triangleAlert from "lucide-react/icons/triangle-exclamation-point";
import { el, type Element } from "./hast";

type IconNode = [string, Record<string, string>][];
type IconModule = { __iconData: { name: string; node: IconNode } };

const ICONS = {
  "arrow-right": arrowRight,
  check,
  copy,
  "file-code": fileCode,
  info,
  link,
  "triangle-alert": triangleAlert,
} as const;

export type IconName = keyof typeof ICONS;

export function icon(name: IconName, size = 16, className?: string): Element {
  const { node } = (ICONS[name] as unknown as IconModule).__iconData;
  return el(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.5,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      ariaHidden: "true",
      focusable: "false",
      className: ["icon", `icon-${name}`, ...(className ? [className] : [])],
    },
    // Drop React's list key; the rest are plain SVG attributes.
    node.map(([tag, attrs]) => el(tag, Object.fromEntries(Object.entries(attrs).filter(([k]) => k !== "key")))),
  );
}
