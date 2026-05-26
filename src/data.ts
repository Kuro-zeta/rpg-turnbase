import { StoryChapter, CraftingIngredient, EnemyTemplate } from './types';

export const INGREDIENTS_DATABASE: Record<string, CraftingIngredient> = {
  'ore_iron': {
    id: 'ore_iron',
    name: 'Biji Besi Murni',
    description: 'Bahan dasar logam, padat dan sangat andal untuk menempa pisau besar yang kuat.',
    type: 'Ore',
    pixelArtType: 'ore',
    rarity: 'Common',
    baseQuantity: 1
  },
  'ore_obsidian': {
    id: 'ore_obsidian',
    name: 'Kristal Obsidian Pekat',
    description: 'Batu kaca volkanik hitam, sangat tajam dan menangkap energi bayangan hampa.',
    type: 'Ore',
    pixelArtType: 'obsidian',
    rarity: 'Rare',
    baseQuantity: 1
  },
  'scale_dragon': {
    id: 'scale_dragon',
    name: 'Sisik Naga Merah',
    description: 'Mengandung panas abadi dari pernapasan magma naga kuno.',
    type: 'Scale',
    pixelArtType: 'dragonscale',
    rarity: 'Epic',
    baseQuantity: 1
  },
  'glowing_core': {
    id: 'glowing_core',
    name: 'Inti Bintang Abadi',
    description: 'Jiwa planetoid kecil kental bernyala, melelehkan logam apa saja menjadi senjata Mythic.',
    type: 'Core',
    pixelArtType: 'core',
    rarity: 'Mythic',
    baseQuantity: 1
  },
  'mana_rune': {
    id: 'mana_rune',
    name: 'Rune Sihir Biru',
    description: 'Rune terukir rapi mengalirkan mana murni tanpa batas untuk melipatgandakan efek sihir.',
    type: 'Runic',
    pixelArtType: 'rune',
    rarity: 'Epic',
    baseQuantity: 1
  },
  'moonstone': {
    id: 'moonstone',
    name: 'Batu Embun Bulan',
    description: 'Batu permata perak yang bersinar lembut di bawah sinar rembulan, memulihkan energi pemakainya.',
    type: 'Alloy',
    pixelArtType: 'moonstone',
    rarity: 'Legendary',
    baseQuantity: 1
  }
};

