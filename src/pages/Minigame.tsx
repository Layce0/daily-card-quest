import { useNavigate } from 'react-router-dom';
import { Seo } from '@/components/Seo';
import { MinigameSection } from '@/components/minigame/MinigameSection';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useSfx } from '@/hooks/useSfx';

const Minigame = () => {
  const navigate = useNavigate();
  const { play } = useSfx();

  return (
    <>
      <Seo
        title="L'Arène du Défi & Le Marché — FLIPZ"
        description="Défiez le hasard dans le Défi Plus ou Moins et échangez vos Pièces Défi au Marché Éphémère !"
        path="/minigame"
      />

      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950 text-foreground pb-24 px-4 pt-4 sm:pt-6">
        <header className="max-w-4xl mx-auto flex items-center gap-2 pb-4 border-b border-white/10 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              play('navClick');
              navigate('/');
            }}
            className="rounded-xl text-muted-foreground hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Retour
          </Button>
        </header>

        <MinigameSection />
      </div>
    </>
  );
};

export default Minigame;
