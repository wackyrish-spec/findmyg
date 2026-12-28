import { card, png, pngResponse } from "../../../lib/og.js";
import { TYPES } from "../../../lib/driver-quiz.js";
export const getStaticPaths = () => [
  { params: { name: "quiz" }, props: { eyebrow: "Five questions · 30 seconds", title: "Which Dubai driver are you?", foot: "Shade Hunter? Karak Commuter? Warning Light Optimist?" } },
  ...TYPES.map((t) => ({ params: { name: t.slug }, props: { eyebrow: "Which Dubai driver are you?", title: t.name, foot: t.line } })),
];
export const GET = async ({ props }) => pngResponse(await png(card({ ...props, footSize: 30 })));
