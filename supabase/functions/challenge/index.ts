import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
import { getCycleMarketItems, getCycleId, type ChallengeReward } from '../_shared/challenge/catalog.ts';
import { tierForStreak, winsRarityGuess, guessOdds, CHALLENGE_RARITIES, CHALLENGE_MAX_STREAK } from '../_shared/challenge/rules.ts';
import { interpolateWeights } from '../_shared/challenge/probabilities.ts';
import { readChallengeBoosts } from '../_shared/challenge/boosts.ts';
import { resolveJokerCards } from '../_shared/challenge/jokers.ts';
import { marketItemPrice } from '../_shared/challenge/prices.ts';

const Body = z.object({ action: z.enum(['state','start','guess','cashout','buy','open','activate']), requestId: z.uuid().optional(), runId: z.uuid().optional(), streak: z.number().int().min(0).max(20).optional(), guess: z.enum(['higher','lower_or_equal']).optional(), itemId: z.string().max(100).optional(), cycleId: z.number().int().optional(), expectedPrice: z.number().int().min(0).max(2147483647).optional(), selectedCardIds: z.array(z.uuid()).max(10).default([]), inventoryId: z.uuid().optional() });
type Card = { id: string; rarity: string; booster_id: string | null; [key: string]: unknown };
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
function pick(pool: Card[]): Card { if (!pool.length) throw new Error('Aucune carte disponible pour cette récompense.'); return pool[Math.floor(random() * pool.length)]; }
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Méthode non autorisée.' },405);
  try {
    const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); const anon = Deno.env.get('SUPABASE_ANON_KEY');
    if (!url || !key || !anon) return reply({ error: 'Service indisponible.' },503);
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return reply({ error: 'Connexion requise.' },401);
    const auth = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (!user || authError) return reply({ error: 'Connexion requise.' },401);
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return reply({ error: 'Demande invalide.' },400);
    const body = parsed.data; const db = createClient(url, key);
    const checked = async (query: PromiseLike<{ data: any; error: any }>) => { const { data, error } = await query; if (error) throw error; return data; };
    const now = Date.now(); const cycleId = getCycleId(now);
    const priceRows = await checked(db.from('challenge_market_prices').select('item_id,price'));
    const marketPrices: Record<string,number> = Object.fromEntries(priceRows.map((row:{item_id:string;price:number}) => [row.item_id,row.price]));
    const events = await checked(db.from('events').select('name').eq('is_active',true).eq('is_draft',false).lte('start_at',new Date(now).toISOString()).gt('end_at',new Date(now).toISOString()));
    const boosters = await checked(db.from('boosters').select('id,name,rarity_colors,is_active'));
    const config = await checked(db.from('app_config').select('value').eq('key','event_daily_booster').maybeSingle());
    let replacement: { boosterId?: string; isDailyReplacement?: boolean } = {};
    try { replacement = JSON.parse(config?.value || '{}'); } catch { /* ignore invalid metadata */ }
    const eventBooster = replacement.isDailyReplacement === false ? null : boosters.find((b:any) => b.is_active && ((replacement.isDailyReplacement && b.id===replacement.boosterId) || b.rarity_colors?.__event_replacement==='true'));
    const halloween = !!eventBooster || events.some((e: {name:string}) => /halloween/i.test(e.name));
    const all: Card[] = await checked(db.from('cards').select('*').lte('release_date',new Date(now).toISOString().slice(0,10)));
    const base = all.filter(c => !c.booster_id);
    const eventPool = all.filter(c => !!c.booster_id && halloween && (eventBooster ? c.booster_id===eventBooster.id : boosters.some((b:any)=>b.id===c.booster_id && b.is_active && /halloween/i.test(b.name))));
    const poolFor=(rarity:string) => rarity==='event' ? eventPool : base.filter(c=>c.rarity===rarity);
    const jokerCardIds = Object.fromEntries(['rare','epic','legendary','event'].map(rarity => [rarity,poolFor(rarity).map(card => card.id)]));
    const counts = Object.fromEntries(CHALLENGE_RARITIES.map(r => [r,base.filter(c => c.rarity===r).length])) as Record<typeof CHALLENGE_RARITIES[number],number>;
    const safeRun = (r: any) => r ? { id:r.id, streak:r.streak, status:r.status, currentCard:all.find(c => c.id===r.current_card_id), odds:guessOdds(all.find(c => c.id===r.current_card_id)?.rarity || 'common',counts) } : null;
    const state = async () => {
      const wallet = await checked(db.from('challenge_wallets').select('*').eq('user_id',user.id).maybeSingle());
      const purchases = await checked(db.from('challenge_purchases').select('item_id').eq('user_id',user.id).eq('cycle_id',cycleId));
      const inventory = await checked(db.from('challenge_inventory').select('*').eq('user_id',user.id).order('created_at',{ascending:false}));
      const run = await checked(db.from('challenge_runs').select('*').eq('user_id',user.id).eq('status','active').maybeSingle());
      const profile = await checked(db.from('profiles').select('last_daily_card_at').eq('id',user.id).maybeSingle());
      return { coins:wallet?.coins || 0, cycleId, serverTime:Date.now(), halloween, marketPrices, jokerCardIds, purchasedSlots:purchases.map((p:any)=>p.item_id), inventory, run:safeRun(run), lastDailyCardAt:profile?.last_daily_card_at };
    };
    if (body.action==='state') return reply(await state());
    if (!body.requestId) return reply({ error:'Identifiant de demande manquant.' },400);
    const previous = await checked(db.from('challenge_requests').select('response').eq('user_id',user.id).eq('request_id',body.requestId).maybeSingle());
    const hydrate = async (receipt: any) => ({ ...receipt, ...(await state()), run:receipt.run ? safeRun(receipt.run) : (await state()).run, deliveredIds: (receipt.inventory || []).map((entry:any) => entry.id) });
    if (previous) return reply(await hydrate(previous.response));
    let input: Record<string,unknown> = {}; let reward: ChallengeReward = {}; let coins=0; let revealedCard: Card | undefined; let win: boolean | undefined;
    if (body.action==='start') {
      const current=pick(base); input={current:current.id,next:pick(base.filter(c=>c.id!==current.id)).id};
    } else if (body.action==='guess' || body.action==='cashout') {
      if (!body.runId || body.streak===undefined) return reply({error:'Partie manquante.'},400);
      const run=await checked(db.from('challenge_runs').select('*').eq('id',body.runId).eq('user_id',user.id).maybeSingle());
      if (!run || run.status!=='active' || run.streak!==body.streak) return reply({ ...(await state()), stale:true });
      input={runId:run.id,streak:run.streak};
      if (body.action==='guess') {
        if (!body.guess) return reply({error:'Choisissez plus ou moins rare.'},400);
        const current=all.find(c=>c.id===run.current_card_id); revealedCard=all.find(c=>c.id===run.next_card_id);
        if (!current || !revealedCard) throw new Error('Carte indisponible.');
        win=winsRarityGuess(current.rarity,revealedCard.rarity,body.guess);
        input={...input,win,next:pick(base.filter(c=>c.id!==revealedCard?.id)).id};
      }
      const level=body.action==='cashout' ? run.streak : win && run.streak===(CHALLENGE_MAX_STREAK - 1) ? CHALLENGE_MAX_STREAK : 0;
      if(level) { const tier=tierForStreak(level); if(tier) { coins=tier.coins; reward={packs:tier.pack?[tier.pack]:[],potions:tier.potion?[tier.potion]:[],cards:tier.cardRarity?[{rarity:tier.cardRarity,count:1}]:[]}; } }
    } else if (body.action==='buy') {
      if(body.cycleId!==cycleId) return reply({error:'Le marché vient de se renouveler.'},409);
      const item=getCycleMarketItems(cycleId,halloween).find(i=>i.id===body.itemId);
      if(!item) return reply({error:'Article indisponible dans cet arrivage.'},400);
      const price=marketItemPrice(item,marketPrices);
      if (body.expectedPrice !== undefined && body.expectedPrice !== price) return reply({error:'Le prix a changé. Actualisez le marché avant d’acheter.'},409);
      input={itemId:item.id,cycleId,price}; reward=item.reward;
    } else { if(!body.inventoryId) return reply({error:'Objet manquant.'},400); input={inventoryId:body.inventoryId}; }
    const cards: Card[]=[]; const inventory: {kind:string;payload:unknown}[]=[];
    for(const r of reward.cards || []) for(let i=0;i<r.count;i++) cards.push(pick(poolFor(r.rarity)));
    try { cards.push(...resolveJokerCards(reward,body.selectedCardIds,poolFor)); }
    catch(error) { return reply({error:error instanceof Error ? error.message : 'Sélection de cartes invalide.'},400); }
    const boosts=await readChallengeBoosts(db,user.id);
    for(const pack of reward.packs || []) {
      const pool=pack.type==='halloween' ? eventPool : base;
      if(!pool.length) throw new Error('Booster indisponible.');
      const rows=await checked(db.from('pack_probability_tables').select('*').eq('pack_type',`paid_${pack.type==='halloween' ? pack.ultra?'ultra':pack.lucky?'lucky':'standard' : pack.type}`));
      const table=Object.fromEntries(rows.map((r:any)=>[Number(r.luck_multiplier),{common:Number(r.common_rate),rare:Number(r.rare_rate),epic:Number(r.epic_rate),legendary:Number(r.legendary_rate)}]));
      const weights=interpolateWeights(table,boosts.luck,{common:60,rare:25,epic:12,legendary:3});
      const count=Math.round(pack.cardCount*boosts.count)+boosts.bonus; const drawn:Card[]=[];
      for(let i=0;i<count;i++) { const effective=CHALLENGE_RARITIES.map(r=>({r,w:pool.some(c=>c.rarity===r)?weights[r]:0})); let roll=random()*effective.reduce((s,r)=>s+r.w,0); let rarity=effective[0].r; for(const r of effective){roll-=r.w;if(roll<=0){rarity=r.r;break;}} drawn.push(pick(pool.filter(c=>c.rarity===rarity))); }
      inventory.push({kind:'pack',payload:{packId:`challenge_${pack.type}`,packType:pack.type,name:pack.name,cardCount:drawn.length,cards:drawn}});
    }
    for(const potion of reward.potions || []) inventory.push({kind:'potion',payload:{type:potion.type,name:potion.name,description:potion.name,config:{multiplier:potion.multiplier,bonus:potion.bonus,duration_hours:potion.durationHours}}});
    const committed=await checked(db.rpc('challenge_commit_v2',{_user_id:user.id,_request_id:body.requestId,_action:body.action,_input:input,_delivery:{coins,cards,inventory,dailyRecharges:reward.dailyRecharges,streakShields:reward.streakShields},_public:{revealedCard,win}}));
    return reply(await hydrate(committed));
  } catch(error) {
    console.error('challenge:',error);
    const message=error instanceof Error ? error.message : typeof error==='object' && error && 'message' in error ? String(error.message) : '';
    const safe=/^(Pièces insuffisantes|Article déjà épuisé|La réserve|Partie déjà|Objet déjà|Aucune carte|Booster indisponible|Choisissez)/.test(message);
    return reply({error:safe?message:'Impossible de terminer cette action. Réessayez.'},safe?409:500);
  }
});