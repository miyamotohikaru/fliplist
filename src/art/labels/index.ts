import type { LabelArt } from "./types";
import { art as art_black_hole } from "./black-hole";
import { art as art_lifespan } from "./lifespan";
import { art as art_friends } from "./friends";
import { art as art_words } from "./words";
import { art as art_throw } from "./throw";
import { art as art_osyaberi } from "./osyaberi";
import { art as art_moth } from "./moth";
import { art as art_creature } from "./creature";
import { art as art_hiyakeitai } from "./hiyakeitai";
import { art as art_hitodasuke } from "./hitodasuke";
import { art as art_yuragi } from "./yuragi";
import { art as art_vanished_jobs } from "./vanished-jobs";
import { art as art_flip_archive } from "./flip-archive";
import { art as art_values } from "./values";
import { art as art_kikiippatsu } from "./kikiippatsu";
import { art as art_ads } from "./ads";
import { art as art_diagnosis } from "./diagnosis";
import { art as art_pancake } from "./pancake";
import { art as art_nakayoshi } from "./nakayoshi";
import { art as art_takoyaki } from "./takoyaki";
import { art as art_rollice } from "./rollice";
import { art as art_kakigori } from "./kakigori";
import { art as art_hakusen } from "./hakusen";
import { art as art_todofuken_spin } from "./todofuken-spin";
import { art as art_butsukari } from "./butsukari";
import { art as art_ka_seibai } from "./ka-seibai";
import { art as art_bouquet } from "./bouquet";
import { art as art_oshikome } from "./oshikome";
import { art as art_hayaben } from "./hayaben";
import { art as art_wataame } from "./wataame";
import { art as art_moyougae } from "./moyougae";
import { art as art_settai_othello } from "./settai-othello";
import { art as art_sase_keiba } from "./sase-keiba";
import { art as art_otosuna_choco } from "./otosuna-choco";
import { art as art_malatang } from "./malatang";
import { art as art_okisumaho } from "./okisumaho";
import { art as art_hanabi } from "./hanabi";
import { art as art_bento } from "./bento";
import { art as art_snowman } from "./snowman";
import { art as art_umarebi } from "./umarebi";
import { art as art_reversecrane } from "./reversecrane";
import { art as art_kyokan } from "./kyokan";
import { art as art_aquarium } from "./aquarium";
import { art as art_machigai } from "./machigai";
import { art as art_dashcat } from "./dashcat";
import { art as art_lastone } from "./lastone";
import { art as art_hitthecorner } from "./hitthecorner";
import { art as art_otoshiana } from "./otoshiana";
import { art as art_knock100 } from "./knock100";
import { art as art_yasashisa } from "./yasashisa";
import { art as art_somen } from "./somen";
import { art as art_bakery } from "./bakery";
import { art as art_mochitsuki } from "./mochitsuki";
import { art as art_mujintou } from "./mujintou";

// 並び順は flips.ts と揃えてある。
const ALL: LabelArt[] = [
  art_black_hole,
  art_lifespan,
  art_friends,
  art_words,
  art_throw,
  art_osyaberi,
  art_moth,
  art_creature,
  art_hiyakeitai,
  art_hitodasuke,
  art_yuragi,
  art_vanished_jobs,
  art_flip_archive,
  art_values,
  art_kikiippatsu,
  art_ads,
  art_diagnosis,
  art_pancake,
  art_nakayoshi,
  art_takoyaki,
  art_rollice,
  art_hakusen,
  art_todofuken_spin,
  art_kakigori,
  art_butsukari,
  art_ka_seibai,
  art_bouquet,
  art_oshikome,
  art_hayaben,
  art_wataame,
  art_moyougae,
  art_settai_othello,
  art_sase_keiba,
  art_otosuna_choco,
  art_malatang,
  art_okisumaho,
  art_hanabi,
  art_bento,
  art_snowman,
  art_umarebi,
  art_reversecrane,
  art_kyokan,
  art_aquarium,
  art_machigai,
  art_dashcat,
  art_lastone,
  art_hitthecorner,
  art_otoshiana,
  art_knock100,
  art_yasashisa,
  art_somen,
  art_bakery,
  art_mochitsuki,
  art_mujintou,
];

export const LABELS: Record<string, LabelArt> = Object.fromEntries(
  ALL.map((a) => [a.slug, a]),
);

export type { LabelArt } from "./types";