export const STORY_CHAPTERS: Record<string, StoryChapter> = {
  'intro': {
    id: 'intro',
    title: 'Bab 1: Kebangkitan di Lembah Rune',
    description: 'Terbangun di padang rumput berkabut tanpa memori kecuali bara api di dalam jiwa...',
    narrative: 'Kamu terbangun dengan rasa sakit di kepalamu. Di sampingmu, terletak sebuah cetak biru senjata kuno. Tiba-tiba, seorang Elf pengelana yang terluka parah merangkak mendekatimu. Dia membawa "Batu Embun Bulan" legendaris di tangannya. Dia memohon agar kamu melindunginya dari kejaran bandit buas dengan membawanya ke kuil terdekat.',
    choices: [
      {
        text: 'Selamatkan Elf: Angkat dia dan bimbing ke arah Kuil Cahaya (Moral: Bijak/Suci)',
        outcomeNarrative: 'Kamu memilih jalan belas kasih. Elf bersyukur dan memberimu 1x Kristal Obsidian Pekat sebagai penawar rasa sakit, dan jiwamu terasa hangat dipenuhi cahaya surgawi.',
        karmaChange: 15,
        rewards: { gold: 120, xp: 100, ingredients: { 'ore_iron': 2, 'ore_obsidian': 1 } },
        nextChapterId: 'valley_goblins'
      },
      {
        text: 'Rampas Miliknya: Tinggalkan Elf tersebut dan rebut paksa Batu Embun Bulan (Moral: Kejam/Void)',
        outcomeNarrative: 'Kekuatan lahir dari kekejangan! Kamu merebut paksa Batu Embun Bulan dari genggamannya dan melarikan diri ke dalam kegelapan rimba. Suara tangisnya menghantui langkahmu, namun senjatamu akan menjadi sangat mematikan.',
        karmaChange: -20,
        rewards: { gold: 300, xp: 80, ingredients: { 'moonstone': 1, 'ore_iron': 1 } },
        nextChapterId: 'shadow_cave'
      }
    ]
  },
  'valley_goblins': {
    id: 'valley_goblins',
    title: 'Bab 2: Kepungan Prajurit Hijau',
    description: 'Melewati ngarai sempit yang dijaga oleh gerombolan Goblin Penjarah.',
    narrative: 'Dalam perjalanan menyelamatkan Elf, sepasukan Goblin King memblokade jembatan gantung suci. Elf tersebut memperingatkan bahwa mereka menuntut persembahan ternak warga desa sebagai tebusan lintasan jalan.',
    choices: [
      {
        text: 'Hadapi dengan Terhormat: Tantang pimpinan Goblin King bersiap bertarung!',
        outcomeNarrative: 'Kamu menolak tunduk pada tirani hijau! Senjata kayu di tanganmu bersinar memanggil takdir kepahlawanan.',
        karmaChange: 10,
        rewards: { gold: 150, xp: 150, ingredients: { 'mana_rune': 1, 'ore_iron': 2 } },
        nextChapterId: 'combat_goblin'
      },
      {
        text: 'Gunakan Taktik Licik: Bakar lumbung gandum suci di dekat jembatan untuk mengalihkan konsentrasi Goblin.',
        outcomeNarrative: 'Kamu membakar persediaan pangan murni desa sekitar. Di tengah kekacauan kobaran api, kamu melenggang lewat. Penduduk desa meratap karena ancaman kelaparan musim salju.',
        karmaChange: -15,
        rewards: { gold: 80, xp: 120, ingredients: { 'ore_obsidian': 2 } },
        nextChapterId: 'crypt_golem'
      }
    ]
  },
  'shadow_cave': {
    id: 'shadow_cave',
    title: 'Bab 2: Kedalaman Gua Bayangan',
    description: 'Menjelajahi terowongan bawah tanah yang dingin membeku untuk memproses Batu Rembulan.',
    narrative: 'Dengan mengeksploitasi kekuatan murni dari rampasanmu, kamu tiba di altar alkimia kuno bawah tanah. Sesosok Arwah Penjaga makam kuno terbangun dari tidurnya, menyadari keberadaan jiwa bernoda kegelapan di tubuhmu. Dia menawarkan kesepakatan rahasia: Berikan separuh sisa jatah darah hidupmu, atau bertarung mati-matian.',
    choices: [
      {
        text: 'Tolak Perjanjian: Ambil posisi bertarung melibas bayang-bayang kegelapan!',
        outcomeNarrative: 'Keangkuhanmu menolak tunduk pada arwah kuno! Altar berguncang keras saat kamu melompat menerjang pilar sihir gua.',
        karmaChange: 5,
        rewards: { gold: 200, xp: 200, ingredients: { 'ore_obsidian': 1, 'scale_dragon': 1 } },
        nextChapterId: 'combat_knight'
      },
      {
        text: 'Terima Pakta Void: Alirkan darahmu ke altar untuk memanggil berkah murni kegelapan.',
        outcomeNarrative: 'Kekuatan bayang-bayang mengalir dingin di nadimu. Rambutmu memutih, dan kulitmu menjadi sepucat salju. Sebagai balasannya, jiwa Altar menyerahkan 1 Inti Bintang Abadi rahasia!',
        karmaChange: -25,
        rewards: { gold: 50, xp: 250, ingredients: { 'glowing_core': 1, 'mana_rune': 1 } },
        nextChapterId: 'crypt_golem'
      }
    ]
  },
  'crypt_golem': {
    id: 'crypt_golem',
    title: 'Bab 3: Altar Golem Terlarang',
    description: 'Menemukan reruntuhan baja yang dijaga oleh Golem Raksasa raksasa.',
    narrative: 'Kamu berdiri di depan gerbang takdir. Sesosok Frost Golem legendaris menghalangi sumur energi terdalam. Sumur tersebut dapat digunakan untuk menyucikan seluruh wilayah RuneValley, atau menyerap energinya demi menularkan badai abadi agar senjatamu mendapatkan asupan sihir absolut.',
    choices: [
      {
        text: 'Sucikan Sumur Daya: Salurkan energi untuk memulihkan kesuburan lembah desa-desa (Moral: Pahlawan Sejati)',
        outcomeNarrative: 'Kamu menyucikan altar dengan kekuatan luhur! Golem kuno bersujud menghormati kemurnian jiwamu dan memberikan bekal legendaris.',
        karmaChange: 20,
        rewards: { gold: 300, xp: 300 },
        nextChapterId: 'ending_light'
      },
      {
        text: 'Nodai Kuil Kuno: Rebut energi elemental nuke untuk memperbudak Golem ke dalam senjatamu (Moral: Void Overlord)',
        outcomeNarrative: 'Kuil retak berkeping-keping! Dengan tawa kemenangan, noda badai nuke merambat subur ke tubuh senjatamu. Kamu melepaskan hawa kematian dingin ke penjuru alam.',
        karmaChange: -30,
        rewards: { gold: 500, xp: 350 },
        nextChapterId: 'ending_void'
      }
    ]
  },
  'ending_light': {
    id: 'ending_light',
    title: 'Bab Kesimpulan: Ksatria Cahaya Abadi',
    description: 'Reputasi moralmu bergemandangan sebagai pelindung sejati Rune Valley!',
    narrative: 'RuneValley berhasil diselamatkan dari ancaman kiamat noda kegelapan. Dengan senjata suci bertahtakan emas yang kamu tempa di kuil bercahaya, para klan memproklamirkanmu sebagai Raja Ksatria yang Baru. Kedamaian telah kembali, dan jiwamu bersinar murni bagaikan bintang kejora fajar.',
    choices: []
  },
  'ending_void': {
    id: 'ending_void',
    title: 'Bab Kesimpulan: Pangeran Hampa & Bayangan',
    description: 'Kekuatan mutlak dibeli dengan kepunahan empati murni.',
    narrative: 'Seluruh makhluk gemetar ketakutan menyebut namamu. Lembah yang dulu subur kini tertutupi jelaga hitam abadi. Sambil memegang senjata legendaris berselimutkan api ungu membara, kamu duduk sendirian di atas tahta kehancuran, berkuasa mutlak namun kesepian selamanya.',
    choices: []
  }
};

