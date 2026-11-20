import { lazy, type ComponentType } from 'react';
import type { LottieComponentProps } from 'lottie-react';

// lottie-react is CJS; depending on the bundler its default export may be nested.
export const LazyLottie = lazy(() =>
  import('lottie-react').then((m: unknown) => {
    const mod = m as { default?: unknown };
    const inner = mod.default as { default?: unknown } | undefined;
    const c = (typeof mod.default === 'function' || (mod.default && typeof mod.default === 'object' && '$$typeof' in (mod.default as object)))
      ? (inner?.default ?? mod.default)
      : (inner?.default ?? m);
    return { default: c as ComponentType<LottieComponentProps> };
  })
);
