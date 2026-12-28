import { touch } from "../lib/changes";

function uuidv4(tamanho: number = 20): string {
  const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let resultado = '';
  for (let i = 0; i < tamanho; i++) {
    const indice = Math.floor(Math.random() * caracteres.length);
    resultado += caracteres.charAt(indice);
  }
  return resultado;
}



/** Atributos da carta (1–99). No goleiro as siglas mudam (ver lib/attributes.ts). */
export type Stats = { rit: number; fin: number; pas: number; con: number; def: number; fis: number };

export type IPlay = {
  id: string;
  name: string;
  photo: string;
  bowl: number;
  is_active: boolean | null;
  /** GOL, FIX, ALA ou PIV. Vazio = ALA. */
  position?: string;
  /** Vazio = atributos provisórios gerados pelo pote. */
  stats?: Stats;
  /** Geral manual. Vazio = calculado pelos atributos. */
  overall?: number;
  /** Design da carta (lib/designs.ts). Vazio = um design diferente por jogador. */
  design?: string;
};

let db: IPlay[] = [];

// Elenco original (usado quando o admin ainda não salvou nenhuma alteração).
const defaultPlayers = (): IPlay[] => {
  const dbtes = [
    // POTE 1

    {
      id: uuidv4(),
      name: "CASSIo",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/Frame+122.png",
      bowl: 1,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "DAVI",
      photo:
        "https://torneifranca.s3.amazonaws.com/davi.jpeg",
      bowl: 1,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "FERNADINHO",
      photo:
        "https://torneifranca.s3.amazonaws.com/fernadinho.jpeg",
      bowl: 1,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "LUCAS DURAND",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/lucas.jpg",
      bowl: 1,
      is_active: true,
    },
    // POTE 2
    {
      id: uuidv4(),
      name: "HENRIQUE",
      photo:
        "https://torneifranca.s3.amazonaws.com/herinque.jpeg",
      bowl: 2,
      is_active: true,
    },

    // {
    //   id: 6078678,
    //   name: "ZE",
    //   photo:
    //     "https://torneifranca.s3.amazonaws.com/ze.jpeg",
    //   bowl: 2,
    //   is_active: true,
    // },
    {
      id: uuidv4(),
      name: "JV_VAL",
      photo:
        "https://torneifranca.s3.amazonaws.com/jv_val.jpeg",
      bowl: 2,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "VINICIUS",
      photo:
        "https://torneifranca.s3.amazonaws.com/vinicius.jpeg",
      bowl: 2,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "MAICON",
      photo:
        "https://torneifranca.s3.amazonaws.com/maicon.jpeg",
      bowl: 2,
      is_active: true,
    },
    // POTE 3
    {
      id: uuidv4(),
      name: "JV",
      photo:
        "https://torneifranca.s3.amazonaws.com/jv.jpeg",
      bowl: 3,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "MICHAEL ",
      photo:
        "https://torneifranca.s3.amazonaws.com/michael.jpeg",
      bowl: 3,
      is_active: true,
    },
    // {
    //   id: 1411942,
    //   name: "BORRACHA",
    //   photo:
    //     "https://torneifranca.s3.amazonaws.com/borracha.jpeg",
    //   bowl: 3,
    //   is_active: true,
    // },
    {
      id: uuidv4(),
      name: "Paulinho",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/paulinho.png",
      bowl: 3,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "DANILO",
      photo:
        "https://torneifranca.s3.amazonaws.com/danilo.jpeg",
      bowl: 3,
      is_active: true,
    },

    {
      id: uuidv4(),
      name: "ARNALDO",
      photo:
        "https://torneifranca.s3.amazonaws.com/arnaldo.jpeg",
      bowl: 4,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "ALEMAO",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/alemao.png",
      bowl: 5,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "CLAUDINEI",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/claudinei.png",
      bowl: 4,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "PERREIRA",
      photo:
        "https://torneifranca.s3.amazonaws.com/perreira.jpeg",
      bowl: 4,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "ESTEVO",
      photo:
        "https://torneifranca.s3.amazonaws.com/estavo.png",
      bowl: 4,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "LUCIANO",
      photo:
        "https://torneifranca.s3.amazonaws.com/luciano.jpeg",
      bowl: 5,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "WILIAN",
      photo:
        "https://torneifranca.s3.amazonaws.com/wilian.jpeg",
      bowl: 5,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "JUAREZ",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/juarez.png",
      bowl: 5,
      is_active: true,
    },
    // POTE 6

    {
      id: uuidv4(),
      name: "BATE",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/bate.png",
      bowl: 6,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "RONUBEM",
      photo:
        "https://torneifranca.s3.amazonaws.com/ronubem.jpeg",
      bowl: 6,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "HUGO",
      photo:
        "https://torneifranca.s3.amazonaws.com/hugo.jpeg",
      bowl: 6,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "BOLOSO",
      photo:
        "https://torneifranca.s3.amazonaws.com/boloso.jpeg",
      bowl: 6,
      is_active: true,
    },
    // {
    //   id: 4744274,
    //   name: "GORDIN",
    //   photo:
    //     "https://torneifranca.s3.amazonaws.com/gordin.jpeg",
    //   bowl: 6,
    //   is_active: true,
    // },
    {
      id: uuidv4(),
      name: "JIU",
      photo:
        "https://torneifranca.s3.amazonaws.com/jiu.jpeg",
      bowl: 7,
      is_active: true,
    },

    {
      id: uuidv4(),
      name: "LUIDE",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/luide.png",
      bowl: 7,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "PEDRO AFONSO",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/pedro-afonso.png",
      bowl: 7,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "PEDRINHO",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/pedrinho.png",
      bowl: 7,
      is_active: true,
    },
    // {
    //   id: 2340684,
    //   name: "DANI",
    //   photo:
    //     "https://torneifranca.s3.amazonaws.com/dani.jpeg",
    //   bowl: 6,
    //   is_active: true,
    // },
    // POTE 7
    // {
    //   id: 9535113,
    //   name: "MATEUSINHO",
    //   photo:
    //     "https://torneifranca.s3.amazonaws.com/mateuzinho.jpeg",
    //   bowl: 8,
    //   is_active: true,
    // },
    {
      id: uuidv4(),
      name: "ITALO",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/italo.png",
      bowl: 8,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "PAULINHO NOT VEREADOR",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/paulinhocolega.png",
      bowl: 8,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "ANDRÉ ",
      photo:
        "https://torneifranca.s3.amazonaws.com/andre.jpeg",
      bowl: 8,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "ASSIS",
      photo:
        "https://torneifranca.s3.amazonaws.com/assis.png",
      bowl: 8,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "MARCELO",
      photo:
        "https://torneifranca.s3.amazonaws.com/marcelo.jpeg",
      bowl: 9,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "ZUZIN",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/zuzin.png",
      bowl: 9,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "MIGUEL",
      photo:
        "https://torneifranca.s3.us-east-1.amazonaws.com/miguel.png",
      bowl: 9,
      is_active: true,
    },
    {
      id: uuidv4(),
      name: "ZE",
      photo:
        "https://torneifranca.s3.amazonaws.com/ze.jpeg",
      bowl: 9,
      is_active: true,
    },
  ];

  // Ids fixos: todo aparelho (e todo recarregamento) reconhece os mesmos jogadores.
  return dbtes.map((p, i) => ({ ...p, id: `original-${i + 1}` }));
};