export const ENEMY_TEMPLATES: Record<string, EnemyTemplate> = {
  'goblin': {
    name: 'Goblin King Tarrak',
    maxHp: 80,
    maxMp: 30,
    physicalDmg: 12,
    magicDmg: 4,
    defense: 3,
    pixelArtType: 'goblin',
    rewards: {
      gold: 50,
      xp: 80,
      materials: [
        { ingredientId: 'ore_iron', chance: 0.8, qty: [1, 2] },
        { ingredientId: 'mana_rune', chance: 0.2, qty: [1, 1] }
      ]
    }
  },
  'golem': {
    name: 'Rune Frost Golem',
    maxHp: 120,
    maxMp: 40,
    physicalDmg: 16,
    magicDmg: 8,
    defense: 8,
    pixelArtType: 'golem',
    rewards: {
      gold: 100,
      xp: 150,
      materials: [
        { ingredientId: 'ore_iron', chance: 0.9, qty: [2, 3] },
        { ingredientId: 'ore_obsidian', chance: 0.4, qty: [1, 2] }
      ]
    }
  },
  'knight': {
    name: 'Void Rune Knight',
    maxHp: 160,
    maxMp: 60,
    physicalDmg: 22,
    magicDmg: 12,
    defense: 12,
    pixelArtType: 'knight',
    rewards: {
      gold: 200,
      xp: 250,
      materials: [
        { ingredientId: 'ore_obsidian', chance: 0.8, qty: [1, 2] },
        { ingredientId: 'scale_dragon', chance: 0.5, qty: [1, 1] },
        { ingredientId: 'moonstone', chance: 0.15, qty: [1, 1] }
      ]
    }
  },
  'dragon': {
    name: 'Ancient Inferno Dragon',
    maxHp: 250,
    maxMp: 100,
    physicalDmg: 32,
    magicDmg: 20,
    defense: 15,
    pixelArtType: 'dragon',
    rewards: {
      gold: 400,
      xp: 500,
      materials: [
        { ingredientId: 'scale_dragon', chance: 1.0, qty: [2, 4] },
        { ingredientId: 'glowing_core', chance: 0.35, qty: [1, 1] },
        { ingredientId: 'moonstone', chance: 0.4, qty: [1, 1] }
      ]
    }
  }
};

