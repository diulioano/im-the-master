/**
 * Catálogo de animações para todas as magias e habilidades da base do SRD 5.1.
 * Cada efeito combina um tema visual/sonoro (`kind`) com uma forma de entrega
 * (`form`), mantendo o traço de papel e lápis de cor do tabuleiro.
 */
import { finalAbilities, modOf, proficiencyOf, type Character } from "./character";
import { counterOf } from "./classes";
import { withMod } from "./dice";
import type { Spell } from "./spells";
import type { Ability, Area, MonsterAttack } from "./srd";

export const EFFECT_KINDS = [
  "fogo",
  "gelo",
  "raio",
  "trovao",
  "acido",
  "veneno",
  "radiante",
  "necrotico",
  "psiquico",
  "energia",
  "cura",
  "escudo",
  "natureza",
  "portal",
  "ilusao",
  "visao",
  "mutacao",
  "furia",
  "musica",
] as const;
export type EffectKind = (typeof EFFECT_KINDS)[number];

/** Como a animação se move ou nasce no tabuleiro. */
export const EFFECT_FORMS = ["projetil", "raio", "toque", "queda", "aura", "area", "onda"] as const;
export type EffectForm = (typeof EFFECT_FORMS)[number];

export type EffectStyle = { label: string; color: string; accent: string; dark: string };
export const EFFECT_STYLE: Record<EffectKind, EffectStyle> = {
  fogo: { label: "Fogo", color: "#f06420", accent: "#ffd23f", dark: "#b5261e" },
  gelo: { label: "Frio", color: "#4fb5e6", accent: "#dff4ff", dark: "#1f68a6" },
  raio: { label: "Elétrico", color: "#f2c82e", accent: "#4a9df0", dark: "#1b4b9c" },
  trovao: { label: "Trovejante", color: "#4c7bc4", accent: "#b8d0f2", dark: "#1b2f8f" },
  acido: { label: "Ácido", color: "#6ec428", accent: "#dbf554", dark: "#2b6b16" },
  veneno: { label: "Veneno", color: "#589932", accent: "#a3d455", dark: "#2e4d1b" },
  radiante: { label: "Radiante", color: "#f2bf24", accent: "#fff4b8", dark: "#b87414" },
  necrotico: { label: "Necrótico", color: "#68338f", accent: "#b484e0", dark: "#26163d" },
  psiquico: { label: "Psíquico", color: "#d9468f", accent: "#f7a3ce", dark: "#7a205c" },
  energia: { label: "Energia", color: "#7a4fd0", accent: "#c2a3fa", dark: "#3b2285" },
  cura: { label: "Cura", color: "#34a853", accent: "#b8f2ca", dark: "#1b6b33" },
  escudo: { label: "Proteção", color: "#2f6fde", accent: "#a8ccff", dark: "#1b2f8f" },
  natureza: { label: "Natureza", color: "#439c47", accent: "#b4de6f", dark: "#5c4223" },
  portal: { label: "Portal", color: "#17a398", accent: "#88ebe0", dark: "#165c6b" },
  ilusao: { label: "Ilusão", color: "#8e6ad9", accent: "#66cde0", dark: "#563294" },
  visao: { label: "Visão", color: "#2a8ac4", accent: "#ffe14a", dark: "#1b2f8f" },
  mutacao: { label: "Transmutação", color: "#e68a2e", accent: "#ffd23f", dark: "#8c4a14" },
  furia: { label: "Fúria", color: "#d8262f", accent: "#f59c24", dark: "#7d121a" },
  musica: { label: "Música", color: "#e6a822", accent: "#d9468f", dark: "#2f6fde" },
};

export type EffectSpec = {
  kind: EffectKind;
  form: EffectForm;
  /** Permite mirar na própria peça (curas, buffs, toque). */
  self?: boolean;
  /** Sai na própria peça com um clique, sem pedir alvo no mapa. */
  instant?: boolean;
};

/* ---------- magias (todas as 319 do SRD) ---------- */

const DAMAGE_KIND: Record<string, EffectKind> = {
  fire: "fogo",
  cold: "gelo",
  lightning: "raio",
  thunder: "trovao",
  acid: "acido",
  poison: "veneno",
  radiant: "radiante",
  necrotic: "necrotico",
  psychic: "psiquico",
  force: "energia",
  bludgeoning: "energia",
  piercing: "energia",
  slashing: "energia",
};

const SCHOOL_KIND: Record<string, EffectKind> = {
  abjuracao: "escudo",
  abjuration: "escudo",
  conjuracao: "portal",
  conjuration: "portal",
  adivinhacao: "visao",
  divination: "visao",
  encantamento: "psiquico",
  enchantment: "psiquico",
  evocacao: "energia",
  evocation: "energia",
  ilusao: "ilusao",
  illusion: "ilusao",
  necromancia: "necrotico",
  necromancy: "necrotico",
  transmutacao: "mutacao",
  transmutation: "mutacao",
};

