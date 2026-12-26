import { getAvatarPreset } from '../game/settings.ts';
import type { AvatarId } from '../game/settings.ts';

interface PixelAvatarProps {
  avatarId: AvatarId;
  className?: string;
}

function AvatarArtwork({ avatarId }: { avatarId: AvatarId }) {
  switch (avatarId) {
    case 'ronin':
      return (
        <>
          {/* Bamboo hat / dark hair */}
          <rect x="2" y="3" width="12" height="2" fill="#2c3e5a" />
          <rect x="4" y="1" width="8" height="2" fill="#3f587d" />
          {/* Head & cyan headband */}
          <rect x="4" y="5" width="8" height="5" fill="#f3d2b3" />
          <rect x="4" y="5" width="8" height="2" fill="#3ea4f5" />
          <rect x="12" y="6" width="2" height="2" fill="#5ac8ff" />
          <rect x="13" y="8" width="2" height="2" fill="#2979d9" />
          {/* Eyes */}
          <rect x="5" y="8" width="2" height="1" fill="#141020" />
          <rect x="9" y="8" width="2" height="1" fill="#141020" />
          {/* Scarf & armor */}
          <rect x="3" y="10" width="10" height="2" fill="#5ac8ff" />
          <rect x="2" y="12" width="12" height="4" fill="#1d4475" />
          <rect x="6" y="12" width="4" height="4" fill="#2c6eb8" />
        </>
      );
    case 'crimson':
      return (
        <>
          {/* Spiky dark hair */}
          <rect x="3" y="2" width="10" height="3" fill="#2a1622" />
          <rect x="2" y="3" width="2" height="3" fill="#2a1622" />
          <rect x="12" y="3" width="2" height="2" fill="#2a1622" />
          {/* Face & golden band */}
          <rect x="4" y="5" width="8" height="5" fill="#edc4a2" />
          <rect x="4" y="5" width="8" height="1" fill="#f5b942" />
          {/* Glowing eyes */}
          <rect x="5" y="7" width="2" height="1" fill="#ff6e59" />
          <rect x="9" y="7" width="2" height="1" fill="#ff6e59" />
          {/* Crimson mask */}
          <rect x="4" y="9" width="8" height="3" fill="#c83b45" />
          <rect x="5" y="10" width="6" height="1" fill="#ff8f80" />
          {/* Coat */}
          <rect x="2" y="12" width="12" height="4" fill="#6b1d29" />
          <rect x="6" y="12" width="4" height="4" fill="#f5b942" />
        </>
      );
    case 'kage':
      return (
        <>
          {/* Shadow hood */}
          <rect x="3" y="2" width="10" height="9" fill="#1f1433" />
          <rect x="2" y="4" width="12" height="7" fill="#160e26" />
          <rect x="4" y="3" width="8" height="2" fill="#3a235e" />
          {/* Dark face slit */}
          <rect x="4" y="6" width="8" height="3" fill="#0d0818" />
          {/* Sharp violet-cyan eyes */}
          <rect x="5" y="7" width="2" height="1" fill="#88f4ff" />
          <rect x="9" y="7" width="2" height="1" fill="#c48bff" />
          {/* Scarf & shoulders */}
          <rect x="3" y="11" width="10" height="2" fill="#7a42c4" />
          <rect x="2" y="13" width="12" height="3" fill="#2a1a45" />
          <rect x="5" y="12" width="6" height="2" fill="#c48bff" />
        </>
      );
    case 'shogun':
      return (
        <>
          {/* Golden crescent kabuto horns */}
          <rect x="2" y="1" width="2" height="4" fill="#f5b942" />
          <rect x="12" y="1" width="2" height="4" fill="#f5b942" />
          <rect x="4" y="3" width="8" height="2" fill="#ffe27a" />
          {/* Helmet */}
          <rect x="3" y="4" width="10" height="4" fill="#261f33" />
          <rect x="2" y="6" width="2" height="5" fill="#1c1626" />
          <rect x="12" y="6" width="2" height="5" fill="#1c1626" />
          {/* Visor & fierce eyes */}
          <rect x="4" y="7" width="8" height="2" fill="#120c1c" />
          <rect x="5" y="8" width="2" height="1" fill="#ffe27a" />
          <rect x="9" y="8" width="2" height="1" fill="#ffe27a" />
          {/* Menpo mask */}
          <rect x="4" y="9" width="8" height="3" fill="#a8242c" />
          {/* Gold-trimmed armor */}
          <rect x="2" y="12" width="12" height="4" fill="#3a291f" />
          <rect x="4" y="12" width="8" height="1" fill="#f5b942" />
          <rect x="7" y="13" width="2" height="3" fill="#f5b942" />
        </>
      );
    case 'warlord':
      return (
        <>
          {/* Heavy obsidian crown horns */}
          <rect x="1" y="1" width="3" height="3" fill="#d9a13b" />
          <rect x="12" y="1" width="3" height="3" fill="#d9a13b" />
          <rect x="3" y="2" width="10" height="3" fill="#1e1521" />
          <rect x="2" y="4" width="12" height="6" fill="#2a1926" />
          {/* Crimson Fang visor */}
          <rect x="4" y="6" width="8" height="2" fill="#0e060b" />
          <rect x="4" y="7" width="3" height="1" fill="#ff334b" />
          <rect x="9" y="7" width="3" height="1" fill="#ff334b" />
          {/* Bronze fang jaw */}
          <rect x="3" y="9" width="10" height="3" fill="#5e3a28" />
          <rect x="5" y="9" width="1" height="2" fill="#fff0d4" />
          <rect x="10" y="9" width="1" height="2" fill="#fff0d4" />
          {/* Massive pauldrons + ruby core */}
          <rect x="1" y="11" width="14" height="5" fill="#24141d" />
          <rect x="1" y="11" width="3" height="2" fill="#d9a13b" />
          <rect x="12" y="11" width="3" height="2" fill="#d9a13b" />
          <rect x="6" y="12" width="4" height="3" fill="#ff334b" />
          <rect x="7" y="13" width="2" height="1" fill="#ffd6dc" />
        </>
      );
    case 'primal':
      return (
        <>
          {/* Emerald plume crest */}
          <rect x="5" y="1" width="6" height="2" fill="#52e69c" />
          <rect x="3" y="2" width="10" height="3" fill="#1c5c43" />
          {/* Tribal mask */}
          <rect x="3" y="5" width="10" height="6" fill="#d9f5e6" />
          <rect x="3" y="5" width="10" height="1" fill="#52e69c" />
          <rect x="7" y="5" width="2" height="6" fill="#d93848" />
          {/* Fierce eyes */}
          <rect x="4" y="7" width="2" height="2" fill="#0f2920" />
          <rect x="10" y="7" width="2" height="2" fill="#0f2920" />
          <rect x="5" y="8" width="1" height="1" fill="#ff5a69" />
          <rect x="10" y="8" width="1" height="1" fill="#ff5a69" />
          {/* Collar */}
          <rect x="2" y="11" width="12" height="5" fill="#164734" />
          <rect x="4" y="12" width="8" height="2" fill="#d93848" />
        </>
      );
    case 'spirit':
      return (
        <>
          {/* Glowing spirit ears */}
          <rect x="3" y="1" width="3" height="4" fill="#fff4d6" />
          <rect x="10" y="1" width="3" height="4" fill="#fff4d6" />
          <rect x="4" y="2" width="1" height="2" fill="#ff6e59" />
          <rect x="11" y="2" width="1" height="2" fill="#ff6e59" />
          {/* Kitsune mask */}
          <rect x="3" y="4" width="10" height="7" fill="#fff8e8" />
          <rect x="4" y="11" width="8" height="1" fill="#fff8e8" />
          <rect x="7" y="4" width="2" height="2" fill="#ff6e59" />
          {/* Painted eyes & marks */}
          <rect x="4" y="7" width="3" height="1" fill="#2a1f3d" />
          <rect x="9" y="7" width="3" height="1" fill="#2a1f3d" />
          <rect x="4" y="9" width="2" height="1" fill="#f5b942" />
          <rect x="10" y="9" width="2" height="1" fill="#f5b942" />
          {/* Cloak */}
          <rect x="2" y="12" width="12" height="4" fill="#2d3b5e" />
          <rect x="6" y="12" width="4" height="3" fill="#ffe27a" />
        </>
      );
    case 'dino':
      return (
        <>
          {/* T-Rex head */}
          <rect x="2" y="2" width="11" height="4" fill="#2e8f52" />
          <rect x="4" y="1" width="6" height="2" fill="#5ad67d" />
          <rect x="2" y="6" width="12" height="4" fill="#247342" />
          {/* Snout & eye */}
          <rect x="9" y="4" width="2" height="2" fill="#ffe27a" />
          <rect x="10" y="4" width="1" height="1" fill="#140c18" />
          <rect x="12" y="7" width="1" height="1" fill="#143d23" />
          {/* Open jaw & teeth */}
          <rect x="5" y="9" width="9" height="2" fill="#172b1e" />
          <rect x="6" y="9" width="1" height="1" fill="#fff8e8" />
          <rect x="8" y="9" width="1" height="1" fill="#fff8e8" />
          <rect x="10" y="9" width="1" height="1" fill="#fff8e8" />
          <rect x="12" y="9" width="1" height="1" fill="#fff8e8" />
          <rect x="4" y="11" width="9" height="2" fill="#2e8f52" />
          {/* Neck */}
          <rect x="2" y="12" width="7" height="4" fill="#1f6138" />
          <rect x="7" y="13" width="3" height="3" fill="#7effa0" />
        </>
      );
  }
}

export function PixelAvatar({ avatarId, className = 'w-10 h-10' }: PixelAvatarProps) {
  const preset = getAvatarPreset(avatarId);
  return (
    <div
      className={`relative shrink-0 overflow-hidden border-2 shadow-[0_2px_0_#090611] ${className}`}
      style={{ backgroundColor: preset.bg, borderColor: preset.border }}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-full w-full block"
        shapeRendering="crispEdges"
        aria-label={`${preset.label} avatar`}
        role="img"
      >
        <AvatarArtwork avatarId={avatarId} />
      </svg>
    </div>
  );
}
