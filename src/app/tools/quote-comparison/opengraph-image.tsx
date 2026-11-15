import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Compare supplier quotes free";

export default async function Image() {
  return ogCard({
    eyebrow: "Free tool",
    title: "Compare supplier quotes: which one is really cheapest?",
    footer: "GST credit, freight and minimum order counted · no sign-up · aslirate.in",
  });
}