/** Magias cuja identidade visual foge do padrão cru da escola ou do tipo de dano. */
const SPELL_KIND: Record<string, EffectKind> = {
  /* fogo e luz */
  "continual-flame": "fogo",
  "flame-strike": "fogo",
  "daylight": "radiante",
  "light": "radiante",
  "dancing-lights": "radiante",
  "faerie-fire": "radiante",
  "hallow": "radiante",
  "divine-word": "radiante",
  "beacon-of-hope": "radiante",
  "holy-aura": "radiante",
  /* gelo e vento/trovão */
  "sleet-storm": "gelo",
  "gust-of-wind": "trovao",
  "wind-wall": "trovao",
  "earthquake": "trovao",
  "reverse-gravity": "trovao",
  "thaumaturgy": "trovao",
  /* veneno, sombra e necromancia */
  "stinking-cloud": "veneno",
  "darkness": "necrotico",
  "black-tentacles": "necrotico",
  "weird": "necrotico",
  "fear": "psiquico",
  /* proteção e abjuração fora da escola */
  "resilient-sphere": "escudo",
  "forcecage": "escudo",
  "wall-of-force": "escudo",
  "tiny-hut": "escudo",
  "contingency": "escudo",
  "sequester": "escudo",
  "rope-trick": "portal",
  "dimension-door": "portal",
  "blink": "portal",
  "etherealness": "portal",
  "astral-projection": "portal",
  "faithful-hound": "portal",
  "arcane-hand": "energia",
  "blade-barrier": "energia",
  "telekinesis": "energia",
  /* cura e restauração */
  "revivify": "cura",
  "raise-dead": "cura",
  "resurrection": "cura",
  "true-resurrection": "cura",
  "spare-the-dying": "cura",
  "lesser-restoration": "cura",
  "greater-restoration": "cura",
  "remove-curse": "cura",
  "heroes-feast": "cura",
  "reincarnate": "cura",
  "purify-food-and-drink": "cura",
  "gentle-repose": "cura",
  "goodberry": "cura",
  "death-ward": "cura",
  "mending": "cura",
  /* natureza, água, terra e plantas */
  "control-water": "natureza",
  "create-or-destroy-water": "natureza",
  "create-food-and-water": "natureza",
  "entangle": "natureza",
  "web": "natureza",
  "grease": "natureza",
  "plant-growth": "natureza",
  "spike-growth": "natureza",
  "wall-of-thorns": "natureza",
  "insect-plague": "natureza",
  "barkskin": "natureza",
  "druidcraft": "natureza",
  "shillelagh": "natureza",
  "speak-with-animals": "natureza",
  "speak-with-plants": "natureza",
  "animal-friendship": "natureza",
  "animal-messenger": "natureza",
  "animal-shapes": "natureza",
  "awaken": "natureza",
  "conjure-animals": "natureza",
  "conjure-woodland-beings": "natureza",
  "conjure-fey": "natureza",
  "giant-insect": "natureza",
  "commune-with-nature": "natureza",
  "locate-animals-or-plants": "natureza",
  "move-earth": "natureza",
  "passwall": "natureza",
  "meld-into-stone": "natureza",
  "stone-shape": "natureza",
  "wall-of-stone": "natureza",
  "tree-stride": "natureza",
  "transport-via-plants": "natureza",
  "water-breathing": "natureza",
  "water-walk": "natureza",
  "control-weather": "natureza",
  "wind-walk": "natureza",
  "stoneskin": "natureza",
  "flesh-to-stone": "natureza",
  /* ilusão e prismático */
  "color-spray": "ilusao",
  "prismatic-spray": "ilusao",
  "prismatic-wall": "ilusao",
  "pass-without-trace": "ilusao",
  "nondetection": "ilusao",
  "silence": "ilusao",
  /* música, bênção e inspiração */
  "bless": "musica",
  "heroism": "musica",
  "calm-emotions": "musica",
  "irresistible-dance": "musica",
  "enthrall": "musica",
  "hideous-laughter": "musica",
  "magic-mouth": "musica",
  "sending": "musica",
  "message": "musica",
  /* visão */
  "darkvision": "visao",
  "blindness-deafness": "visao",
  "eyebite": "necrotico",
};

/** Magias de alcance pessoal cuja área emana ao redor de quem conjura. */
const SELF_WAVES = new Set([
  "antilife-shell",
  "antimagic-field",
  "detect-evil-and-good",
  "detect-magic",
  "detect-poison-and-disease",
  "globe-of-invulnerability",
  "holy-aura",
  "speak-with-plants",
  "tiny-hut",
  "spirit-guardians",
  "prayer-of-healing",
  "pass-without-trace",
  "word-of-recall",
  "beacon-of-hope",
  "control-weather",
]);

/** Magias pessoais que vestem o conjurador em vez de pedir mira. */
const SELF_AURAS = new Set([
  "fire-shield",
  "false-life",
  "shield",
  "misty-step",
  "mirror-image",
  "blur",
  "blink",
  "disguise-self",
  "expeditious-retreat",
  "alter-self",
  "etherealness",
  "time-stop",
  "wish",
  "shapechange",
  "see-invisibility",
  "comprehend-languages",
  "detect-thoughts",
  "divine-favor",
  "branding-smite",
  "tree-stride",
  "mislead",
  "contingency",
  "glibness",
  "eyebite",
  "augury",
  "commune",
  "commune-with-nature",
  "contact-other-plane",
  "divination",
  "find-the-path",
  "legend-lore",
  "locate-animals-or-plants",
  "locate-creature",
  "locate-object",
  "scrying",
  "speak-with-animals",
  "dispel-evil-and-good",
  "magic-jar",
]);

/** Magias de projétil em arco (incluindo as sem ataque, como Mísseis mágicos). */
const PROJECTILE_SPELLS = new Set([
  "magic-missile",
  "acid-arrow",
  "fire-bolt",
  "eldritch-blast",
  "guiding-bolt",
  "chill-touch",
  "produce-flame",
]);

/** Magias que caem do alto ou irrompem direto sobre o alvo. */
const SKYFALL_SPELLS = new Set([
  "sacred-flame",
  "blight",
  "harm",
  "heat-metal",
  "hellish-rebuke",
  "acid-splash",
  "poison-spray",
  "power-word-kill",
  "power-word-stun",
  "divine-word",
  "flame-blade",
]);

/** Magias de raio/feixe direto entre conjurador e alvo. */
const BEAM_SPELLS = new Set([
  "ray-of-frost",
  "scorching-ray",
  "disintegrate",
  "chain-lightning",
  "finger-of-death",
  "ray-of-enfeeblement",
  "vicious-mockery",
  "feeblemind",
  "phantasmal-killer",
  "healing-word",
  "heal",
  "mass-healing-word",
  "mass-heal",
  "bless",
  "bane",
  "counterspell",
  "dispel-magic",
  "banishment",
  "hold-person",
  "hold-monster",
  "charm-person",
  "dominate-person",
  "dominate-beast",
  "dominate-monster",
  "command",
  "hunters-mark",
  "polymorph",
  "haste",
  "shield-of-faith",
  "sanctuary",
  "maze",
  "imprisonment",
  "flesh-to-stone",
  "blindness-deafness",
  "enlarge-reduce",
  "levitate",
  "telekinesis",
  "aid",
]);

/** Magias que aceitam resistência contra alvos relutantes, mas também podem ser lançadas em si ou aliados. */
const SELF_CAPABLE_SPELLS = new Set([
  "polymorph",
  "true-polymorph",
  "enlarge-reduce",
  "levitate",
  "sanctuary",
  "plane-shift",
  "sequester",
]);

const plainKey = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export type SpellLike = Pick<Spell, "id" | "school" | "range" | "attack" | "melee" | "area" | "damage" | "damageType" | "heal" | "save">;