export const WEAPON_BLUEPRINTS = [
  {
    name: 'Pedang Agung Rune bauran Besi',
    type: 'Greatsword' as const,
    description: 'Pedang raksasa pemotong baja pertahanan musuh.',
    recipe: { 'ore_iron': 3 },
    rarity: 'Common' as const,
    physicalDmg: 24,
    magicDmg: 0,
    critRate: 0.15,
    lifesteal: 0,
    skillName: 'Tebasan Pembelah Bumi',
    skillDescription: 'Menghasilkan 130% Physical DMG dengan sabetan bawah lambat.',
    flavorText: 'Ditempa kasar dengan baja mendidih, berat namun berdaya runtuh dahsyat.'
  },
  {
    name: 'Belati Bayangan Gelap Obsidian',
    type: 'Shadow Dagger' as const,
    description: 'Belati beracun terbuat dari pecahan kristal tajam obsidian.',
    recipe: { 'ore_iron': 1, 'ore_obsidian': 2 },
    rarity: 'Rare' as const,
    physicalDmg: 18,
    magicDmg: 8,
    critRate: 0.3,
    lifesteal: 0.05,
    skillName: 'Tusukan Belati Hening',
    skillDescription: 'Mengejutkan lawan dengan 140% SPD Crit DMG tinggi.',
    flavorText: 'Pisau ini nyaris tidak mencerminkan cahaya apa pun di kegelapan selesa.'
  },
  {
    name: 'Spellblade Sisik Naga Magma',
    type: 'Spellblade' as const,
    description: 'Pedang ber-infusi api sihir mengalirkan panas naga purba.',
    recipe: { 'ore_iron': 2, 'scale_dragon': 2, 'mana_rune': 1 },
    rarity: 'Epic' as const,
    physicalDmg: 28,
    magicDmg: 24,
    critRate: 0.2,
    lifesteal: 0.1,
    skillName: 'Sabetan Magma Berkobar',
    skillDescription: 'Menyalakan tebasan lingkaran membakar menghasilkan damage ganda.',
    flavorText: 'Tepi pedang terus berkilau memancarkan suhu panas ribuan derajat Celsius.'
  },
  {
    name: 'Tongkat Agung Rembulan Abadi',
    type: 'Celestial Staff' as const,
    description: 'Tongkat pusaka penyedot mana bertahtakan batu embun bulan.',
    recipe: { 'moonstone': 2, 'mana_rune': 2, 'glowing_core': 1 },
    rarity: 'Legendary' as const,
    physicalDmg: 10,
    magicDmg: 55,
    critRate: 0.25,
    lifesteal: 0.2,
    skillName: 'Ledakan Nebula Suci',
    skillDescription: 'Menghujam langit mengeluarkan meteorit sihir berdaya hancur absolut.',
    flavorText: 'Menawarkan kekuatan tak terhingga dari keselarasan pilar tata surya rasi bintang.'
  }
];

