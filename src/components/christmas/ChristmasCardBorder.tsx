import { memo, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  children: ReactNode;
  className?: string;
  isBack?: boolean;
  style?: React.CSSProperties;
}

/**
 * Double contour Noël : 1er contour rouge, 2ème contour doré
 * Utilise deux divs imbriquées pour garantir la visibilité des deux bordures
 * indépendamment du contexte CSS.
 */
export const ChristmasCardBorder = memo(({ children, className, isBack = false, style }: Props) => {
  return (
    // Contour 1 : ROUGE
    <div
      className={cn('rounded-2xl p-[3px]', className)}
      style={{
        background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
        boxShadow: isBack
          ? '0 0 35px rgba(220,38,38,0.9), 0 0 70px rgba(220,38,38,0.5)'
          : '0 0 28px rgba(220,38,38,0.85), 0 0 55px rgba(220,38,38,0.4)',
        animation: 'christmas-outer-pulse 2.2s ease-in-out infinite',
        ...style,
      }}
    >
      {/* Contour 2 : OR */}
      <div
        className="rounded-[10px] p-[3px]"
        style={{
          background: 'linear-gradient(135deg, #f59e0b, #fbbf24, #f59e0b)',
          boxShadow: 'inset 0 0 10px rgba(245,158,11,0.5)',
        }}
      >
        {/* Contenu de la carte */}
        {children}
      </div>
    </div>
  );
});

ChristmasCardBorder.displayName = 'ChristmasCardBorder';