/** Resolve o tema e a forma de animação de qualquer uma das 319 magias do SRD. */
export function spellEffect(s: SpellLike): EffectSpec {
  const kind: EffectKind =
    SPELL_KIND[s.id] ??
    (s.damageType ? DAMAGE_KIND[s.damageType] : undefined) ??
    (s.heal ? "cura" : undefined) ??
    SCHOOL_KIND[plainKey(s.school)] ??
    "energia";

  const hostile = Boolean(s.attack || s.damage?.length || s.save);
  const canSelf = !hostile || SELF_CAPABLE_SPELLS.has(s.id);
  const touch = plainKey(s.range) === "toque";
  const personal = plainKey(s.range) === "pessoal";

  if (SELF_AURAS.has(s.id)) return { kind, form: "aura", instant: true, self: true };
  if (SELF_WAVES.has(s.id)) return { kind, form: "onda", instant: true, self: true };
  if (s.area) return { kind, form: "area", ...(canSelf ? { self: true } : {}) };
  if (PROJECTILE_SPELLS.has(s.id)) return { kind, form: "projetil" };
  if (SKYFALL_SPELLS.has(s.id)) return { kind, form: "queda" };
  if (BEAM_SPELLS.has(s.id)) return { kind, form: "raio", ...(canSelf ? { self: true } : {}) };
  if (s.melee || touch) return { kind, form: "toque", ...(canSelf ? { self: true } : {}) };
  if (personal) return { kind, form: "aura", instant: true, self: true };
  if (s.attack) return { kind, form: "projetil" };
  if (s.damage?.length) return { kind, form: "queda" };
  return { kind, form: "raio", ...(canSelf ? { self: true } : {}) };
}

/** Infere um tema para magias livres escritas na mão em "Lançar magia de dano". */
export function guessEffectKind(name: string): EffectKind {
  const q = plainKey(name);
  if (/fogo|chama|incend|meteor|queim|calor|brasa|infer|solar|ignis/.test(q)) return "fogo";
  if (/gelo|frio|neve|geada|congel|graniz|nev/.test(q)) return "gelo";
  if (/relamp|raio\b|eletr|choq|tempest/.test(q)) return "raio";
  if (/trova|onda|despedac|vento|sonic|estron/.test(q)) return "trovao";
  if (/acid|corros/.test(q)) return "acido";
  if (/venen|toxic|fetid|praga|nevoa mortal/.test(q)) return "veneno";
  if (/sagrad|divin|radian|luz|lunar|ben[cç]|halo/.test(q)) return "radiante";
  if (/mort|necro|vampir|sombr|escur|malogr|trev|maldic/.test(q)) return "necrotico";
  if (/psiqu|ment|sonho|medo|sono|encant|zombar|pesadel/.test(q)) return "psiquico";
  if (/cur|vida|restaur|reviv|ressur|regener/.test(q)) return "cura";
  if (/escud|prote|armadur|barreira|santu|dissip|contra/.test(q)) return "escudo";
  if (/planta|espinh|teia|terra|agua|natur|pedra|fera|animal/.test(q)) return "natureza";
  if (/portal|teletrans|passo|nevoa|dimens|invoc|conjur/.test(q)) return "portal";
  if (/ilus|invis|espelh|silenc|prism|croma/.test(q)) return "ilusao";
  if (/detect|visao|olho|marca|sentid/.test(q)) return "visao";
  return "energia";
}

/* ---------- habilidades de classe, traços raciais e poderes ---------- */

