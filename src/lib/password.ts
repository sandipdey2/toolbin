/** Cryptographically secure password / passphrase generation (pure logic, unit-tested). */

export const CHARSETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>?',
};
const AMBIGUOUS = /[Il1O0o|`'"\\]/g;

export interface PasswordOptions {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous?: boolean;
}

/** Uniform random integer in [0, max) using rejection sampling. */
export function secureRandomInt(max: number, rnd: (n: number) => Uint32Array = defaultRnd): number {
  if (max <= 0) throw new Error('max must be positive');
  const limit = Math.floor(0x100000000 / max) * max;
  for (;;) {
    const v = rnd(1)[0];
    if (v < limit) return v % max;
  }
}

function defaultRnd(n: number) {
  const a = new Uint32Array(n);
  globalThis.crypto.getRandomValues(a);
  return a;
}

export function buildCharset(o: PasswordOptions): string[] {
  const sets: string[] = [];
  if (o.lower) sets.push(CHARSETS.lower);
  if (o.upper) sets.push(CHARSETS.upper);
  if (o.digits) sets.push(CHARSETS.digits);
  if (o.symbols) sets.push(CHARSETS.symbols);
  return o.excludeAmbiguous ? sets.map((s) => s.replace(AMBIGUOUS, '')) : sets;
}

export function generatePassword(o: PasswordOptions, rnd?: (n: number) => Uint32Array): string {
  const sets = buildCharset(o).filter(Boolean);
  if (!sets.length) throw new Error('Select at least one character type.');
  const all = sets.join('');
  const len = Math.max(sets.length, Math.min(256, Math.floor(o.length)));
  const chars: string[] = [];
  // guarantee at least one char from each selected set
  for (const s of sets) chars.push(s[secureRandomInt(s.length, rnd)]);
  while (chars.length < len) chars.push(all[secureRandomInt(all.length, rnd)]);
  // shuffle (Fisher–Yates)
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1, rnd);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function passwordEntropyBits(o: PasswordOptions): number {
  const size = buildCharset(o).join('').length;
  if (!size) return 0;
  return Math.round(o.length * Math.log2(size) * 10) / 10;
}

export function strengthLabel(bits: number): string {
  if (bits < 40) return 'Weak';
  if (bits < 60) return 'Fair';
  if (bits < 80) return 'Strong';
  return 'Very strong';
}

export const WORDLIST = `able acid acre aged also area army away baby back ball band bank base bath bear beat been beer bell belt bend best bike bill bird bite blue boat body bold bolt bond bone book boot born boss both bowl bulk burn bush busy cafe cage cake call calm came camp card care cart case cash cash cave cell chat chef chin chip city clam clap clay clip club clue coal coat code coin cold colt comb cook cool cope copy cord corn cost cozy crab crew crop crow cube cult curb cure curl cute damp dare dark dart dash data dawn deal dear debt deck deep deer desk dial dice diet dime dirt disc dish disk dock doll dome door dose dove down doze drag draw drew drip drop drum duck duel duke dull dune dusk dust duty each earl earn ease east easy echo edge edit else emit envy epic even ever exam exit face fact fade fail fair fake fall fame farm fast fate fawn fear feat feed feel feet fell felt fern feud file fill film find fine fire firm fish fist five flag flame flap flat flaw flax flea fled flew flex flip flop flow flux foam foil fold folk fond font food fool foot ford fork form fort foul four fowl free frog fuel full fume fund fury fuse gain gala gale game gang gate gave gaze gear gene gift gild gill girl give glad glow glue goal goat gold golf gone good gown grab gram gray grew grid grim grin grip grit grow gulf gust hail hair half hall halt hand hang hard hare harm harp hash hast haul have hawk haze head heal heap hear heat heel held helm help herb herd here hero hide high hike hill hint hire hive hold hole holy home hood hook hope horn hose host hour howl huge hull hunt hurl hurt hush husk hymn icon idea idle inch iris iron isle item jade jail jazz jeep jerk join joke jolt jump june junk jury keen keep kelp kept kick kiln kind king kite knee knew knit knob knot know lace lack lady laid lake lamb lamp land lane lark lash lass last lava lawn lazy lead leaf leak lean leap left lend lens lent less levy liar lice lick life lift like lily limb lime limp line link lion list live load loaf loan lock loft logo lone long look loom loop lord lore lose loss lost loud love luck lull lump lung lure lush lute lynx made maid mail main make male mall malt mane many maps mare mark mars mask mass mast mate math maze meal mean meat meek meet meld melt memo mend menu mere mesh mess mild mile milk mill mind mine mint mist mite moat mock mode mold monk mood moon moor more moss most moth move muck mule muse mush musk must mute myth nail name navy near neat neck need neon nest news next nice nine node none nook noon norm nose note noun nova nude oath obey odor okay omen once only onto onyx ooze opal open oral oval oven over owed owls pace pack pact page paid pail pain pair pale palm pane park part pass past path pave pawn peak pear peat peck peek peel peer pelt perk pest pick pier pike pile pill pine ping pink pint pipe pith pity plan play plea plot plow plug plum plus poem poet pole poll polo pond pony pool poor pope pork port pose post pour pray prep prey prop prow puff pull pulp puma pump punk pupa pure push quay queen quest queue quick quiet quill quilt quit quiz race rack raft rage raid rail rain rake ramp rang rank rare rash rate rave rays read real reap rear reed reef reel rein rely rend rent rest rice rich ride rift rim ring riot ripe rise risk rite road roam roar robe rock rode role roll roof rook room root rope rose rosy rout ruby rude ruin rule rump rune rung runt ruse rush rust sack safe sage sail sake sale salt same sand sane sang sash save scab seal seam sear seat seed seek seem seen self sell send sent sewn shed ship shoe shop shot show shut sick side sift sigh sign silk sill silt sing sink site size skate skin skip slab slag slam slap sled slew slid slim slip slit slob slot slow slug slum slur smug snag snap snip snob snow snug soak soap soar sock soda sofa soft soil sold sole solo some song soon soot sore sort soul soup sour sown span spar spat spin spit spot spun spur stab stag star stay stem step stew stir stop stub stud stun such suit sulk sung sunk sure surf swan swap sway swim swir`.split(/\s+/).filter((w, i, a) => w.length >= 3 && a.indexOf(w) === i);

export function generatePassphrase(words: number, separator = '-', capitalize = false, addNumber = false, rnd?: (n: number) => Uint32Array): string {
  const out: string[] = [];
  for (let i = 0; i < words; i++) {
    let w = WORDLIST[secureRandomInt(WORDLIST.length, rnd)];
    if (capitalize) w = w[0].toUpperCase() + w.slice(1);
    out.push(w);
  }
  if (addNumber) out.push(String(secureRandomInt(100, rnd)));
  return out.join(separator);
}

export function passphraseEntropyBits(words: number, addNumber = false) {
  return Math.round((words * Math.log2(WORDLIST.length) + (addNumber ? Math.log2(100) : 0)) * 10) / 10;
}
