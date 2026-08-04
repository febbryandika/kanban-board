import { ImageResponse } from "next/og";

/**
 * iOS home-screen icon. Generated as a PNG because Safari won't take an SVG
 * here, and rendered rather than committed as a binary so it can't drift from
 * `icon.svg`.
 *
 * No rounded corners: iOS applies its own mask, and baking one in leaves a
 * visible border once the system rounds it again.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#5b53e8",
        }}
      >
        {/* Bars share a top edge and differ in length, as in the real mark —
         * centring them individually would read as a chart, not a kanban. */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 20, height: 80 }}>
          {/* Same 7 / 4 / 9 proportions as icon.svg. */}
          {[62, 36, 80].map((height) => (
            <div
              key={height}
              style={{
                width: 19,
                height,
                borderRadius: 10,
                background: "#ffffff",
              }}
            />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