const FEATURE_EFFECT: Record<string, EffectSpec> = {
  /* bárbaro */
  "rage": { kind: "furia", form: "aura", instant: true },
  "barbarian-unarmored-defense": { kind: "escudo", form: "aura", instant: true },
  "reckless-attack": { kind: "furia", form: "aura", instant: true },
  "danger-sense": { kind: "visao", form: "aura", instant: true },
  "frenzy": { kind: "furia", form: "aura", instant: true },
  "barbarian-extra-attack": { kind: "furia", form: "aura", instant: true },
  "fast-movement": { kind: "mutacao", form: "aura", instant: true },
  "mindless-rage": { kind: "furia", form: "aura", instant: true },
  "feral-instinct": { kind: "visao", form: "aura", instant: true },
  "brutal-critical-1-die": { kind: "furia", form: "toque" },
  "brutal-critical-2-dice": { kind: "furia", form: "toque" },
  "brutal-critical-3-dice": { kind: "furia", form: "toque" },
  "intimidating-presence": { kind: "psiquico", form: "raio" },
  "relentless-rage": { kind: "furia", form: "aura", instant: true },
  "retaliation": { kind: "furia", form: "toque" },
  "persistent-rage": { kind: "furia", form: "aura", instant: true },
  "indomitable-might": { kind: "furia", form: "aura", instant: true },
  "primal-champion": { kind: "furia", form: "aura", instant: true },

  /* bardo */
  "bardic-inspiration-d6": { kind: "musica", form: "raio", self: true },
  "bardic-inspiration-d8": { kind: "musica", form: "raio", self: true },
  "bardic-inspiration-d10": { kind: "musica", form: "raio", self: true },
  "bardic-inspiration-d12": { kind: "musica", form: "raio", self: true },
  "jack-of-all-trades": { kind: "musica", form: "aura", instant: true },
  "song-of-rest-d6": { kind: "cura", form: "onda", instant: true },
  "song-of-rest-d8": { kind: "cura", form: "onda", instant: true },
  "song-of-rest-d10": { kind: "cura", form: "onda", instant: true },
  "song-of-rest-d12": { kind: "cura", form: "onda", instant: true },
  "bonus-proficiencies": { kind: "musica", form: "aura", instant: true },
  "cutting-words": { kind: "trovao", form: "raio" },
  "bard-expertise-1": { kind: "musica", form: "aura", instant: true },
  "bard-expertise-2": { kind: "musica", form: "aura", instant: true },
  "font-of-inspiration": { kind: "musica", form: "aura", instant: true },
  "countercharm": { kind: "musica", form: "onda", instant: true },
  "additional-magical-secrets": { kind: "energia", form: "aura", instant: true },
  "magical-secrets-1": { kind: "energia", form: "aura", instant: true },
  "magical-secrets-2": { kind: "energia", form: "aura", instant: true },
  "magical-secrets-3": { kind: "energia", form: "aura", instant: true },
  "peerless-skill": { kind: "musica", form: "aura", instant: true },
  "superior-inspiration": { kind: "musica", form: "aura", instant: true },

  /* bruxo */
  "pact-magic": { kind: "necrotico", form: "aura", instant: true },
  "dark-ones-blessing": { kind: "necrotico", form: "aura", instant: true },
  "eldritch-invocations": { kind: "necrotico", form: "aura", instant: true },
  "pact-boon": { kind: "portal", form: "aura", instant: true },
  "dark-ones-own-luck": { kind: "necrotico", form: "aura", instant: true },
  "fiendish-resilience": { kind: "escudo", form: "aura", instant: true },
  "mystic-arcanum-6th-level": { kind: "necrotico", form: "aura", instant: true },
  "mystic-arcanum-7th-level": { kind: "necrotico", form: "aura", instant: true },
  "mystic-arcanum-8th-level": { kind: "necrotico", form: "aura", instant: true },
  "mystic-arcanum-9th-level": { kind: "necrotico", form: "aura", instant: true },
  "hurl-through-hell": { kind: "necrotico", form: "queda" },
  "eldritch-master": { kind: "portal", form: "aura", instant: true },

  /* clérigo */
  "domain-spells-1": { kind: "radiante", form: "aura", instant: true },
  "domain-spells-2": { kind: "radiante", form: "aura", instant: true },
  "domain-spells-3": { kind: "radiante", form: "aura", instant: true },
  "domain-spells-4": { kind: "radiante", form: "aura", instant: true },
  "domain-spells-5": { kind: "radiante", form: "aura", instant: true },
  "bonus-proficiency": { kind: "escudo", form: "aura", instant: true },
  "disciple-of-life": { kind: "cura", form: "aura", instant: true },
  "channel-divinity-1-rest": { kind: "radiante", form: "aura", instant: true },
  "channel-divinity-2-rest": { kind: "radiante", form: "aura", instant: true },
  "channel-divinity-3-rest": { kind: "radiante", form: "aura", instant: true },
  "channel-divinity-turn-undead": { kind: "radiante", form: "onda", instant: true },
  "channel-divinity-preserve-life": { kind: "cura", form: "onda", instant: true },
  "destroy-undead-cr-1-2-or-below": { kind: "radiante", form: "onda", instant: true },
  "destroy-undead-cr-1-or-below": { kind: "radiante", form: "onda", instant: true },
  "destroy-undead-cr-2-or-below": { kind: "radiante", form: "onda", instant: true },
  "destroy-undead-cr-3-or-below": { kind: "radiante", form: "onda", instant: true },
  "destroy-undead-cr-4-or-below": { kind: "radiante", form: "onda", instant: true },
  "blessed-healer": { kind: "cura", form: "aura", instant: true },
  "divine-strike": { kind: "radiante", form: "toque" },
  "divine-intervention": { kind: "radiante", form: "queda", instant: true },
  "divine-intervention-improvement": { kind: "radiante", form: "queda", instant: true },
  "supreme-healing": { kind: "cura", form: "aura", instant: true },

  /* druida */
  "druidic": { kind: "natureza", form: "aura", instant: true },
  "wild-shape-cr-1-4-or-below-no-flying-or-swim-speed": { kind: "natureza", form: "aura", instant: true },
  "wild-shape-cr-1-2-or-below-no-flying-speed": { kind: "natureza", form: "aura", instant: true },
  "wild-shape-cr-1-or-below": { kind: "natureza", form: "aura", instant: true },
  "bonus-cantrip": { kind: "natureza", form: "aura", instant: true },
  "natural-recovery": { kind: "natureza", form: "aura", instant: true },
  "circle-spells-1": { kind: "natureza", form: "aura", instant: true },
  "circle-spells-2": { kind: "natureza", form: "aura", instant: true },
  "circle-spells-3": { kind: "natureza", form: "aura", instant: true },
  "circle-spells-4": { kind: "natureza", form: "aura", instant: true },
  "druid-lands-stride": { kind: "natureza", form: "aura", instant: true },
  "natures-ward": { kind: "escudo", form: "aura", instant: true },
  "natures-sanctuary": { kind: "natureza", form: "onda", instant: true },
  "druid-timeless-body": { kind: "natureza", form: "aura", instant: true },
  "beast-spells": { kind: "natureza", form: "aura", instant: true },
  "archdruid": { kind: "natureza", form: "onda", instant: true },

  /* feiticeiro */
  "dragon-ancestor": { kind: "fogo", form: "aura", instant: true },
  "draconic-resilience": { kind: "escudo", form: "aura", instant: true },
  "font-of-magic": { kind: "energia", form: "aura", instant: true },
  "flexible-casting-creating-spell-slots": { kind: "energia", form: "aura", instant: true },
  "flexible-casting-converting-spell-slot": { kind: "energia", form: "aura", instant: true },
  "metamagic-1": { kind: "energia", form: "aura", instant: true },
  "metamagic-2": { kind: "energia", form: "aura", instant: true },
  "metamagic-3": { kind: "energia", form: "aura", instant: true },
  "elemental-affinity": { kind: "fogo", form: "aura", instant: true },
  "dragon-wings": { kind: "mutacao", form: "aura", instant: true },
  "draconic-presence": { kind: "psiquico", form: "onda", instant: true },
  "sorcerous-restoration": { kind: "energia", form: "aura", instant: true },

  /* guerreiro */
  "fighter-fighting-style": { kind: "furia", form: "aura", instant: true },
  "second-wind": { kind: "cura", form: "aura", instant: true },
  "action-surge-1-use": { kind: "furia", form: "aura", instant: true },
  "action-surge-2-uses": { kind: "furia", form: "aura", instant: true },
  "improved-critical": { kind: "furia", form: "aura", instant: true },
  "extra-attack-1": { kind: "furia", form: "aura", instant: true },
  "extra-attack-2": { kind: "furia", form: "aura", instant: true },
  "extra-attack-3": { kind: "furia", form: "aura", instant: true },
  "remarkable-athlete": { kind: "mutacao", form: "aura", instant: true },
  "indomitable-1-use": { kind: "escudo", form: "aura", instant: true },
  "indomitable-2-uses": { kind: "escudo", form: "aura", instant: true },
  "indomitable-3-uses": { kind: "escudo", form: "aura", instant: true },
  "additional-fighting-style": { kind: "furia", form: "aura", instant: true },
  "superior-critical": { kind: "furia", form: "aura", instant: true },
  "survivor": { kind: "cura", form: "aura", instant: true },

  /* ladino */
  "sneak-attack": { kind: "furia", form: "toque" },
  "rogue-expertise-1": { kind: "visao", form: "aura", instant: true },
  "rogue-expertise-2": { kind: "visao", form: "aura", instant: true },
  "thieves-cant": { kind: "ilusao", form: "aura", instant: true },
  "cunning-action": { kind: "ilusao", form: "aura", instant: true },
  "fast-hands": { kind: "mutacao", form: "aura", instant: true },
  "second-story-work": { kind: "mutacao", form: "aura", instant: true },
  "uncanny-dodge": { kind: "escudo", form: "aura", instant: true },
  "rogue-evasion": { kind: "escudo", form: "aura", instant: true },
  "supreme-sneak": { kind: "ilusao", form: "aura", instant: true },
  "reliable-talent": { kind: "visao", form: "aura", instant: true },
  "use-magic-device": { kind: "energia", form: "aura", instant: true },
  "blindsense": { kind: "visao", form: "onda", instant: true },
  "slippery-mind": { kind: "escudo", form: "aura", instant: true },
  "thiefs-reflexes": { kind: "mutacao", form: "aura", instant: true },
  "elusive": { kind: "ilusao", form: "aura", instant: true },
  "stroke-of-luck": { kind: "radiante", form: "aura", instant: true },

  /* mago */
  "arcane-recovery": { kind: "energia", form: "aura", instant: true },
  "evocation-savant": { kind: "energia", form: "aura", instant: true },
  "sculpt-spells": { kind: "escudo", form: "onda", instant: true },
  "potent-cantrip": { kind: "energia", form: "aura", instant: true },
  "empowered-evocation": { kind: "energia", form: "aura", instant: true },
  "overchannel": { kind: "energia", form: "aura", instant: true },
  "spell-mastery": { kind: "energia", form: "aura", instant: true },
  "signature-spell": { kind: "energia", form: "aura", instant: true },

  /* monge */
  "monk-unarmored-defense": { kind: "escudo", form: "aura", instant: true },
  "martial-arts": { kind: "energia", form: "toque" },
  "ki": { kind: "energia", form: "aura", instant: true },
  "flurry-of-blows": { kind: "energia", form: "toque" },
  "patient-defense": { kind: "escudo", form: "aura", instant: true },
  "step-of-the-wind": { kind: "trovao", form: "aura", instant: true },
  "unarmored-movement-1": { kind: "trovao", form: "aura", instant: true },
  "unarmored-movement-2": { kind: "trovao", form: "aura", instant: true },
  "open-hand-technique": { kind: "trovao", form: "toque" },
  "deflect-missiles": { kind: "escudo", form: "aura", instant: true },
  "slow-fall": { kind: "mutacao", form: "aura", instant: true },
  "monk-extra-attack": { kind: "energia", form: "aura", instant: true },
  "stunning-strike": { kind: "trovao", form: "toque" },
  "ki-empowered-strikes": { kind: "energia", form: "toque" },
  "wholeness-of-body": { kind: "cura", form: "aura", instant: true },
  "monk-evasion": { kind: "escudo", form: "aura", instant: true },
  "stillness-of-mind": { kind: "escudo", form: "aura", instant: true },
  "purity-of-body": { kind: "cura", form: "aura", instant: true },
  "tranquility": { kind: "escudo", form: "aura", instant: true },
  "tongue-of-the-sun-and-moon": { kind: "radiante", form: "aura", instant: true },
  "diamond-soul": { kind: "escudo", form: "aura", instant: true },
  "monk-timeless-body": { kind: "cura", form: "aura", instant: true },
  "quivering-palm": { kind: "necrotico", form: "toque" },
  "empty-body": { kind: "ilusao", form: "aura", instant: true },
  "perfect-self": { kind: "energia", form: "aura", instant: true },

  /* paladino */
  "divine-sense": { kind: "visao", form: "onda", instant: true },
  "lay-on-hands": { kind: "cura", form: "toque", self: true },
  "paladin-fighting-style": { kind: "escudo", form: "aura", instant: true },
  "divine-smite": { kind: "radiante", form: "toque" },
  "divine-health": { kind: "cura", form: "aura", instant: true },
  "oath-spells": { kind: "radiante", form: "aura", instant: true },
  "channel-divinity": { kind: "radiante", form: "aura", instant: true },
  "channel-divinity-sacred-weapon": { kind: "radiante", form: "aura", instant: true },
  "channel-divinity-turn-the-unholy": { kind: "radiante", form: "onda", instant: true },
  "paladin-extra-attack": { kind: "radiante", form: "aura", instant: true },
  "aura-of-protection": { kind: "escudo", form: "onda", instant: true },
  "aura-of-devotion": { kind: "radiante", form: "onda", instant: true },
  "aura-of-courage": { kind: "radiante", form: "onda", instant: true },
  "improved-divine-smite": { kind: "radiante", form: "toque" },
  "cleansing-touch": { kind: "cura", form: "toque", self: true },
  "purity-of-spirit": { kind: "escudo", form: "aura", instant: true },
  "holy-nimbus": { kind: "radiante", form: "onda", instant: true },

  /* patrulheiro */
  "favored-enemy-1-type": { kind: "visao", form: "aura", instant: true },
  "favored-enemy-2-types": { kind: "visao", form: "aura", instant: true },
  "favored-enemy-3-enemies": { kind: "visao", form: "aura", instant: true },
  "natural-explorer-1-terrain-type": { kind: "natureza", form: "aura", instant: true },
  "natural-explorer-2-terrain-types": { kind: "natureza", form: "aura", instant: true },
  "natural-explorer-3-terrain-types": { kind: "natureza", form: "aura", instant: true },
  "ranger-fighting-style": { kind: "furia", form: "aura", instant: true },
  "hunters-prey": { kind: "furia", form: "toque" },
  "primeval-awareness": { kind: "visao", form: "onda", instant: true },
  "ranger-extra-attack": { kind: "furia", form: "aura", instant: true },
  "defensive-tactics": { kind: "escudo", form: "aura", instant: true },
  "ranger-lands-stride": { kind: "natureza", form: "aura", instant: true },
  "hide-in-plain-sight": { kind: "ilusao", form: "aura", instant: true },
  "multiattack": { kind: "furia", form: "onda", instant: true },
  "vanish": { kind: "ilusao", form: "aura", instant: true },
  "superior-hunters-defense": { kind: "escudo", form: "aura", instant: true },
  "feral-senses": { kind: "visao", form: "onda", instant: true },
  "foe-slayer": { kind: "furia", form: "toque" },
};