export interface HeroClass {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: string;
  baseMaxHp: number;
  baseMaxMp: number;
  physicalPower: number; // multiplier applied to physical dmg
  magicPower: number;    // multiplier applied to magic/spell dmg
  critRate: number;      // additional flat crit rate
  goldCost: number;      // purchase/recruitment cost in taverna
  signatureSkill: {
    name: string;
    description: string;
    mpCost: number;
    baseDamageMult: number; // base dmg multiplier
    type: 'damage' | 'heal' | 'shield' | 'lifesteal';
    vfxColor: string; // color hex for particles/slashes in animations
  };
  palette: {
    hair: string;
    cloak: string;
    cloakShadow: string;
    acc: string;
    skin?: string;
  };
}

export const HERO_CLASSES: HeroClass[] = [
  {
    id: 'rune_knight',
    name: 'Ksatria Sekte Besi',
    title: 'Rune Knight',
    description: 'Prajurit berlapis pelat baja kokoh dengan ketahanan luar biasa terhadap serangan fisik.',
    icon: '🛡️',
    baseMaxHp: 120,
    baseMaxMp: 40,
    physicalPower: 1.2,
    magicPower: 0.8,
    critRate: 0.08,
    goldCost: 0,
    signatureSkill: {
      name: 'Tebasan Perisai Kebal',
      description: 'Menghantam musuh dengan ujung tameng, menghasilkan 125% Physical DMG dan memulihkan 15 HP.',
      mpCost: 15,
      baseDamageMult: 1.25,
      type: 'shield',
      vfxColor: '#ffd700'
    },
    palette: {
      hair: '#fb8500',
      cloak: '#2a3439',
      cloakShadow: '#1a1f22',
      acc: '#ffb703'
    }
  },
  {
    id: 'arcane_mage',
    name: 'Penyihir Elementalis',
    title: 'Arcane Mage',
    description: 'Master ilmu gaib yang mampu memanggil badai sihir neon pemusnah dari garis rasi bintang.',
    icon: '🔮',
    baseMaxHp: 80,
    baseMaxMp: 100,
    physicalPower: 0.5,
    magicPower: 1.8,
    critRate: 0.15,
    goldCost: 0,
    signatureSkill: {
      name: 'Badai Meteorit Neon',
      description: 'Memanggil hujan meteor elemental beruntun, membakar lawan dengan 180% Magic DMG.',
      mpCost: 20,
      baseDamageMult: 1.8,
      type: 'damage',
      vfxColor: '#00b4d8'
    },
    palette: {
      hair: '#00f5d4',
      cloak: '#5c3a21',
      cloakShadow: '#2c1a11',
      acc: '#6247aa'
    }
  },
  {
    id: 'shadow_rogue',
    name: 'Pembunuh Bayangan',
    title: 'Shadow Rogue',
    description: 'Penembus kegelapan lihai mementingkan kelincahan, kecepatan serangan, dan tusukan mematikan.',
    icon: '🗡️',
    baseMaxHp: 95,
    baseMaxMp: 50,
    physicalPower: 1.5,
    magicPower: 0.6,
    critRate: 0.28,
    goldCost: 0,
    signatureSkill: {
      name: 'Tusukan Hati Void',
      description: 'Melompat mengejutkan lawan, memberikan 145% Physical DMG tinggi dan lifesteal 20% daya hancurnya.',
      mpCost: 12,
      baseDamageMult: 1.45,
      type: 'lifesteal',
      vfxColor: '#e63946'
    },
    palette: {
      hair: '#6c757d',
      cloak: '#1c1c1f',
      cloakShadow: '#0d0d0f',
      acc: '#a81c27'
    }
  },
  {
    id: 'moon_priest',
    name: 'Pendeta Rembulan',
    title: 'Moon Priestess',
    description: 'Utusan suci berhak menyerap kemurnian Batu Rembulan untuk berkah penyembuh tiada tara.',
    icon: '🌙',
    baseMaxHp: 100,
    baseMaxMp: 80,
    physicalPower: 0.7,
    magicPower: 1.3,
    critRate: 0.10,
    goldCost: 0,
    signatureSkill: {
      name: 'Penyembuhan Embun Surgawi',
      description: 'Menyalakan pilar berkat bulan, menyerang musuh dengan 110% Magic DMG sambil memulihkan 30 HP.',
      mpCost: 15,
      baseDamageMult: 1.1,
      type: 'heal',
      vfxColor: '#2ec4b6'
    },
    palette: {
      hair: '#ffffff',
      cloak: '#0077b6',
      cloakShadow: '#003554',
      acc: '#ffd700'
    }
  },
  {
    id: 'aether_paladin',
    name: 'Ksatria Suci Aether',
    title: 'Aether Paladin',
    description: 'Benteng pertahanan luhur pembawa palu keadilan yang tidak bisa digoyahkan badai apa pun.',
    icon: '🏆',
    baseMaxHp: 135,
    baseMaxMp: 50,
    physicalPower: 1.3,
    magicPower: 1.0,
    critRate: 0.08,
    goldCost: 150,
    signatureSkill: {
      name: 'Hantaman Keadilan Suci',
      description: 'Menumpahkan murka surgawi, menghantarkan 130% Holy DMG dan mengaktifkan 25 HP pelindung.',
      mpCost: 18,
      baseDamageMult: 1.3,
      type: 'shield',
      vfxColor: '#fb8500'
    },
    palette: {
      hair: '#ffb703',
      cloak: '#023e8a',
      cloakShadow: '#03045e',
      acc: '#ffffff'
    }
  },
  {
    id: 'crimson_berserker',
    name: 'Pengamuk Amarah Naga',
    title: 'Crimson Berserker',
    description: 'Gila tarung yang mengandalkan kemarahan, rela menumpahkan darah sendiri untuk meluluhlantakkan musuh.',
    icon: '🩸',
    baseMaxHp: 150,
    baseMaxMp: 30,
    physicalPower: 1.8,
    magicPower: 0.2,
    critRate: 0.20,
    goldCost: 250,
    signatureSkill: {
      name: 'Rantai Sabetan Murka Naga',
      description: 'Ziarah amarah dahsyat berdaya 210% Physical brute DMG, namun melukai diri sendiri 8 HP.',
      mpCost: 10,
      baseDamageMult: 2.1,
      type: 'damage',
      vfxColor: '#ff2a2a'
    },
    palette: {
      hair: '#fe5f55',
      cloak: '#341113',
      cloakShadow: '#190506',
      acc: '#e63946'
    }
  },
  {
    id: 'storm_ranger',
    name: 'Pemanah Badai Swift',
    title: 'Storm Ranger',
    description: 'Penembak jitu ulung berkemampuan melesatkan panah secepat hembusan petir badai pasir gurun.',
    icon: '🏹',
    baseMaxHp: 90,
    baseMaxMp: 60,
    physicalPower: 1.4,
    magicPower: 0.9,
    critRate: 0.22,
    goldCost: 180,
    signatureSkill: {
      name: 'Hujan Panah Halilintar',
      description: 'Membidik tiga panah petir beruntun berdaya hancur 150% Physical DMG dengan kepastian kritik.',
      mpCost: 14,
      baseDamageMult: 1.5,
      type: 'damage',
      vfxColor: '#55a630'
    },
    palette: {
      hair: '#d4a373',
      cloak: '#2b9348',
      cloakShadow: '#132a13',
      acc: '#00f5d4'
    }
  },
  {
    id: 'necro_warlock',
    name: 'Sihir Kutukan Void',
    title: 'Necro Warlock',
    description: 'Penganut sihir terlarang, memanggil roh penunggu lembah kegelapan untuk menghisap umur lawan.',
    icon: '💀',
    baseMaxHp: 85,
    baseMaxMp: 110,
    physicalPower: 0.4,
    magicPower: 1.9,
    critRate: 0.16,
    goldCost: 220,
    signatureSkill: {
      name: 'Pekikan Jiwa Tersiksa',
      description: 'Menghempaskan energi tengkorak hampa berdaya 175% Void DMG, melumpuhkan dan menyedot 15 MP musuh.',
      mpCost: 22,
      baseDamageMult: 1.75,
      type: 'damage',
      vfxColor: '#aa33ff'
    },
    palette: {
      hair: '#aa00ff',
      cloak: '#141115',
      cloakShadow: '#050205',
      acc: '#a81c27'
    }
  },
  {
    id: 'nature_druid',
    name: 'Warden Rimba Purba',
    title: 'Nature Druid',
    description: 'Penjaga keasrian flora fauna yang mampu mengatur pertumbuhan dahan akar penyerap vitalitas hayat.',
    icon: '🌿',
    baseMaxHp: 110,
    baseMaxMp: 75,
    physicalPower: 0.9,
    magicPower: 1.3,
    critRate: 0.11,
    goldCost: 210,
    signatureSkill: {
      name: 'Akar Pencekik Vitalitas',
      description: 'Menjerat kaki lawan dengan semak berduri, menghasilkan 135% Magic DMG dan menyerap kesehatan 20 HP.',
      mpCost: 16,
      baseDamageMult: 1.35,
      type: 'lifesteal',
      vfxColor: '#2b9348'
    },
    palette: {
      hair: '#828a30',
      cloak: '#52796f',
      cloakShadow: '#354f52',
      acc: '#38b000'
    }
  },
  {
    id: 'iron_forge',
    name: 'Empu Penempa Magma',
    title: 'Iron Blacksmith',
    description: 'Pemberontak industri bersenjatakan palu tempa raksasa bernapaskan magma gunung belerang.',
    icon: '🔨',
    baseMaxHp: 130,
    baseMaxMp: 45,
    physicalPower: 1.45,
    magicPower: 0.6,
    critRate: 0.13,
    goldCost: 140,
    signatureSkill: {
      name: 'Hantaman Palu Lava Cair',
      description: 'Menghentakkan palu menyemburkan magma cair menyapu, melukai musuh sebesar 145% Physical Fire DMG.',
      mpCost: 12,
      baseDamageMult: 1.45,
      type: 'damage',
      vfxColor: '#ff7700'
    },
    palette: {
      hair: '#4a4a4a',
      cloak: '#f26419',
      cloakShadow: '#862402',
      acc: '#ffb703'
    }
  },
  {
    id: 'royal_samurai',
    name: 'Pendekar Sakura Guntur',
    title: 'Royal Samurai',
    description: 'Pejuang berdisiplin baja, mengayunkan pedang pusaka dengan teknik tarikan maut berornamen kelopak sakura.',
    icon: '🌸',
    baseMaxHp: 105,
    baseMaxMp: 55,
    physicalPower: 1.6,
    magicPower: 0.7,
    critRate: 0.24,
    goldCost: 240,
    signatureSkill: {
      name: 'Seni Tebasan Mekar Sabil',
      description: 'Hembusan tiga sabetan kilat berurutan secepat denyut jantung, menghasilkan 165% Physical DMG telak.',
      mpCost: 15,
      baseDamageMult: 1.65,
      type: 'damage',
      vfxColor: '#ff2d9d'
    },
    palette: {
      hair: '#252422',
      cloak: '#ffc8dd',
      cloakShadow: '#ffafcc',
      acc: '#ffffff'
    }
  },
  {
    id: 'valkyrie_grace',
    name: 'Ksatria Sayap Valkyrie',
    title: 'Valkyrie Grace',
    description: 'Penjaga langit utusan dewa nirmala dengan serangan terjuan tombak bergetarkan petir guntur.',
    icon: '⚡',
    baseMaxHp: 115,
    baseMaxMp: 65,
    physicalPower: 1.5,
    magicPower: 1.1,
    critRate: 0.15,
    goldCost: 235,
    signatureSkill: {
      name: 'Tombak Halilintar Angkasa',
      description: 'Turun menyambar dari rasi bintang, menghantam musuh dengan hibrida 155% physical-magic Guntur DMG.',
      mpCost: 16,
      baseDamageMult: 1.55,
      type: 'damage',
      vfxColor: '#00ffff'
    },
    palette: {
      hair: '#ffea00',
      cloak: '#3a86c8',
      cloakShadow: '#03045e',
      acc: '#00f5d4'
    }
  },
  {
    id: 'plague_chemist',
    name: 'Dokter Wabah Alkemis',
    title: 'Plague Chemist',
    description: 'Ilmuwan berkedok burung gagak, bereksperimen dengan senyawa racun gas korosif belerang pegunungan.',
    icon: '🧪',
    baseMaxHp: 95,
    baseMaxMp: 70,
    physicalPower: 0.8,
    magicPower: 1.5,
    critRate: 0.13,
    goldCost: 160,
    signatureSkill: {
      name: 'Ledakan Kelalang Asam Hijau',
      description: 'Melempar botol reaksi maut mematikan, mengikis kesehatan musuh sebesar 140% Poison Aura DMG.',
      mpCost: 15,
      baseDamageMult: 1.4,
      type: 'damage',
      vfxColor: '#70e000'
    },
    palette: {
      hair: '#a3b18a',
      cloak: '#3a5a40',
      cloakShadow: '#1f3c25',
      acc: '#70e000'
    }
  },
  {
    id: 'silent_shinobi',
    name: 'Ninja Bayang Senyap',
    title: 'Silent Shinobi',
    description: 'Pembunuh teror malam dari klan terlarang yang mampu menduplikasi raga mengelabui sensor penglihatan lawan.',
    icon: '💨',
    baseMaxHp: 90,
    baseMaxMp: 60,
    physicalPower: 1.6,
    magicPower: 0.8,
    critRate: 0.26,
    goldCost: 230,
    signatureSkill: {
      name: 'Jurus Seribu Penusuk Raga',
      description: 'Pertunjukan bayangan menusuk titik fital, memicu 160% SPD DMG tinggi dan murni mengabaikan pertahanan.',
      mpCost: 13,
      baseDamageMult: 1.6,
      type: 'damage',
      vfxColor: '#1d3557'
    },
    palette: {
      hair: '#1d3557',
      cloak: '#1d2a44',
      cloakShadow: '#0b111e',
      acc: '#e63946'
    }
  },
  {
    id: 'celestial_monk',
    name: 'Pertapa Gelombang Chi',
    title: 'Celestial Monk',
    description: 'Ahli bela diri pengolah aliran meridian, melepaskan gelombang pukulan tapak suci berdaya ledak murni.',
    icon: '☯️',
    baseMaxHp: 110,
    baseMaxMp: 50,
    physicalPower: 1.5,
    magicPower: 0.9,
    critRate: 0.18,
    goldCost: 190,
    signatureSkill: {
      name: 'Tapak Pelumpuh Meridian',
      description: 'Hantaman pusaran energi Chi murni, menghasilkan 130% Physical DMG dan menghentikan konsentrasi musuh.',
      mpCost: 14,
      baseDamageMult: 1.3,
      type: 'damage',
      vfxColor: '#e07a5f'
    },
    palette: {
      hair: '#e9c46a',
      cloak: '#f4a261',
      cloakShadow: '#e76f51',
      acc: '#2a9d8f'
    }
  }
];
