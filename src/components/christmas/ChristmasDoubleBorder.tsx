import { memo } from 'react';

interface Props {
  isBack?: boolean;
}

/**
 * Double contour Noël — superposé à l'intérieur de la carte via position:absolute
 * 1er div (inset-0)        → contour ROUGE  #dc2626 (4px)
 * 2ème div (inset 4px)     → contour DORÉ   #f59e0b (3px)
 * Fonctionne même avec overflow:hidden sur le parent.
 */
export const ChristmasDoubleBorder = memo(({ isBack = false }: Props) => (
  <>
    {/* ——— Contour 1 : ROUGE (extérieur) ——— */}
    <div
      className="absolute inset-0 rounded-2xl pointer-events-none"
      style={{
        border: '4px solid #dc2626',
        boxShadow: isBack
          ? '0 0 35px rgba(220,38,38,0.9), 0 0 70px rgba(220,38,38,0.45)'
          : '0 0 25px rgba(220,38,38,0.8), 0 0 50px rgba(220,38,38,0.35)',
        zIndex: 20,
        animation: 'christmas-outer-pulse 2.2s ease-in-out infinite',
      }}
    />
    {/* ——— Contour 2 : OR (intérieur) ——— */}
    <div
      className="absolute rounded-xl pointer-events-none"
      style={{
        inset: '4px',
        border: '3px solid #f59e0b',
        borderRadius: '10px',
        boxShadow: '0 0 10px rgba(245,158,11,0.65), inset 0 0 10px rgba(245,158,11,0.2)',
        zIndex: 20,
      }}
    />
  </>
));

ChristmasDoubleBorder.displayName = 'ChristmasDoubleBorder';