const DRAGON_ELEMENT: Record<string, EffectKind> = {
  black: "acido",
  copper: "acido",
  blue: "raio",
  bronze: "raio",
  brass: "fogo",
  gold: "fogo",
  red: "fogo",
  green: "veneno",
  silver: "gelo",
  white: "gelo",
};

/** Resolve animação para qualquer característica da base (inclusive subcaracterísticas de caracteristicas.json). */
export function featureEffect(key: string): EffectSpec {
  const direct = FEATURE_EFFECT[key];
  if (direct) return direct;
  if (key.startsWith("dragon-ancestor-")) {
    const color = key.slice("dragon-ancestor-".length).split("-")[0] ?? "";
    return { kind: DRAGON_ELEMENT[color] ?? "fogo", form: "aura", instant: true };
  }
  if (key.startsWith("eldritch-invocation-")) {
    if (/sight|eyes|visions|gaze/.test(key)) return { kind: "visao", form: "aura", instant: true };
    if (/shadow|mask|myriad/.test(key)) return { kind: "ilusao", form: "aura", instant: true };
    if (/blast|spear|blade|drinker|chains/.test(key)) return { kind: "necrotico", form: "raio" };
    if (/vigor|armor/.test(key)) return { kind: "escudo", form: "aura", instant: true };
    return { kind: "necrotico", form: "aura", instant: true };
  }
  if (key.startsWith("metamagic-")) return { kind: "energia", form: "aura", instant: true };
  if (key.startsWith("circle-of-the-land")) return { kind: "natureza", form: "aura", instant: true };
  if (key.includes("fighting-style")) return { kind: /defense|protection/.test(key) ? "escudo" : "furia", form: "aura", instant: true };
  if (key.startsWith("hunters-prey-")) return { kind: "furia", form: "toque" };
  if (key.startsWith("defensive-tactics-") || key.startsWith("superior-hunters-defense-")) return { kind: "escudo", form: "aura", instant: true };
  if (key.startsWith("multiattack-")) return { kind: "furia", form: "onda", instant: true };
  if (key.startsWith("pact-of-")) return { kind: "portal", form: "aura", instant: true };
  if (key.includes("spellcasting") || key.includes("arcane-tradition") || key.includes("sorcerous-origin")) return { kind: "energia", form: "aura", instant: true };
  if (key.includes("divine-domain") || key.includes("sacred-oath") || key.includes("aura-improvements")) return { kind: "radiante", form: "aura", instant: true };
  if (key.includes("primal-path") || key.includes("martial-archetype")) return { kind: "furia", form: "aura", instant: true };
  if (key.includes("bard-college")) return { kind: "musica", form: "aura", instant: true };
  if (key.includes("druid-circle") || key.includes("ranger-archetype")) return { kind: "natureza", form: "aura", instant: true };
  if (key.includes("roguish-archetype")) return { kind: "ilusao", form: "aura", instant: true };
  if (key.includes("monastic-tradition")) return { kind: "energia", form: "aura", instant: true };
  if (key.includes("otherworldly-patron")) return { kind: "necrotico", form: "aura", instant: true };
  if (key.includes("ability-score-improvement")) return { kind: "mutacao", form: "aura", instant: true };
  return { kind: "energia", form: "aura", instant: true };
}

