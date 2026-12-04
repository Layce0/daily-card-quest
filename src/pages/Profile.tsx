import { useState, useEffect, useRef } from 'react';
import { useSfx } from '@/hooks/useSfx';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useUserCardStats } from '@/hooks/useCards';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { User, Settings, BarChart3, LogOut, Camera as CameraIcon, Lock, Save, GraduationCap, Info, FileText, AlertTriangle, Volume2, VolumeX, Shield, Users, Sparkles, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { FriendsTab } from '@/components/FriendsTab';
import { ProfileInventory } from '@/components/inventory/ProfileInventory';
import { useInventory } from '@/hooks/useInventory';
import inventoryBagImg from '@/assets/inventory-bag.png';
import { useFriends } from '@/hooks/useFriends';

const LANGUAGES = [
  { code: 'fr', name: 'Français' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
];

interface ProfileData {
  username: string | null;
  avatar_url: string | null;
  language: string;
}

const Profile = () => {
  const { user, isGuest, guestCode, linkGuestWithEmail, signOut, isAdmin, isModerator } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [linkEmail, setLinkEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [linkingAccount, setLinkingAccount] = useState(false);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(
    () => (user?.user_metadata?.pending_link_email as string | undefined) ?? null
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { data: cardStats = { total: 0, common: 0, rare: 0, epic: 0, legendary: 0 } } = useUserCardStats(user?.id);
  const { totalFriends } = useFriends();
  const { totalItemCount } = useInventory();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'profile');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  const handleTabChange = (val: string) => {
    setActiveTab(val);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', val);
      return next;
    }, { replace: true });
  };
  const [profile, setProfile] = useState<ProfileData>({
    username: '',
    avatar_url: null,
    language: 'fr',
  });
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toggleMute, getMuted, play } = useSfx();
  const [sfxMuted, setSfxMuted] = useState(() => getMuted());
  const [sfxVolume, setSfxVolume] = useState<number>(() => {
    try { return parseFloat(localStorage.getItem('flipz_sfx_volume') || '1'); } catch { return 1; }
  });
  const [hideAdmin, setHideAdmin] = useState(() => localStorage.getItem('flipz_hide_admin') === 'true');

  const handleToggleAdmin = () => {
    const next = !hideAdmin;
    setHideAdmin(next);
    localStorage.setItem('flipz_hide_admin', String(next));
    window.dispatchEvent(new CustomEvent('flipz:admin-visibility-changed'));
  };

  const handleToggleMute = () => {
    const next = toggleMute();
    setSfxMuted(next);
    if (!next) play('navClick', sfxVolume);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setSfxVolume(v);
    try { localStorage.setItem('flipz_sfx_volume', String(v)); } catch {}
    if (!sfxMuted) play('navClick', v);
  };

  /** Convert a data-URL to a File for Supabase upload */
  const dataUrlToFile = (dataUrl: string, filename: string): File => {
    const [header, base64] = dataUrl.split(',');
    const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], filename, { type: mime });
  };

  /** Upload a File to Supabase and update avatar_url state */
  const uploadAvatarFile = async (file: File) => {
    if (!user) return;
    const fileExt = file.name.split('.').pop() || 'jpg';
    const filePath = `${user.id}/avatar.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast.error(t('profile.avatarError'));
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    setProfile(prev => ({ ...prev, avatar_url: publicUrl }));
    toast.success(t('profile.avatarSuccess'));
  };

  /** Tapping the camera icon — use native Camera plugin on iOS/Android */
  const handleAvatarPick = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await CapCamera.getPhoto({
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Prompt,
          quality: 80,
          width: 512,
          height: 512,
          allowEditing: true,
        });
        if (photo.dataUrl) {
          const file = dataUrlToFile(photo.dataUrl, 'avatar.jpg');
          await uploadAvatarFile(file);
        }
      } catch (err: any) {
        // User cancelled — ignore
        if (err?.message?.includes('cancel') || err?.message?.includes('Cancel')) return;
        console.error('Camera error:', err);
        toast.error(t('profile.avatarError'));
      }
    } else {
      // Web fallback: trigger the hidden file input
      fileInputRef.current?.click();
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchProfile();
  }, [user, navigate]);

  const fetchProfile = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('profiles')
      .select('username, avatar_url, language')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
    } else if (data) {
      const lang = data.language || 'fr';
      setProfile({
        username: data.username || '',
        avatar_url: data.avatar_url,
        language: lang,
      });
      // Apply saved language
      i18n.changeLanguage(lang);
    }
    setLoading(false);
  };

  /** Web fallback: handle file input change */
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadAvatarFile(file);
  };

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);

    const previousLanguage = i18n.language;
    const languageChanged = previousLanguage !== profile.language;

    const { error } = await supabase
      .from('profiles')
      .update({
        username: profile.username,
        avatar_url: profile.avatar_url,
        language: profile.language,
      })
      .eq('id', user.id);

    setSaving(false);

    if (error) {
      toast.error(t('profile.saveError'));
    } else {
      // Save language to localStorage and apply via i18n (no reload needed)
      localStorage.setItem('app-language', profile.language);
      
      if (languageChanged) {
        const { default: i18n } = await import('@/i18n');
        await i18n.changeLanguage(profile.language);
      }
      toast.success(t('profile.saveSuccess'));
    }
  };

  const changePassword = async () => {
    if (!passwords.current) {
      toast.error(t('profile.password.currentRequired'));
      return;
    }

    if (passwords.new !== passwords.confirm) {
      toast.error(t('profile.password.mismatch'));
      return;
    }

    if (passwords.new.length < 6) {
      toast.error(t('profile.password.tooShort'));
      return;
    }

    setChangingPassword(true);

    // Verify current password by re-authenticating
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user!.email!,
      password: passwords.current,
    });

    if (signInError) {
      setChangingPassword(false);
      toast.error(t('profile.password.currentIncorrect'));
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: passwords.new,
    });

    setChangingPassword(false);

    if (error) {
      toast.error(t('profile.password.error'));
    } else {
      toast.success(t('profile.password.success'));
      setPasswords({ current: '', new: '', confirm: '' });
    }
  };

  const handleLinkGuestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = linkEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      toast.error(t('auth.invalidEmail'));
      return;
    }
    if (linkPassword.length < 8) {
      toast.error('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setLinkingAccount(true);
    try {
      const { error, needsConfirmation } = await linkGuestWithEmail(cleanEmail, linkPassword);
      if (error) {
        toast.error(error.message || 'Impossible de lier cet e-mail.');
        return;
      }
      if (needsConfirmation) {
        setPendingConfirmationEmail(cleanEmail);
        toast.success(`Lien de confirmation envoyé à ${cleanEmail}. Tes cartes restent en sécurité !`);
      } else {
        toast.success('Compte sécurisé ! Ta progression est maintenant liée à ton e-mail.');
      }
      setLinkPassword('');
    } finally {
      setLinkingAccount(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-user-account', {
        body: { action: 'delete_self' }
      });
      if (error || data?.error) {
        toast.error(t('profile.deleteError'));
      } else {
        toast.success(t('profile.deleteSuccess'));
        await signOut();
        navigate('/');
      }
    } catch (err) {
      toast.error(t('profile.deleteError'));
    } finally {
      setDeletingAccount(false);
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return 'from-amber-400 to-yellow-600';
      case 'epic': return 'from-purple-400 to-purple-600';
      case 'rare': return 'from-blue-400 to-blue-600';
      default: return 'from-gray-400 to-gray-600';
    }
  };

  const getRarityLabel = (rarity: string) => {
    return t(`rarity.${rarity}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="container max-w-lg mx-auto px-4 py-6">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="relative inline-block">
            <Avatar className="w-24 h-24 border-4 border-primary/20">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                {profile.username?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
            <button type="button" onClick={handleAvatarPick} className="absolute bottom-0 right-0 p-2 bg-primary rounded-full cursor-pointer hover:bg-primary/90 transition-colors">
              <CameraIcon className="w-4 h-4 text-primary-foreground" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarUpload}
            />
          </div>
          <h1 className="text-xl font-bold mt-3 text-foreground">
            {profile.username || (isGuest && guestCode ? `Joueur #${guestCode}` : user?.email?.split('@')[0]) || 'Joueur'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isGuest
              ? `Compte invité${guestCode ? ` #${guestCode}` : ''} · progression sauvegardée`
              : user?.email}
          </p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-4">
            <TabsTrigger value="profile" className="flex items-center gap-1.5">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">{t('profile.tabs.profile')}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="inventory" 
              className="flex flex-col sm:flex-row items-center gap-1 py-2 px-1 relative data-[state=active]:bg-purple-600/25 data-[state=active]:text-purple-300 data-[state=active]:border-purple-500/40"
            >
              <img src={inventoryBagImg} alt="Inventaire" className="w-4 h-4 object-contain inline-block" />
              <span className="text-[11px] sm:text-xs font-semibold">{t('profile.tabs.inventory')}</span>
              {totalItemCount > 0 && (
                <span className="px-1.5 py-0.5 text-[9px] bg-purple-600 text-white rounded-full font-bold leading-none">
                  {totalItemCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="friends" 
              className="flex flex-col sm:flex-row items-center gap-1 py-2 px-1 relative data-[state=active]:bg-blue-600/25 data-[state=active]:text-blue-300 data-[state=active]:border-blue-500/40"
            >
              <Users className="w-4 h-4 text-blue-400" />
              <span className="text-[11px] sm:text-xs font-semibold">{t('profile.tabs.friends')}</span>
              {totalFriends > 0 && (
                <span className="px-1.5 py-0.5 text-[9px] bg-blue-600 text-white rounded-full font-bold leading-none">
                  {totalFriends}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">{t('profile.tabs.stats')}</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-1.5">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">{t('profile.tabs.settings')}</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-4">
            {isGuest && (
              <Card className="border-primary/40 bg-primary/5">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-primary">
                    <Sparkles className="w-5 h-5" />
                    Sauvegarder ma progression
                  </CardTitle>
                  <CardDescription>
                    Tu joues sans inscription avec ton numéro local {guestCode ? `#${guestCode}` : ''}. Lie un e-mail si tu veux retrouver toutes tes cartes sur un autre appareil.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pendingConfirmationEmail ? (
                    <div className="p-3 rounded-lg bg-primary/10 border border-primary/25 text-xs text-foreground">
                      Un e-mail de confirmation a été envoyé à <span className="font-bold">{pendingConfirmationEmail}</span>. Clique sur le lien reçu pour finaliser la liaison.
                    </div>
                  ) : null}
                  <form onSubmit={handleLinkGuestEmail} className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="link-email">Adresse e-mail</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="link-email"
                          type="email"
                          value={linkEmail}
                          onChange={(e) => setLinkEmail(e.target.value)}
                          placeholder="ton@email.com"
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="link-password">Nouveau mot de passe (8+ car.)</Label>
                      <Input
                        id="link-password"
                        type="password"
                        value={linkPassword}
                        onChange={(e) => setLinkPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                      />
                    </div>
                    <Button type="submit" variant="gold" disabled={linkingAccount} className="w-full">
                      {linkingAccount ? t('common.loading') : 'Sécuriser ce compte et garder mes cartes'}
                    </Button>
                  </form>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full text-xs"
                    onClick={() => navigate('/auth?next=/profile')}
                  >
                    J’ai déjà un compte (Connexion / Google / Apple)
                  </Button>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t('profile.info.title')}</CardTitle>
                <CardDescription>{t('profile.info.description')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">{t('profile.info.username')}</Label>
                  <Input
                    id="username"
                    value={profile.username || ''}
                    onChange={(e) => setProfile(prev => ({ ...prev, username: e.target.value }))}
                    placeholder={t('profile.info.usernamePlaceholder')}
                  />
                </div>
                <Button onClick={saveProfile} disabled={saving} className="w-full">
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? t('common.saving') : t('common.save')}
                </Button>
              </CardContent>
            </Card>

            {!isGuest && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Lock className="w-5 h-5" />
                    {t('profile.password.title')}
                  </CardTitle>
                  <CardDescription>{t('profile.password.description')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current-password">{t('profile.password.current')}</Label>
                    <Input
                      id="current-password"
                      type="password"
                      value={passwords.current}
                      onChange={(e) => setPasswords(prev => ({ ...prev, current: e.target.value }))}
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-password">{t('profile.password.new')}</Label>
                    <Input
                      id="new-password"
                      type="password"
                      value={passwords.new}
                      onChange={(e) => setPasswords(prev => ({ ...prev, new: e.target.value }))}
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">{t('profile.password.confirm')}</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      value={passwords.confirm}
                      onChange={(e) => setPasswords(prev => ({ ...prev, confirm: e.target.value }))}
                      placeholder="••••••••"
                    />
                  </div>
                  <Button 
                    onClick={changePassword} 
                    disabled={changingPassword || !passwords.new || !passwords.confirm}
                    variant="outline"
                    className="w-full"
                  >
                    {changingPassword ? t('profile.password.changing') : t('profile.password.change')}
                  </Button>
                </CardContent>
              </Card>
            )}

            <Button onClick={handleLogout} variant="destructive" className="w-full">
              <LogOut className="w-4 h-4 mr-2" />
              {t('profile.logout')}
            </Button>
          </TabsContent>

                    {/* Inventory Tab */}
          <TabsContent value="inventory" className="space-y-4">
            <ProfileInventory />
          </TabsContent>

          {/* Friends Tab */}
          <TabsContent value="friends" className="space-y-4">
            <FriendsTab />
          </TabsContent>

          {/* Stats Tab */}
          <TabsContent value="stats" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t('stats.title')}</CardTitle>
                <CardDescription>{t('stats.description')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-6">
                  <span className="text-4xl font-bold text-primary">{cardStats.total.toLocaleString()}</span>
                  <p className="text-sm text-muted-foreground">{t('stats.cardsOwned')}</p>
                </div>

                <div className="space-y-4">
                  {(['legendary', 'epic', 'rare', 'common'] as const).map((rarity) => (
                    <div key={rarity} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className={`font-medium bg-gradient-to-r ${getRarityColor(rarity)} bg-clip-text text-transparent`}>
                          {getRarityLabel(rarity)}
                        </span>
                        <span className="text-muted-foreground">{cardStats[rarity].toLocaleString()}</span>
                      </div>
                      <Progress 
                        value={cardStats.total > 0 ? (cardStats[rarity] / cardStats.total) * 100 : 0} 
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t('settings.title')}</CardTitle>
                <CardDescription>{t('settings.description')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Language */}
                <div className="space-y-2">
                  <Label>{t('settings.language')}</Label>
                  <Select
                    value={profile.language}
                    onValueChange={(value) => setProfile(prev => ({ ...prev, language: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* SFX */}
                <div className="space-y-3">
                  <Label>{t('settings.sfx')}</Label>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/50">
                    <div className="flex items-center gap-3">
                      {sfxMuted
                        ? <VolumeX className="w-5 h-5 text-muted-foreground" />
                        : <Volume2 className="w-5 h-5 text-primary" />
                      }
                      <div>
                        <p className="text-sm font-medium">{sfxMuted ? t('settings.sfxDisabled') : t('settings.sfxEnabled')}</p>
                        <p className="text-xs text-muted-foreground">{t('settings.sfxInGame')}</p>
                      </div>
                    </div>
                    <button
                      id="sfx-toggle"
                      onClick={handleToggleMute}
                      className={`relative w-12 h-6 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        sfxMuted ? 'bg-muted-foreground/30' : 'bg-primary'
                      }`}
                      aria-label="Toggle SFX"
                    >
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                        sfxMuted ? 'translate-x-0' : 'translate-x-6'
                      }`} />
                    </button>
                  </div>

                  {!sfxMuted && (
                    <div className="flex items-center gap-3 px-1">
                      <VolumeX className="w-4 h-4 text-muted-foreground shrink-0" />
                      <input
                        id="sfx-volume"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={sfxVolume}
                        onChange={handleVolumeChange}
                        className="flex-1 h-2 rounded-full accent-primary cursor-pointer"
                        aria-label="Volume SFX"
                      />
                      <Volume2 className="w-4 h-4 text-primary shrink-0" />
                    </div>
                  )}
                </div>

                {/* Replay tutorial */}
                <div className="space-y-2">
                  <Label>{t('settings.tutorial')}</Label>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      localStorage.removeItem('flipz_onboarding_done');
                      navigate('/');
                      setTimeout(() => window.dispatchEvent(new CustomEvent('flipz:replay-tutorial')), 100);
                    }}
                  >
                    <GraduationCap className="w-4 h-4 mr-2" />
                    {t('settings.replayTutorial')}
                  </Button>
                </div>

                {(isAdmin || isModerator) && (
                  <div className="space-y-2">
                    <Label>{t('settings.adminTab')}</Label>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/50">
                      <div className="flex items-center gap-3">
                        <Shield className="w-5 h-5 text-primary" />
                        <div>
                          <p className="text-sm font-medium">{hideAdmin ? t('settings.adminTabHidden') : t('settings.adminTabVisible')}</p>
                          <p className="text-xs text-muted-foreground">{t('settings.adminTabDesc')}</p>
                        </div>
                      </div>
                      <button
                        onClick={handleToggleAdmin}
                        className={`relative w-12 h-6 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          hideAdmin ? 'bg-muted-foreground/30' : 'bg-primary'
                        }`}
                      >
                        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                          hideAdmin ? 'translate-x-0' : 'translate-x-6'
                        }`} />
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>{t('settings.privacy')}</Label>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      // Ouvrir la politique de confidentialité
                      window.open('https://layce0.github.io/flipz-app/#privacy', '_blank');
                    }}
                  >
                    <Info className="w-4 h-4 mr-2" />
                    {t('settings.privacyPolicy')}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      // Ouvrir les conditions d'utilisation
                      window.open('https://layce0.github.io/flipz-app/#terms', '_blank');
                    }}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    {t('settings.terms')}
                  </Button>
                </div>

                {/* Signaler une publicité */}
                <div className="space-y-2">
                  <Label>{t('settings.support')}</Label>
                  <Button
                    variant="outline"
                    className="w-full text-amber-500 hover:text-amber-600 hover:bg-amber-50"
                    onClick={() => {
                      window.open('mailto:wintak.group@gmail.com?subject=Signalement%20de%20publicit%C3%A9%20inappropri%C3%A9e', '_self');
                    }}
                  >
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    {t('settings.reportAd')}
                  </Button>
                </div>

                <Button onClick={saveProfile} disabled={saving} className="w-full">
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? t('common.saving') : t('settings.saveSettings')}
                </Button>
                
                {/* Delete Account Section */}
                <div className="pt-6 mt-6 border-t border-border">
                  <h3 className="text-destructive font-semibold mb-2">{t('profile.dangerZone')}</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {t('profile.deleteWarning')}
                  </p>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="w-full" disabled={deletingAccount}>
                        {deletingAccount ? t('common.loading') : t('profile.deleteAccount')}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t('profile.deleteConfirmTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {t('profile.deleteConfirmDesc')}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteAccount} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          {t('profile.deleteAccount')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <Navigation />
    </div>
  );
};

export default Profile;