export const ROSTER_KEY = "franca-roster-v1";

const loadSavedRoster = (): IPlay[] | null => {
  try {
    const raw = localStorage.getItem(ROSTER_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.map((p: IPlay) => ({ ...p, is_active: true })) : null;
  } catch {
    return null;
  }
};

/** Carrega o elenco salvo pelo admin (localStorage) ou o elenco original. */
const initPlayers = () => {
  db = loadSavedRoster() ?? defaultPlayers();
};

let bowl: number = 1;
const generateId = () => {
  return Math.floor(Math.random() * 9999999) + 9999;
};

const bowlDefault: IPlay[] = [
  {
    id: String(generateId()),
    name: "",
    photo:
      "https://torneifranca.s3.amazonaws.com/perfil.jpg",
    is_active: true,
    bowl,
  },
  {
    id: String(generateId()),
    name: "",
    photo:
      "https://torneifranca.s3.amazonaws.com/perfil.jpg",
    is_active: true,
    bowl,
  },
  {
    id: String(generateId()),
    name: "",
    photo:
      "https://torneifranca.s3.amazonaws.com/perfil.jpg",
    is_active: true,
    bowl,
  },
  {
    id: String(generateId()),
    name: "",
    photo:
      "https://torneifranca.s3.amazonaws.com/perfil.jpg",
    is_active: true,
    bowl,
  },
];

const getBowls = (index?: number): IPlay[] => {
  bowl = index ? index : bowl;
  let result: IPlay[] = [];
  db.forEach((player) => {
    const onePlayer = player.bowl === index;
    if (onePlayer) {
      return result.push(player);
    }
    return;
  });

  if (result.length < 4) {
    for (let i = 0; i <= 4 - result.length; i++) {
      result.push({
        id: String(generateId()),
        name: "",
        photo:
          "https://torneifranca.s3.amazonaws.com/perfil.jpg",
        is_active: true,
        bowl,
      });
    }
  }

  if (result.length === 0) {
    return bowlDefault;
  }

  return result;
};
const luckGetPlay = (): IPlay => {
  let indexPlay = 0;
  let playersBowl: IPlay[] = [];

  (db === undefined ? [] : db).forEach((player) => {
    const onePlayer = player.bowl === bowl && player.is_active === true;
    if (onePlayer) {
      playersBowl.push(player);
    }
  });
  indexPlay = Math.floor(Math.random() * playersBowl.length);

  db.forEach((player) => {

    if (playersBowl[indexPlay] === player) {
      player.is_active = false;
    }
  });
  return playersBowl[indexPlay];
};

const createPlayers = (data: IPlay) => {
  db.push(data);

  setTimeout(() => {
    localStorage.setItem("players", JSON.stringify(db));
  }, 1000);
};

const getPlayerByPhoto = (photo: string): IPlay => {
  let result: IPlay[] = [];
  db.forEach((player) => {
    const onePlayer = player.bowl === bowl && player.photo === photo;
    if (onePlayer) {
      result.push(player);
    }
  });

  return result[0];
};

const updadePlayer = (
  id: string,
  name: string,
  photo: string,
  bowl: number
) => {
  db.forEach((player) => {
    const onePlayer = player.id === id;
    if (onePlayer) {
      player.name = name;
      player.photo = photo;
      player.bowl = bowl;
    }
  });
  localStorage.setItem("players", JSON.stringify(db));
};

/**
 * Marca como sorteado o jogador em que a roleta parou (ele precisa estar ativo no pote atual,
 * definido por getBowls). Usado no lugar de luckGetPlay() quando o resultado vem da roleta.
 */
const takePlayer = (id: string): IPlay | undefined => {
  const player = db.find((p) => p.id === id && p.bowl === bowl && p.is_active === true);
  if (player) player.is_active = false;
  return player;
};

/** Marca como já sorteados (ao restaurar um sorteio salvo). */
const markDrawn = (ids: string[]) => {
  const set = new Set(ids);
  db.forEach((p) => {
    if (set.has(p.id)) p.is_active = false;
  });
};

const resetPlayers = () => {
  db.forEach((player) => {
    player.is_active = true;
  });
  localStorage.setItem("players", JSON.stringify(db));
};

const getPlayers = (): IPlay[] => db;

// ---- Admin: alterações ficam salvas neste navegador ----
const saveRoster = () => {
  localStorage.setItem(ROSTER_KEY, JSON.stringify(db.map((p) => ({ ...p, is_active: true }))));
  touch();
};

const addPlayer = (name: string, photo: string, bowlNumber: number): IPlay => {
  const player: IPlay = {
    id: uuidv4(),
    name,
    photo: photo || "https://torneifranca.s3.amazonaws.com/perfil.jpg",
    bowl: bowlNumber,
    is_active: true,
  };
  db.push(player);
  saveRoster();
  return player;
};

const editPlayer = (id: string, changes: Partial<Pick<IPlay, "name" | "photo" | "bowl" | "position" | "stats" | "overall" | "design">>) => {
  db.forEach((player) => {
    if (player.id === id) Object.assign(player, changes);
  });
  saveRoster();
};

/** Troca dois jogadores de pote, e cada um fica na posição do outro. */
const swapPlayers = (idA: string, idB: string) => {
  const a = db.findIndex((p) => p.id === idA);
  const b = db.findIndex((p) => p.id === idB);
  if (a < 0 || b < 0) return;
  const bowlA = db[a].bowl;
  db[a].bowl = db[b].bowl;
  db[b].bowl = bowlA;
  [db[a], db[b]] = [db[b], db[a]];
  saveRoster();
};

const removePlayer = (id: string) => {
  db = db.filter((player) => player.id !== id);
  saveRoster();
};

const restoreDefaultRoster = () => {
  localStorage.removeItem(ROSTER_KEY);
  db = defaultPlayers();
  touch();
};

const api = "";

export {
  getBowls,
  takePlayer,
  markDrawn,
  getPlayers,
  addPlayer,
  editPlayer,
  swapPlayers,
  removePlayer,
  restoreDefaultRoster,
  api,
  luckGetPlay,
  createPlayers,
  getPlayerByPhoto,
  updadePlayer,
  initPlayers,
  generateId,
  resetPlayers,
};