const TRAIT_EFFECT: Record<string, EffectSpec> = {
  /* chaves de public/srd/tracos.json */
  "darkvision": { kind: "visao", form: "aura", instant: true },
  "dwarven-resilience": { kind: "escudo", form: "aura", instant: true },
  "dwarven-combat-training": { kind: "furia", form: "aura", instant: true },
  "dwarven-toughness": { kind: "cura", form: "aura", instant: true },
  "stonecunning": { kind: "visao", form: "aura", instant: true },
  "tool-proficiency": { kind: "mutacao", form: "aura", instant: true },
  "keen-senses": { kind: "visao", form: "aura", instant: true },
  "fey-ancestry": { kind: "escudo", form: "aura", instant: true },
  "trance": { kind: "ilusao", form: "aura", instant: true },
  "elf-weapon-training": { kind: "furia", form: "aura", instant: true },
  "high-elf-cantrip": { kind: "energia", form: "aura", instant: true },
  "extra-language": { kind: "musica", form: "aura", instant: true },
  "lucky": { kind: "radiante", form: "aura", instant: true },
  "brave": { kind: "radiante", form: "aura", instant: true },
  "halfling-nimbleness": { kind: "mutacao", form: "aura", instant: true },
  "naturally-stealthy": { kind: "ilusao", form: "aura", instant: true },
  "draconic-ancestry": { kind: "fogo", form: "aura", instant: true },
  "breath-weapon": { kind: "fogo", form: "area" },
  "damage-resistance": { kind: "escudo", form: "aura", instant: true },
  "gnome-cunning": { kind: "escudo", form: "aura", instant: true },
  "artificers-lore": { kind: "visao", form: "aura", instant: true },
  "tinker": { kind: "mutacao", form: "aura", instant: true },
  "skill-versatility": { kind: "mutacao", form: "aura", instant: true },
  "menacing": { kind: "psiquico", form: "raio" },
  "relentless-endurance": { kind: "cura", form: "aura", instant: true },
  "savage-attacks": { kind: "furia", form: "toque" },
  "hellish-resistance": { kind: "fogo", form: "aura", instant: true },
  "infernal-legacy": { kind: "fogo", form: "queda" },
  /* nomes das raças em shared/srd.ts (sem acento/minúsculo) */
  "versatil": { kind: "mutacao", form: "aura", instant: true },
  "resiliencia ana": { kind: "escudo", form: "aura", instant: true },
  "tenacidade ana": { kind: "cura", form: "aura", instant: true },
  "conhecimento de pedra": { kind: "visao", form: "aura", instant: true },
  "ancestral feerico": { kind: "escudo", form: "aura", instant: true },
  "transe": { kind: "ilusao", form: "aura", instant: true },
  "truque": { kind: "energia", form: "aura", instant: true },
  "sortudo": { kind: "radiante", form: "aura", instant: true },
  "corajoso": { kind: "radiante", form: "aura", instant: true },
  "furtividade natural": { kind: "ilusao", form: "aura", instant: true },
  "sopro": { kind: "fogo", form: "area" },
  "resistencia a dano": { kind: "escudo", form: "aura", instant: true },
  "esperteza gnomica": { kind: "escudo", form: "aura", instant: true },
  "engenhoqueiro": { kind: "mutacao", form: "aura", instant: true },
  "versatilidade em pericias": { kind: "mutacao", form: "aura", instant: true },
  "resistencia implacavel": { kind: "cura", form: "aura", instant: true },
  "ataques selvagens": { kind: "furia", form: "toque" },
  "resistencia infernal": { kind: "fogo", form: "aura", instant: true },
  "legado infernal": { kind: "fogo", form: "queda" },
};

