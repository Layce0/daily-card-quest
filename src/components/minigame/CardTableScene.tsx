import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import type { GameCard } from '@/types/card';
import { rarityLabel } from '@/lib/minigameRules';
import cardBack from '@/assets/card-back.png';

const FLIP_DURATION_MS = 760;

function cssColor(token: string) {
  return `hsl(${getComputedStyle(document.documentElement).getPropertyValue(token).trim()})`;
}

function useCardTexture(card: GameCard, back = false) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null);
  useEffect(() => {
    let disposed = false;
    let activeTexture: CanvasTexture | undefined;
    const canvas = document.createElement('canvas');
    canvas.width = 700;
    canvas.height = 980;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const accent = cssColor(card.custom_rarity ? '--rarity-special' : `--rarity-${card.rarity}`);
    const draw = (image?: HTMLImageElement) => {
      if (disposed) return;
      ctx.clearRect(0, 0, 700, 980);
      ctx.fillStyle = cssColor('--card');
      ctx.fillRect(0, 0, 700, 980);
      if (back) {
        if (image) ctx.drawImage(image, 0, 0, 700, 980);
      } else {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 9;
        ctx.strokeRect(16, 16, 668, 948);
        if (image) {
          const scale = Math.max(636 / image.width, 728 / image.height);
          ctx.save();
          ctx.beginPath(); ctx.rect(32, 32, 636, 728); ctx.clip();
          ctx.drawImage(image, 350 - image.width * scale / 2, 396 - image.height * scale / 2, image.width * scale, image.height * scale);
          ctx.restore();
        }
        ctx.fillStyle = cssColor('--foreground');
        ctx.textAlign = 'center';
        ctx.font = '800 36px Nunito, sans-serif';
        ctx.fillText(card.title, 350, 838, 615);
        ctx.fillStyle = accent;
        ctx.font = '800 28px Nunito, sans-serif';
        ctx.fillText(rarityLabel(card).toUpperCase(), 350, 898, 610);
        ctx.fillStyle = cssColor('--muted-foreground');
        ctx.font = '700 16px Nunito, sans-serif';
        ctx.fillText('F L I P Z', 350, 941);
      }
      if (!activeTexture) {
        activeTexture = new CanvasTexture(canvas);
        activeTexture.colorSpace = SRGBColorSpace;
        setTexture(activeTexture);
      }
      activeTexture.needsUpdate = true;
    };
    draw();
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => draw(image);
    image.onerror = () => draw();
    image.src = back ? card.card_back_url || cardBack : card.image_url;
    return () => { disposed = true; activeTexture?.dispose(); };
  }, [card, back]);
  return texture;
}

function CardModel({ card, revealed, round, onComplete, onReady }: { card: GameCard; revealed: boolean; round: number; onComplete: () => void; onReady: () => void }) {
  const group = useRef<Group>(null);
  const front = useCardTexture(card);
  const back = useCardTexture(card, true);
  const animation = useRef({ started: 0, finished: false });
  const ready = useRef(false);
  const { camera, size, pointer } = useThree();
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const edge = useMemo(() => cssColor('--primary'), []);
  useEffect(() => {
    if ('zoom' in camera) { camera.zoom = Math.min(size.width / 3.85, size.height / 4.25); camera.updateProjectionMatrix(); }
  }, [camera, size]);
  useEffect(() => {
    animation.current = { started: 0, finished: false };
    if (group.current) group.current.rotation.y = Math.PI;
  }, [round]);
  useFrame(() => {
    const mesh = group.current;
    if (!mesh || !front || !back) return;
    if (!ready.current) { ready.current = true; onReady(); }
    if (revealed && !animation.current.finished) {
      const now = performance.now();
      if (!animation.current.started) animation.current.started = now;
      const progress = reducedMotion ? 1 : Math.min(1, (now - animation.current.started) / FLIP_DURATION_MS);
      const ease = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      mesh.rotation.y = Math.PI * (1 - ease);
      mesh.position.z = Math.sin(progress * Math.PI) * 0.45;
      if (progress === 1) { animation.current.finished = true; onComplete(); }
    } else if (!revealed) {
      mesh.rotation.y = Math.PI + (reducedMotion ? 0 : pointer.x * 0.07);
    }
    mesh.rotation.x = reducedMotion ? 0 : -pointer.y * 0.04;
    mesh.rotation.z = -0.025;
  });
  return (
    <group ref={group} rotation={[0, Math.PI, -0.025]}>
      <RoundedBox args={[2.5, 3.5, 0.065]} radius={0.08} smoothness={4}>
        <meshStandardMaterial color={edge} roughness={0.35} metalness={0.65} />
      </RoundedBox>
      {front && <mesh position={[0, 0, 0.035]}><planeGeometry args={[2.42, 3.42]} /><meshBasicMaterial map={front} toneMapped={false} /></mesh>}
      {back && <mesh position={[0, 0, -0.035]} rotation={[0, Math.PI, 0]}><planeGeometry args={[2.42, 3.42]} /><meshBasicMaterial map={back} toneMapped={false} /></mesh>}
    </group>
  );
}

export function CardTableScene({ card, revealed, round, onComplete }: { card: GameCard; revealed: boolean; round: number; onComplete: () => void }) {
  const wrapper = useRef<HTMLDivElement>(null);
  return (
    <div ref={wrapper} className="challenge-scene" role="img" aria-label={revealed ? `Carte retournée : ${card.title}, ${rarityLabel(card)}` : 'Carte mystère à retourner'}>
      <Canvas orthographic camera={{ position: [0, 0, 8], zoom: 95 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={1} />
        <directionalLight position={[3, 5, 5]} intensity={2} />
        <Environment><Lightformer intensity={2} position={[0, 5, 2]} scale={[5, 5, 1]} /><Lightformer intensity={1} position={[-4, 0, 3]} scale={[2, 6, 1]} /></Environment>
        <Suspense fallback={null}>
          <CardModel card={card} revealed={revealed} round={round} onComplete={onComplete} onReady={() => { if (wrapper.current) wrapper.current.dataset.sceneReady = 'true'; }} />
        </Suspense>
      </Canvas>
    </div>
  );
}