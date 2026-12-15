import { CHANNEL_PATHS } from "../rules/channel-paths";
import type { SocialChannel } from "../rules/vocab";
import { SOCIAL_WORDS } from "@/shared/ui/words";

/** A channel's logo in its brand colour; `onDark` draws it in the current text colour (on a filled toggle). */
export function ChannelLogo({ channel, size = 16, onDark = false, decorative = false }: { channel: SocialChannel; size?: number; onDark?: boolean; decorative?: boolean }) {
  const name = SOCIAL_WORDS.channels[channel];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? true : undefined}
      style={{ flex: "none" }}
    >
      {decorative ? null : <title>{name}</title>}
      <path d={CHANNEL_PATHS[channel]} fill={onDark ? "currentColor" : `var(--channel-${channel})`} />
    </svg>
  );
}