/** Resolve animação para qualquer traço racial da base (tracos.json ou shared/srd.ts). */
export function traitEffect(keyOrName: string): EffectSpec {
  const direct = TRAIT_EFFECT[keyOrName] ?? TRAIT_EFFECT[plainKey(keyOrName)];
  if (direct) return direct;
  if (keyOrName.startsWith("draconic-ancestry-")) {
    const color = keyOrName.slice("draconic-ancestry-".length);
    return { kind: DRAGON_ELEMENT[color] ?? "fogo", form: "aura", instant: true };
  }
  return { kind: "radiante", form: "aura", instant: true };
}

/** Animação dos poderes contados em Recursos (shared/rest.ts) e contadores da classe. */
const POWER_EFFECT: Record<string, EffectSpec> = {
  furias: { kind: "furia", form: "aura", instant: true },
  inspiracao: { kind: "musica", form: "raio", self: true },
  sorte: { kind: "necrotico", form: "aura", instant: true },
  arcana6: { kind: "necrotico", form: "aura", instant: true },
  arcana7: { kind: "necrotico", form: "aura", instant: true },
  arcana8: { kind: "necrotico", form: "aura", instant: true },
  arcana9: { kind: "necrotico", form: "aura", instant: true },
  inferno: { kind: "necrotico", form: "queda" },
  mestre: { kind: "portal", form: "aura", instant: true },
  canalizar: { kind: "radiante", form: "onda", instant: true },
  forma: { kind: "natureza", form: "aura", instant: true },
  recuperacao: { kind: "energia", form: "aura", instant: true },
  feiticaria: { kind: "energia", form: "aura", instant: true },
  folego: { kind: "cura", form: "aura", instant: true },
  surtos: { kind: "furia", form: "aura", instant: true },
  indomavel: { kind: "escudo", form: "aura", instant: true },
  golpe: { kind: "radiante", form: "aura", instant: true },
  assinatura: { kind: "energia", form: "aura", instant: true },
  ki: { kind: "energia", form: "aura", instant: true },
  integridade: { kind: "cura", form: "aura", instant: true },
  maos: { kind: "cura", form: "toque", self: true },
  sentido: { kind: "visao", form: "onda", instant: true },
  toque: { kind: "cura", form: "toque", self: true },
  halo: { kind: "radiante", form: "onda", instant: true },
  sopro: { kind: "fogo", form: "area" },
  implacavel: { kind: "cura", form: "aura", instant: true },
  repreensao: { kind: "fogo", form: "queda" },
  escuridao: { kind: "necrotico", form: "area" },
  furtivo: { kind: "furia", form: "toque" },
  arteMarcial: { kind: "energia", form: "toque" },
};

export function powerEffect(poolId: string, cls?: Character["cls"]): EffectSpec {
  if (poolId === "recuperacao" && cls === "druida") return { kind: "natureza", form: "aura", instant: true };
  if (poolId.startsWith("e")) return { kind: "energia", form: "aura", instant: true };
  return POWER_EFFECT[poolId] ?? { kind: "energia", form: "aura", instant: true };
}

/** Animação extra para ataques especiais de monstros (sopros, venenos, etc.). */
export function monsterAttackEffect(a: MonsterAttack): EffectSpec | null {
  if (a.strike === "sopro" || a.area) return { kind: guessEffectKind(`${a.name} ${a.type}`), form: "area" };
  return null;
}

/* ---------- ações acionáveis na ficha (Talentos e Recursos) ---------- */

export type AbilityAction = {
  /** Texto curto no botão ("Usar", "1d10+3", "2d6"…). */
  label: string;
  effect: EffectSpec;
  /** Quando a habilidade rola dados junto com a animação. */
  roll?: { formula: string; part: "dano" | "cura" | "efeito" };
  area?: Area;
  save?: { ability: Ability; dc: number };
};

/** Características com gatilho em cena (ação, ação bônus, reação ou uso contado). */
const ACTIVE_FEATURES = new Set([
  /* bárbaro */
  "rage", "reckless-attack", "danger-sense", "frenzy", "brutal-critical-1-die", "brutal-critical-2-dice", "brutal-critical-3-dice", "intimidating-presence", "relentless-rage", "retaliation",
  /* bardo */
  "bardic-inspiration-d6", "bardic-inspiration-d8", "bardic-inspiration-d10", "bardic-inspiration-d12",
  "song-of-rest-d6", "song-of-rest-d8", "song-of-rest-d10", "song-of-rest-d12",
  "cutting-words", "countercharm", "peerless-skill", "superior-inspiration",
  /* bruxo */
  "dark-ones-blessing", "eldritch-invocations", "pact-boon", "dark-ones-own-luck", "fiendish-resilience",
  "mystic-arcanum-6th-level", "mystic-arcanum-7th-level", "mystic-arcanum-8th-level", "mystic-arcanum-9th-level",
  "hurl-through-hell", "eldritch-master",
  /* clérigo */
  "channel-divinity-1-rest", "channel-divinity-2-rest", "channel-divinity-3-rest",
  "channel-divinity-turn-undead", "channel-divinity-preserve-life",
  "destroy-undead-cr-1-2-or-below", "destroy-undead-cr-1-or-below", "destroy-undead-cr-2-or-below", "destroy-undead-cr-3-or-below", "destroy-undead-cr-4-or-below",
  "blessed-healer", "divine-strike", "divine-intervention", "divine-intervention-improvement",
  /* druida */
  "wild-shape-cr-1-4-or-below-no-flying-or-swim-speed", "wild-shape-cr-1-2-or-below-no-flying-speed", "wild-shape-cr-1-or-below",
  "natural-recovery", "natures-sanctuary", "archdruid",
  /* feiticeiro */
  "font-of-magic", "flexible-casting-creating-spell-slots", "metamagic-1", "metamagic-2", "metamagic-3",
  "elemental-affinity", "dragon-wings", "draconic-presence", "sorcerous-restoration",
  /* guerreiro */
  "second-wind", "action-surge-1-use", "action-surge-2-uses",
  "indomitable-1-use", "indomitable-2-uses", "indomitable-3-uses", "survivor",
  /* ladino */
  "sneak-attack", "cunning-action", "fast-hands", "uncanny-dodge", "rogue-evasion", "blindsense", "stroke-of-luck",
  /* mago */
  "arcane-recovery", "sculpt-spells", "overchannel", "spell-mastery", "signature-spell",
  /* monge */
  "martial-arts", "ki", "flurry-of-blows", "patient-defense", "step-of-the-wind", "open-hand-technique", "deflect-missiles", "slow-fall",
  "stunning-strike", "wholeness-of-body", "monk-evasion", "stillness-of-mind", "tranquility", "diamond-soul",
  "quivering-palm", "empty-body", "perfect-self",
  /* paladino */
  "divine-sense", "lay-on-hands", "divine-smite", "channel-divinity",
  "channel-divinity-sacred-weapon", "channel-divinity-turn-the-unholy",
  "aura-of-protection", "aura-of-devotion", "aura-of-courage",
  "improved-divine-smite", "cleansing-touch", "holy-nimbus",
  /* patrulheiro */
  "hunters-prey", "primeval-awareness", "defensive-tactics", "hide-in-plain-sight", "multiattack", "vanish", "superior-hunters-defense", "feral-senses", "foe-slayer",
]);

