import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Free GST calculator";

export default async function Image() {
  return ogCard({
    eyebrow: "Free tool",
    title: "GST calculator: add GST to a price or take it out",
    footer: "5%, 18%, 40% or any rate · CGST, SGST and IGST split · aslirate.in",
  });
}
