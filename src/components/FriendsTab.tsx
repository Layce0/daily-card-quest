import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useFriends } from '@/hooks/useFriends';
import { 
  Users, 
  UserPlus, 
  Copy, 
  Check, 
  Trash2, 
  Share2, 
  Sparkles, 
  Search, 
  UserCheck, 
  HeartHandshake,
  Pencil,
  X
} from 'lucide-react';
import { toast } from 'sonner';

export const FriendsTab: React.FC = () => {
  const { t } = useTranslation();
  const { friends, myFriendCode, addFriend, renameFriend, removeFriend, totalFriends } = useFriends();
  const [friendInput, setFriendInput] = useState('');
  const [nicknameInput, setNicknameInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [copied, setCopied] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  // Inline editing of friend nickname
  const [editingFriendId, setEditingFriendId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(myFriendCode);
      setCopied(true);
      toast.success(t('friends.copiedToast', 'Code ami copié dans le presse-papier !'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Impossible de copier le code.');
    }
  };

  const handleShare = async () => {
    const text = 'Rejoins-moi sur FlipzCards ! Ajoute-moi avec mon code ami : ' + myFriendCode;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Mon Code Ami FlipzCards',
          text,
        });
      } catch {}
    } else {
      handleCopyCode();
    }
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendInput.trim()) return;

    setAdding(true);
    try {
      const res = await addFriend(friendInput, nicknameInput.trim() || undefined);
      if (res) {
        setFriendInput('');
        setNicknameInput('');
      }
    } finally {
      setAdding(false);
    }
  };

  const handleStartRename = (friendId: string, currentName: string) => {
    setEditingFriendId(friendId);
    setEditingName(currentName);
  };

  const handleSaveRename = (friendId: string) => {
    if (editingName.trim()) {
      renameFriend(friendId, editingName.trim());
    }
    setEditingFriendId(null);
  };

  const filteredFriends = friends.filter(f => 
    f.username.toLowerCase().includes(searchFilter.toLowerCase()) ||
    f.friendCode.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className='space-y-4'>
      {/* Mon Code Ami Card */}
      <Card className='border-2 border-primary/30 bg-gradient-to-br from-card via-card to-primary/5 shadow-lg relative overflow-hidden'>
        <div className='absolute -right-6 -top-6 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none' />
        <CardHeader className='pb-3'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <div className='p-2 rounded-xl bg-primary/15 text-primary border border-primary/20'>
                <Sparkles className='w-5 h-5' />
              </div>
              <div>
                <CardTitle className='text-lg'>{t('friends.myCodeTitle', 'Mon Code Ami')}</CardTitle>
                <CardDescription className='text-xs'>
                  {t('friends.myCodeDesc', "Partage ce code pour que d'autres joueurs puissent t'ajouter")}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className='space-y-3 pt-0'>
          <div className='flex items-center justify-between p-3.5 rounded-xl bg-background/80 border border-border shadow-inner gap-3'>
            <div className='flex flex-col'>
              <span className='text-[10px] font-semibold text-muted-foreground uppercase tracking-wider'>{t('friends.uniqueCode', 'Ton Code Unique')}</span>
              <span className='text-xl sm:text-2xl font-black tracking-widest text-primary font-mono select-all'>
                {myFriendCode}
              </span>
            </div>

            <div className='flex items-center gap-2'>
              <Button
                size='sm'
                variant='outline'
                onClick={handleCopyCode}
                className='h-9 px-3 gap-1.5 font-semibold text-xs border-primary/30 hover:bg-primary/10'
              >
                {copied ? <Check className='w-3.5 h-3.5 text-green-500' /> : <Copy className='w-3.5 h-3.5' />}
                <span>{copied ? t('friends.copied', 'Copié') : t('friends.copy', 'Copier')}</span>
              </Button>
              <Button
                size='sm'
                onClick={handleShare}
                className='h-9 px-3 gap-1.5 font-semibold text-xs bg-primary hover:bg-primary/90 text-primary-foreground'
              >
                <Share2 className='w-3.5 h-3.5' />
                <span className='hidden sm:inline'>{t('friends.share', 'Partager')}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ajouter un ami Card */}
      <Card className='border border-border/70 shadow-sm'>
        <CardHeader className='pb-3'>
          <div className='flex items-center gap-2'>
            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20'>
              <UserPlus className='w-5 h-5' />
            </div>
            <div>
              <CardTitle className='text-lg'>{t('friends.addFriendTitle', 'Ajouter un Ami')}</CardTitle>
              <CardDescription className='text-xs'>
                {t('friends.addFriendDesc', 'Entre le code ami (ex: FPZ-XXXXXX) ou le pseudo du joueur')}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className='pt-0'>
          <form onSubmit={handleAddFriend} className='space-y-2'>
            <div className='flex flex-col sm:flex-row gap-2'>
              <div className='relative flex-1'>
                <Input
                  placeholder={t('friends.friendInputPlaceholder', 'Code ami (ex: FPZ-A1B2C3) ou Pseudo...')}
                  value={friendInput}
                  onChange={(e) => setFriendInput(e.target.value)}
                  className='bg-background/80 pr-4 font-mono sm:font-sans uppercase placeholder:normal-case placeholder:font-sans text-sm'
                />
              </div>
              <div className='relative sm:w-48'>
                <Input
                  placeholder={t('friends.nicknamePlaceholder', 'Surnom (optionnel)...')}
                  value={nicknameInput}
                  onChange={(e) => setNicknameInput(e.target.value)}
                  className='bg-background/80 text-sm'
                />
              </div>
              <Button 
                type='submit' 
                disabled={adding || !friendInput.trim()} 
                className='gap-2 shrink-0 bg-blue-600 hover:bg-blue-700 text-white font-semibold'
              >
                <UserPlus className='w-4 h-4' />
                <span>{adding ? t('friends.searching', 'Recherche...') : t('friends.add', 'Ajouter')}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Liste d'amis Card */}
      <Card className='border border-border/70 shadow-sm'>
        <CardHeader className='pb-3'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
            <div className='flex items-center gap-2'>
              <div className='p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20'>
                <Users className='w-5 h-5' />
              </div>
              <div>
                <div className='flex items-center gap-2'>
                  <CardTitle className='text-lg'>{t('friends.myFriends', 'Mes Amis')}</CardTitle>
                  <span className='px-2 py-0.5 rounded-full text-xs font-bold bg-primary/20 text-primary border border-primary/30'>
                    {totalFriends}
                  </span>
                </div>
                <CardDescription className='text-xs'>
                  {t('friends.myFriendsDesc', 'Tes compagnons de jeu FlipzCards')}
                </CardDescription>
              </div>
            </div>

            {friends.length > 2 && (
              <div className='relative w-full sm:w-48'>
                <Search className='w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground' />
                <Input
                  placeholder={t('friends.filterPlaceholder', 'Filtrer...')}
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className='h-8 pl-8 text-xs bg-background/60'
                />
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className='pt-0'>
          {friends.length === 0 ? (
            <div className='py-8 px-4 text-center rounded-xl border border-dashed border-border/70 bg-muted/20'>
              <HeartHandshake className='w-10 h-10 text-muted-foreground/40 mx-auto mb-2' />
              <p className='text-sm font-semibold text-foreground'>{t('friends.noFriendsTitle', "Tu n'as pas encore d'amis ajoutés")}</p>
              <p className='text-xs text-muted-foreground max-w-sm mx-auto mt-1'>
                {t('friends.noFriendsDesc', 'Partage ton code ami avec tes proches ou saisis le leur ci-dessus pour bâtir ta communauté !')}
              </p>
            </div>
          ) : filteredFriends.length === 0 ? (
            <div className='py-6 text-center text-xs text-muted-foreground'>
              {t('friends.noFriendsFilterMatch', 'Aucun ami ne correspond à ta recherche.')}
            </div>
          ) : (
            <div className='divide-y divide-border/40'>
              {filteredFriends.map((friend) => (
                <div
                  key={friend.id}
                  className='py-3 flex items-center justify-between gap-3 group hover:bg-muted/30 px-2 rounded-lg transition-colors'
                >
                  <div className='flex items-center gap-3 min-w-0 flex-1'>
                    <Avatar className='w-10 h-10 border border-border/80 shrink-0'>
                      <AvatarImage src={friend.avatarUrl || undefined} />
                      <AvatarFallback className='bg-primary/10 text-primary font-bold text-sm'>
                        {friend.username?.[0]?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className='min-w-0 flex-1'>
                      {editingFriendId === friend.id ? (
                        <div className='flex items-center gap-1.5 py-1'>
                          <Input
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className='h-7 text-xs w-36 bg-background'
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(friend.id);
                              if (e.key === 'Escape') setEditingFriendId(null);
                            }}
                          />
                          <Button 
                            size='icon' 
                            variant='ghost' 
                            onClick={() => handleSaveRename(friend.id)}
                            className='h-7 w-7 text-green-500 hover:text-green-600'
                          >
                            <Check className='w-3.5 h-3.5' />
                          </Button>
                          <Button 
                            size='icon' 
                            variant='ghost' 
                            onClick={() => setEditingFriendId(null)}
                            className='h-7 w-7 text-muted-foreground'
                          >
                            <X className='w-3.5 h-3.5' />
                          </Button>
                        </div>
                      ) : (
                        <div className='flex items-center gap-1.5'>
                          <span className='font-bold text-sm text-foreground truncate'>
                            {friend.username}
                          </span>
                          <UserCheck className='w-3.5 h-3.5 text-green-500 shrink-0' />
                          <button
                            type='button'
                            onClick={() => handleStartRename(friend.id, friend.username)}
                            className='opacity-0 group-hover:opacity-100 hover:opacity-100 text-muted-foreground hover:text-foreground transition-opacity p-0.5 rounded'
                            title='Modifier le surnom'
                          >
                            <Pencil className='w-3 h-3' />
                          </button>
                        </div>
                      )}
                      <div className='flex items-center gap-2 text-[11px] text-muted-foreground'>
                        <span className='font-mono text-primary/80 font-semibold'>{friend.friendCode}</span>
                        <span>•</span>
                        <span>Ajouté le {new Date(friend.addedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className='flex items-center gap-1 shrink-0'>
                    <Button
                      size='icon'
                      variant='ghost'
                      onClick={() => removeFriend(friend.id)}
                      className='w-8 h-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10'
                      title='Supprimer des amis'
                    >
                      <Trash2 className='w-4 h-4' />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