const ACTIVE_TRAITS = new Set(["sopro", "resistencia implacavel", "ataques selvagens", "sortudo", "legado infernal", "transe", "engenhoqueiro"]);

/** Monta a ação (com fórmula, área ou CD quando houver) de uma característica na ficha. */
export function featureAction(c: Character, key: string): AbilityAction | null {
  if (!ACTIVE_FEATURES.has(key)) return null;
  const effect = featureEffect(key);
  const mods = finalAbilities(c);
  const prof = proficiencyOf(c.level);
  const dc = (a: Ability) => 8 + prof + modOf(mods[a]);

  if (key === "second-wind") {
    const formula = withMod("1d10", c.level);
    return { label: `curar ${formula}`, effect, roll: { formula, part: "cura" } };
  }
  if (key === "sneak-attack") {
    const formula = `${counterOf("ladino", "furtivo", c.level)}d6`;
    return { label: `dano ${formula}`, effect, roll: { formula, part: "dano" } };
  }
  if (key === "divine-smite") return { label: "dano 2d8", effect, roll: { formula: "2d8", part: "dano" } };
  if (key === "improved-divine-smite") return { label: "dano 1d8", effect, roll: { formula: "1d8", part: "dano" } };
  if (key === "divine-strike") {
    const formula = c.level >= 14 ? "2d8" : "1d8";
    return { label: `dano ${formula}`, effect, roll: { formula, part: "dano" } };
  }
  if (key === "hunters-prey") return { label: "dano 1d8", effect, roll: { formula: "1d8", part: "dano" } };
  if (key === "hurl-through-hell") return { label: "dano 10d10", effect, roll: { formula: "10d10", part: "dano" } };
  if (key === "quivering-palm") return { label: "dano 10d10", effect, roll: { formula: "10d10", part: "dano" }, save: { ability: "con", dc: dc("sab") } };
  if (key === "dark-ones-own-luck") return { label: "1d10", effect, roll: { formula: "1d10", part: "efeito" } };
  if (key === "deflect-missiles") {
    const formula = withMod("1d10", modOf(mods.des) + c.level);
    return { label: formula, effect, roll: { formula, part: "efeito" } };
  }
  if (key === "divine-intervention") return { label: "1d100", effect, roll: { formula: "1d100", part: "efeito" } };
  if (key.startsWith("bardic-inspiration-")) {
    const die = `1d${counterOf("bardo", "inspiracao", c.level) || 6}`;
    return { label: die, effect, roll: { formula: die, part: "efeito" } };
  }
  if (key === "cutting-words" || key === "peerless-skill") {
    const die = `1d${counterOf("bardo", "inspiracao", c.level) || 6}`;
    return { label: die, effect, roll: { formula: die, part: "efeito" } };
  }
  if (key.startsWith("song-of-rest-")) {
    const die = `1d${key.slice("song-of-rest-d".length)}`;
    return { label: `curar ${die}`, effect, roll: { formula: die, part: "cura" } };
  }
  if (key === "intimidating-presence") return { label: "Usar", effect, save: { ability: "sab", dc: dc("car") } };
  if (key === "draconic-presence") return { label: "Usar", effect, save: { ability: "sab", dc: dc("car") } };
  if (key === "channel-divinity-turn-undead") return { label: "Usar", effect, save: { ability: "sab", dc: dc("sab") } };
  if (key === "channel-divinity-turn-the-unholy") return { label: "Usar", effect, save: { ability: "sab", dc: dc("car") } };
  if (key === "stunning-strike") return { label: "Usar", effect, save: { ability: "con", dc: dc("sab") } };
  return { label: "Usar", effect };
}

/** Monta a ação de um traço racial exibido em Talentos. */
export function traitAction(c: Character, name: string): AbilityAction | null {
  const key = plainKey(name);
  if (!ACTIVE_TRAITS.has(key)) return null;
  const effect = traitEffect(name);
  const mods = finalAbilities(c);
  const prof = proficiencyOf(c.level);
  if (key === "sopro") {
    const dice = c.level >= 16 ? "5d6" : c.level >= 11 ? "4d6" : c.level >= 6 ? "3d6" : "2d6";
    return { label: `dano ${dice}`, effect, roll: { formula: dice, part: "dano" }, area: { shape: "cone", size: 4.5 }, save: { ability: "con", dc: 8 + prof + modOf(mods.con) } };
  }
  if (key === "legado infernal" && c.level >= 3) {
    return { label: "dano 3d10", effect, roll: { formula: "3d10", part: "dano" }, save: { ability: "des", dc: 8 + prof + modOf(mods.car) } };
  }
  return { label: "Usar", effect };
}

/** Ação rápida para um poder listado em Recursos (shared/rest.ts). */
export function powerAction(c: Character, poolId: string): AbilityAction | null {
  const effect = powerEffect(poolId, c.cls);
  const mods = finalAbilities(c);
  const prof = proficiencyOf(c.level);
  switch (poolId) {
    case "folego":
      return featureAction(c, "second-wind");
    case "inspiracao":
      return featureAction(c, "bardic-inspiration-d6");
    case "sorte":
      return featureAction(c, "dark-ones-own-luck");
    case "inferno":
      return featureAction(c, "hurl-through-hell");
    case "sopro":
      return traitAction(c, "Sopro");
    case "repreensao":
      return { label: "dano 3d10", effect, roll: { formula: "3d10", part: "dano" }, save: { ability: "des", dc: 8 + prof + modOf(mods.car) } };
    case "escuridao":
      return { label: "Usar", effect, area: { shape: "circulo", size: 4.5 } };
    default:
      if (poolId === "vida" || poolId.startsWith("e")) return null;
      return { label: "Usar", effect };
  }
}
