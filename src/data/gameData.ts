import {
  EnemyTypeDef,
  Faction,
  FruitDef,
  FruitId,
  GomuGear,
  GunDef,
  GunId,
  IslandDef,
  IslandId,
  MeleeDef,
  MeleeId,
  NpcDef,
  QuestDef,
  RaceDef,
  RaceId,
  RaidType,
  SkillDef,
  SwordDef,
  SwordId,
} from '../types/game';

export const MAX_PLAYER_LEVEL = 3000;
export const MAX_STAT_VALUE = 3000;
export const MAX_MASTERY_LEVEL = 600;
export const RAID_CHIP_COST = 50000;
export const RAID_REWARD_FRAGMENTS = 5000;
export const RAID_REWARD_BELI = 1_000_000;
export const RAID_REWARD_EXP = 200_000;
export const RAID_DURATION_SEC = 13 * 60; // 13:00
export const AWAKENING_SKILL_COST = 2500;

// 5-Island Raid Arena north of Gear/Dragon seas (z = -620)
export const RAID_ISLAND_X = [-180, -90, 0, 90, 180] as const;
export const RAID_ISLAND_Z = -620;
export const RAID_ISLAND_RADIUS = 33;
export const SCIENTIST_TP_POS = { x: 18, z: -18 } as const;

export interface GomuGearMeta {
  gear: GomuGear;
  name: string;
  shortName: string;
  subtitle: string;
  buffLabel: string;
  color: string;
  hex: number;
}

export const GOMU_GEAR_META: Record<GomuGear, GomuGearMeta> = {
  1: {
    gear: 1,
    name: 'Gear 1: Base Cao Su',
    shortName: 'GEAR 1',
    subtitle: 'Dạng Cơ Bản · Mũ Rơm Sau Lưng',
    buffLabel: 'Cánh tay cao su đàn hồi · Combo 4 Hit',
    color: '#ef4444',
    hex: 0xef4444,
  },
  2: {
    gear: 2,
    name: 'Gear 2: Jet Mode',
    shortName: 'GEAR 2',
    subtitle: 'Bơm Máu · Hơi Nước Trắng',
    buffLabel: '+70% Tốc Độ Di Chuyển & Đánh Thường · Tàn Ảnh Hồng',
    color: '#fb7185',
    hex: 0xfb7185,
  },
  3: {
    gear: 3,
    name: 'Gear 3: Bone Balloon',
    shortName: 'GEAR 3',
    subtitle: 'Khổng Lồ Hóa Xương · Haki Vũ Trang',
    buffLabel: 'Nắm Đấm & Bàn Chân Khổng Lồ · Sát Thương Đẩy Lùi Mạnh',
    color: '#a855f7',
    hex: 0xa855f7,
  },
  4: {
    gear: 4,
    name: 'Gear 4: Boundman',
    shortName: 'GEAR 4',
    subtitle: 'Chiến Binh Nảy · Haki Bá Vương Đỏ Đen',
    buffLabel: 'Nảy Trên Không · Culverin Bẻ Góc 90° · King Kong Gun',
    color: '#dc2626',
    hex: 0xdc2626,
  },
  5: {
    gear: 5,
    name: 'Gear 5: Thần Mặt Trời Nika',
    shortName: 'GEAR 5 · NIKA',
    subtitle: 'Trống Giải Phóng · Đỉnh Cao Tự Do',
    buffLabel: '+200% Sát Thương · Giảm 65% Sát Thương · Bay Tự Do · Toon Force',
    color: '#f8fafc',
    hex: 0xffffff,
  },
  6: {
    gear: 6,
    name: 'Gear 6: Nika Tối Thượng',
    shortName: 'GEAR 6 · SECRET',
    subtitle: 'Hình Thái Bí Ẩn · Đàn Hồi Địa Hình & Haki Bá Vương',
    buffLabel: '+500% Sát Thương · Giảm 80% Sát Thương · Bay Tự Do · Đàn Hồi Mặt Đất',
    color: '#d6bcfa',
    hex: 0xf8faff,
  },
  404: {
    gear: 404,
    name: 'Gear 404: Error System Hacker',
    shortName: 'GEAR 404 · ERROR',
    subtitle: 'Cao Su Lỗi Hệ Thống · Sans 404 · Xâm Nhập Mã Nguồn',
    buffLabel: '+1000% Sát Thương · Giảm 85% Sát Thương · Bay Tự Do · Trói Xích & Hack Mã Nguồn',
    color: '#00f0ff',
    hex: 0x00f0ff,
  },
};

export function getGomuSkillsForGear(gear: GomuGear): SkillDef[] {
  const nextGearLabel =
    gear === 1
      ? 'Kích hoạt Gear 2 (Jet)'
      : gear === 2
        ? 'Kích hoạt Gear 3 (Khổng Lồ)'
        : gear === 3
          ? 'Cutscene Gear 4: Boundman'
          : gear === 4
            ? 'Cutscene Gear 5: Nika!'
            : gear === 5
              ? 'Trở về Gear 1 (Base)'
              : gear === 6
                ? 'Hito Hito Storm (Chỉ Gear 6)'
                : 'Xâm Nhập Mã Nguồn Đối Thủ (Hack)';

  const zSkill: SkillDef =
    gear === 1
      ? {
          key: 'Z',
          name: 'Gatling Gun',
          requiredMastery: 1,
          cooldown: 5.0,
          energyCost: 18,
          damageMultiplier: 2.3,
          description: 'Mưa nắm đấm cao su đàn hồi bắn liên thanh phía trước.',
        }
      : gear === 2
        ? {
            key: 'Z',
            name: 'Jet Gatling',
            requiredMastery: 1,
            cooldown: 5.0,
            energyCost: 20,
            damageMultiplier: 2.7,
            description: 'Hàng trăm vệt đấm khí nóng trắng đỏ tốc độ siêu thanh!',
          }
        : gear === 3
          ? {
              key: 'Z',
              name: 'Elephant Gatling',
              requiredMastery: 1,
              cooldown: 5.0,
              energyCost: 24,
              damageMultiplier: 3.1,
              description: 'Mưa nắm đấm Haki đen khổng lồ giáng từ bầu trời xuống!',
            }
          : gear === 4
            ? {
                key: 'Z',
                name: 'Kong Organ',
                requiredMastery: 1,
                cooldown: 5.0,
                energyCost: 26,
                damageMultiplier: 3.5,
                description: 'Hiện 4 cánh tay Haki đỏ đen đấm dồn dập rung chuyển màn hình!',
              }
            : gear === 5
              ? {
                  key: 'Z',
                  name: 'Dawn Gatling',
                  requiredMastery: 1,
                  cooldown: 5.0,
                  energyCost: 28,
                  damageMultiplier: 4.0,
                  description: 'Bão nắm đấm trắng rực kèm sấm sét Haki Bá Vương AoE cực đại!',
                }
              : gear === 6
                ? {
                    key: 'Z',
                    name: 'Dawn Star Drop',
                    requiredMastery: 1,
                    cooldown: 5.0,
                    energyCost: 26,
                    damageMultiplier: 5.6,
                    description: 'Nhào lộn 360° giáng đấm Haki 3 lớp xuống đầu địch, cày rãnh sáng 60m & Hit-Stop!',
                  }
                : {
                    key: 'Z',
                    name: 'Error Star Drop',
                    requiredMastery: 1,
                    cooldown: 4.5,
                    energyCost: 24,
                    damageMultiplier: 7.4,
                    description: 'Giáng đấm Error 404 cày rãnh mã hóa 60m, xóa 50% Giáp kẻ địch trong 10s!',
                  };

  const xSkill: SkillDef =
    gear === 1
      ? {
          key: 'X',
          name: 'Gomu Bazooka',
          requiredMastery: 1,
          cooldown: 7.0,
          energyCost: 22,
          damageMultiplier: 2.6,
          description: 'Kéo hai tay ra sau lưng rồi lao tới đẩy lùi kẻ địch cực xa.',
        }
      : gear === 2
        ? {
            key: 'X',
            name: 'Jet Bazooka',
            requiredMastery: 1,
            cooldown: 7.0,
            energyCost: 24,
            damageMultiplier: 3.0,
            description: 'Lướt phản lực hơi nước đánh song chưởng bùng nổ khí nén trắng đỏ.',
          }
        : gear === 3
          ? {
              key: 'X',
              name: 'Grizzly Magnum',
              requiredMastery: 1,
              cooldown: 7.0,
              energyCost: 28,
              damageMultiplier: 3.4,
              description: 'Hai bàn tay Haki khổng lồ ép chặt rồi hất tung kẻ địch lên trời!',
            }
          : gear === 4
            ? {
                key: 'X',
                name: 'Culverin (Python)',
                requiredMastery: 1,
                cooldown: 7.0,
                energyCost: 30,
                damageMultiplier: 3.7,
                description: 'Cánh tay Haki đỏ đen bẻ góc 90° trên không truy đuổi mục tiêu!',
              }
            : gear === 5
              ? {
                  key: 'X',
                  name: 'Gomu Kaminari',
                  requiredMastery: 1,
                  cooldown: 7.0,
                  energyCost: 32,
                  damageMultiplier: 4.3,
                  description: 'Nhảy lên tóm tia sét vàng uốn cong như cao su rồi ném xuống nổ AoE!',
                }
              : gear === 6
                ? {
                    key: 'X',
                    name: 'Dawn Carpet',
                    requiredMastery: 1,
                    cooldown: 7.0,
                    energyCost: 30,
                    damageMultiplier: 6.0,
                    description: 'Nắm mặt đất nhấc bổng như thảm cao su 120m tạo sóng nhấp nhô 4s & sét Haki!',
                  }
                : {
                    key: 'X',
                    name: 'Error Matrix Carpet',
                    requiredMastery: 1,
                    cooldown: 6.5,
                    energyCost: 28,
                    damageMultiplier: 8.2,
                    description: 'Biến mặt đất thành Lưới Cao Su Kỹ Thuật Số xanh-đỏ 120m bắn tia Laser Error lên trời!',
                  };

  const cSkill: SkillDef =
    gear === 1 || gear === 2
      ? {
          key: 'C',
          name: 'Red Hawk',
          requiredMastery: 1,
          cooldown: 11.0,
          energyCost: 30,
          damageMultiplier: gear === 2 ? 3.5 : 3.1,
          description: 'Kéo tay bốc cháy đỏ vàng + sét Haki, xuyên mục tiêu bung Cánh Chim Lửa!',
        }
      : gear === 3
        ? {
            key: 'C',
            name: 'Thor Elephant Gun',
            requiredMastery: 1,
            cooldown: 11.0,
            energyCost: 34,
            damageMultiplier: 3.8,
            description: 'Nắm đấm khổng lồ tụ điện sấm sét vàng giáng xuống nổ chấn động!',
          }
        : gear === 4
          ? {
              key: 'C',
              name: 'King Kong Gun',
              requiredMastery: 1,
              cooldown: 11.0,
              energyCost: 38,
              damageMultiplier: 4.4,
              description: 'Thổi nắm đấm to gấp 5 lần, đập nứt vỡ mặt đất 3D & hất văng đất đá!',
            }
          : gear === 5
            ? {
                key: 'C',
                name: 'Bajrang Gun',
                requiredMastery: 1,
                cooldown: 11.0,
                energyCost: 42,
                damageMultiplier: 5.5,
                description: 'Cutscene Nika bay lên tầng mây giáng Nắm Đấm Haki Bá Vương cỡ hòn đảo!',
              }
            : gear === 6
              ? {
                  key: 'C',
                  name: 'Dawn Pinball',
                  requiredMastery: 1,
                  cooldown: 9.0,
                  energyCost: 34,
                  damageMultiplier: 6.6,
                  description: 'Bật nảy tia sáng siêu thanh, ép 2 bức tường địa hình & B&W Impact Frame!',
                }
              : {
                  key: 'C',
                  name: 'Dây Xích Cao Su Error',
                  requiredMastery: 1,
                  cooldown: 8.0,
                  energyCost: 30,
                  damageMultiplier: 8.8,
                  description: 'Phóng dây xích cao su Error xanh-đen khóa cứng mục tiêu 4s (SYSTEM LOCKED) & rút máu!',
                };

  const vSkill: SkillDef =
    gear === 6
      ? {
          key: 'V',
          name: 'Hito Hito Storm',
          requiredMastery: 1,
          cooldown: 14.0,
          energyCost: 45,
          damageMultiplier: 8.2,
          description: 'Mở Cổng Bầu Trời đen-tím-vàng 1.5s triệu hồi Mưa Bajrang Gun cày nát địa hình!',
        }
      : gear === 404
        ? {
            key: 'V',
            name: 'Xâm Nhập Mã Nguồn (Hack)',
            requiredMastery: 1,
            cooldown: 14.0,
            energyCost: 45,
            damageMultiplier: 9.5,
            description: 'Cutscene 3s đưa địch vào Không Gian Vũ Trụ Dữ Liệu -> Mở Terminal Hacker tùy chọn lệnh!',
          }
        : {
            key: 'V',
            name: `Gear Shift (${gear} → ${gear === 5 ? 1 : gear + 1})`,
            requiredMastery: 1,
            cooldown: 1.5,
            energyCost: 10,
            damageMultiplier: 1.0,
            description: `${nextGearLabel}. Bấm [G] 1 lần lên Gear 6, bấm [G] lần 2 lên Gear 404!`,
          };

  const fSkill: SkillDef =
    gear <= 3
      ? {
          key: 'F',
          name: 'Rubber Rocket',
          requiredMastery: 1,
          cooldown: 3.0,
          energyCost: 12,
          damageMultiplier: 1.5,
          description: 'Phóng hai tay cao su bám điểm xa rồi kéo bản thân bay vút cực nhanh!',
        }
      : gear === 4
        ? {
            key: 'F',
            name: 'Boundman Flight',
            requiredMastery: 1,
            cooldown: 3.0,
            energyCost: 12,
            damageMultiplier: 1.7,
            description: 'Đạp khí phản lực trắng dưới chân bay lượn tự do tốc độ cao!',
          }
        : gear === 5
          ? {
              key: 'F',
              name: 'White Rocket',
              requiredMastery: 1,
              cooldown: 3.0,
              energyCost: 12,
              damageMultiplier: 2.3,
              description: 'Hóa vệt sáng trắng tinh bay xuyên kẻ địch, để lại mây Toon & sét tím đen!',
            }
          : gear === 6
            ? {
                key: 'F',
                name: 'White Dawn Rocket',
                requiredMastery: 1,
                cooldown: 2.5,
                energyCost: 12,
                damageMultiplier: 3.4,
                description: 'Lướt siêu thanh tạo dải mây, tàn ảnh & sóng cao su gợn dưới mặt đất!',
              }
            : {
                key: 'F',
                name: 'Error Pixel Blink',
                requiredMastery: 1,
                cooldown: 2.0,
                energyCost: 10,
                damageMultiplier: 4.5,
                description: 'Dịch chuyển tức thời dạng mảnh vỡ Error 404 & tung sóng xung kích mã hóa!',
              };

  return [zSkill, xSkill, cSkill, vSkill, fSkill];
}

export function expForNextLevel(level: number): number {
  return Math.round(120 + level * level * 0.42 + level * 28);
}

export function expForNextMastery(level: number): number {
  return Math.round(50 + level * level * 1.45);
}

export const ISLANDS: Record<IslandId, IslandDef> = {
  central: {
    id: 'central',
    name: 'Đảo Trung Tâm',
    subtitle: 'Bến Cảng Tự Do · Hải Quân & Hải Tặc',
    levelRange: 'Lv. 1000 - 2000',
    centerX: 0,
    centerZ: 0,
    radius: 66,
    spawnX: 0,
    spawnZ: 34,
    dockX: 0,
    dockZ: 64,
    dockDirX: 0,
    dockDirZ: 1,
    color: '#22c55e',
  },
  dragon_isle: {
    id: 'dragon_isle',
    name: 'Đảo Long Tộc Cổ Đại',
    subtitle: 'Đông Bắc · Đền Đá Cẩm Thạch & Núi Lửa Xanh',
    levelRange: 'Lv. 2000 - 2750',
    centerX: 290,
    centerZ: -290,
    radius: 68,
    spawnX: 266,
    spawnZ: -252,
    dockX: 242,
    dockZ: -242,
    dockDirX: -0.71,
    dockDirZ: 0.71,
    color: '#06b6d4',
  },
  gear_city: {
    id: 'gear_city',
    name: 'Thành Phố Bánh Răng',
    subtitle: 'Tây Bắc · Pháo Đài Cơ Khí Trên Mây',
    levelRange: 'Lv. 2750 - 3000',
    centerX: -290,
    centerZ: -280,
    radius: 66,
    spawnX: -268,
    spawnZ: -242,
    dockX: -244,
    dockZ: -234,
    dockDirX: 0.71,
    dockDirZ: 0.71,
    color: '#f59e0b',
  },
  laugh_tale: {
    id: 'laugh_tale',
    name: 'Laugh Tale',
    subtitle: 'Đảo Kho Báu Tận Cùng · Cực Nam',
    levelRange: 'Lv. 3000+',
    centerX: 0,
    centerZ: 350,
    radius: 58,
    spawnX: 0,
    spawnZ: 320,
    dockX: 0,
    dockZ: 294,
    dockDirX: 0,
    dockDirZ: -1,
    color: '#facc15',
  },
  starter: {
    id: 'starter',
    name: 'Đảo Khởi Đầu',
    subtitle: 'Sea 1 · Làng Cối Xay Gió (Bandit & Trainee)',
    levelRange: 'Lv. 1 - 15',
    centerX: 340,
    centerZ: 120,
    radius: 46,
    spawnX: 318,
    spawnZ: 132,
    dockX: 296,
    dockZ: 120,
    dockDirX: -1,
    dockDirZ: 0,
    color: '#4ade80',
  },
  jungle: {
    id: 'jungle',
    name: 'Rừng Rậm (Jungle)',
    subtitle: 'Sea 1 · Cổ Tự Khỉ Đột & Boss Gorilla King',
    levelRange: 'Lv. 15 - 30',
    centerX: 520,
    centerZ: -40,
    radius: 54,
    spawnX: 492,
    spawnZ: -18,
    dockX: 468,
    dockZ: -40,
    dockDirX: -1,
    dockDirZ: 0,
    color: '#16a34a',
  },
  pirate_village: {
    id: 'pirate_village',
    name: 'Làng Hải Tặc',
    subtitle: 'Sea 1 · Thị Trấn Cướp Biển & Boss Bobby',
    levelRange: 'Lv. 30 - 60',
    centerX: -360,
    centerZ: 110,
    radius: 54,
    spawnX: -332,
    spawnZ: 118,
    dockX: -308,
    dockZ: 110,
    dockDirX: 1,
    dockDirZ: 0,
    color: '#ef4444',
  },
  desert: {
    id: 'desert',
    name: 'Sa Mạc (Desert)',
    subtitle: 'Sea 1 · Kim Tự Tháp & Cướp Sa Mạc',
    levelRange: 'Lv. 60 - 90',
    centerX: 640,
    centerZ: 320,
    radius: 58,
    spawnX: 608,
    spawnZ: 300,
    dockX: 584,
    dockZ: 320,
    dockDirX: -1,
    dockDirZ: 0,
    color: '#eab308',
  },
  frozen_village: {
    id: 'frozen_village',
    name: 'Làng Tuyết (Frozen)',
    subtitle: 'Sea 1 · Hang Băng Giá & Boss Yeti',
    levelRange: 'Lv. 90 - 120',
    centerX: -620,
    centerZ: -260,
    radius: 56,
    spawnX: -588,
    spawnZ: -242,
    dockX: -566,
    dockZ: -260,
    dockDirX: 1,
    dockDirZ: 0,
    color: '#7dd3fc',
  },
  marine_fortress: {
    id: 'marine_fortress',
    name: 'Pháo Đài Hải Quân',
    subtitle: 'Sea 1 · Tổng Bộ Marine & Boss Phó Đô Đốc',
    levelRange: 'Lv. 120 - 150',
    centerX: -560,
    centerZ: 420,
    radius: 62,
    spawnX: -522,
    spawnZ: 400,
    dockX: -500,
    dockZ: 420,
    dockDirX: 1,
    dockDirZ: 0,
    color: '#38bdf8',
  },
  skylands: {
    id: 'skylands',
    name: 'Đảo Trên Trời (Skylands)',
    subtitle: 'Sea 1 · Thánh Địa Mây & Boss Thần Sấm',
    levelRange: 'Lv. 150 - 575',
    centerX: 540,
    centerZ: -540,
    radius: 60,
    spawnX: 526,
    spawnZ: -526,
    dockX: 492,
    dockZ: -492,
    dockDirX: -0.71,
    dockDirZ: 0.71,
    color: '#fde047',
  },
  prison: {
    id: 'prison',
    name: 'Nhà Tù Impel Down',
    subtitle: 'Sea 1 · 3 Boss Warden, Chief Warden & Swan',
    levelRange: 'Lv. 190 - 240',
    centerX: 280,
    centerZ: 620,
    radius: 62,
    spawnX: 280,
    spawnZ: 582,
    dockX: 280,
    dockZ: 560,
    dockDirX: 0,
    dockDirZ: -1,
    color: '#94a3b8',
  },
  colosseum: {
    id: 'colosseum',
    name: 'Đấu Trường La Mã',
    subtitle: 'Sea 1 · Colosseum & Chiến Binh Giác Đấu',
    levelRange: 'Lv. 250 - 300',
    centerX: -260,
    centerZ: 620,
    radius: 58,
    spawnX: -260,
    spawnZ: 584,
    dockX: -260,
    dockZ: 564,
    dockDirX: 0,
    dockDirZ: -1,
    color: '#fb923c',
  },
  fountain_city: {
    id: 'fountain_city',
    name: 'TP Đài Phun Nước',
    subtitle: 'Sea 1 · Fountain City & Boss Cyborg',
    levelRange: 'Lv. 625 - 700',
    centerX: 740,
    centerZ: -180,
    radius: 62,
    spawnX: 704,
    spawnZ: -180,
    dockX: 680,
    dockZ: -180,
    dockDirX: -1,
    dockDirZ: 0,
    color: '#60a5fa',
  },
  forgotten_island: {
    id: 'forgotten_island',
    name: 'Đảo Hoang Bị Lãng Quên',
    subtitle: 'Vùng Sương Mù · Căn Nhà Gỗ Phong Ấn',
    levelRange: '???',
    centerX: -980,
    centerZ: 880,
    radius: 54,
    spawnX: -948,
    spawnZ: 856,
    dockX: -940,
    dockZ: 842,
    dockDirX: 0.71,
    dockDirZ: -0.71,
    color: '#4c1d95',
  },
};

export const ISLAND_LIST: IslandDef[] = [
  ISLANDS.central,
  ISLANDS.starter,
  ISLANDS.jungle,
  ISLANDS.pirate_village,
  ISLANDS.desert,
  ISLANDS.frozen_village,
  ISLANDS.marine_fortress,
  ISLANDS.skylands,
  ISLANDS.prison,
  ISLANDS.colosseum,
  ISLANDS.fountain_city,
  ISLANDS.dragon_isle,
  ISLANDS.gear_city,
  ISLANDS.laugh_tale,
  ISLANDS.forgotten_island,
];

export const FACTIONS: Record<
  Faction,
  {
    id: Faction;
    name: string;
    subtitle: string;
    color: string;
    borderColor: string;
    buffText: string;
    currencyLabel: string;
  }
> = {
  pirates: {
    id: 'pirates',
    name: 'Hải Tặc (Pirates)',
    subtitle: 'Tự Do & Săn Tiền Thưởng',
    color: '#ef4444',
    borderColor: '#f87171',
    buffText: '+15% Toàn Bộ Sát Thương · Tích lũy Bounty',
    currencyLabel: 'Bounty',
  },
  marines: {
    id: 'marines',
    name: 'Hải Quân (Marines)',
    subtitle: 'Kỷ Luật & Công Lý Biển Cả',
    color: '#38bdf8',
    borderColor: '#7dd3fc',
    buffText: '-15% Sát Thương Nhận Vào, +10% Tốc Độ · Không Friendly Fire',
    currencyLabel: 'Honor',
  },
};

export const RACES: Record<RaceId, RaceDef> = {
  shark: {
    id: 'shark',
    name: 'Shark V3',
    vietnameseName: 'Người Cá (Shark V3)',
    color: '#06b6d4',
    hex: 0x06b6d4,
    icon: '🦈',
    passiveDesc: 'Đi trên mặt nước không mất máu, +20% tốc độ dưới/trên nước, Vây Cá Mập 3D.',
    activeName: 'Water Body',
    activeDesc: 'Tạo quả cầu khiên nước bán trong suốt trong 6s, giảm 80% mọi sát thương nhận vào.',
    cooldown: 20,
    duration: 6,
  },
  angel: {
    id: 'angel',
    name: 'Angel V3',
    vietnameseName: 'Thiên Thần (Angel V3)',
    color: '#fef08a',
    hex: 0xfef08a,
    icon: '👼',
    passiveDesc: 'Đôi cánh trắng phát sáng 3D sau lưng, hồi HP thụ động nhanh gấp 2 lần.',
    activeName: 'Heavenly Blood',
    activeDesc: 'Cột sáng vàng hồi +40% HP, +40% Energy tức thì & +15% Phòng thủ trong 6s.',
    cooldown: 20,
    duration: 6,
  },
  mink: {
    id: 'mink',
    name: 'Mink V3',
    vietnameseName: 'Thú Nhân (Mink V3)',
    color: '#e0f2fe',
    hex: 0xe0f2fe,
    icon: '🐇',
    passiveDesc: 'Tai thỏ trắng 3D trên đầu, +50% tốc độ chạy cơ bản & lướt Dash giảm hồi chiêu.',
    activeName: 'Agility',
    activeDesc: 'Bùng nổ tia chớp trắng quanh chân, tăng +150% tốc độ chạy & Dash trong 6s.',
    cooldown: 20,
    duration: 6,
  },
  ghoul: {
    id: 'ghoul',
    name: 'Ghoul V3',
    vietnameseName: 'Ngạ Quỷ (Ghoul V3)',
    color: '#dc2626',
    hex: 0xdc2626,
    icon: '🦇',
    passiveDesc: 'Cặp sừng đen đỏ 3D, đòn đánh thường M1 hút 15% sát thương thành HP.',
    activeName: 'Heightened Senses',
    activeDesc: 'Hào quang đỏ thẫm 7s: +25% Sát thương & giảm 40% hồi chiêu mọi kỹ năng.',
    cooldown: 20,
    duration: 7,
  },
  cyborg: {
    id: 'cyborg',
    name: 'Cyborg V3',
    vietnameseName: 'Người Máy (Cyborg V3)',
    color: '#a855f7',
    hex: 0xa855f7,
    icon: '🦾',
    passiveDesc: 'Giáp vai & kính Visor kim loại 3D, chuyển hóa 20% sát thương nhận vào thành Energy.',
    activeName: 'Energy Core',
    activeDesc: 'Bùng nổ vòng sét tím AoE đốt sát thương kẻ địch xung quanh & +30% Phòng thủ 6s.',
    cooldown: 20,
    duration: 6,
  },
};

export const RACE_LIST: RaceDef[] = [
  RACES.shark,
  RACES.angel,
  RACES.mink,
  RACES.ghoul,
  RACES.cyborg,
];

export const GUNS: Record<GunId, GunDef> = {
  acidum_rifle: {
    id: 'acidum_rifle',
    name: 'Acidum Rifle',
    vietnameseName: 'Súng Trường Axit',
    price: 25000,
    baseDamage: 42,
    fireRate: 0.3,
    projectileSpeed: 96,
    colorHex: 0x22c55e,
    color: '#22c55e',
    description: 'Bắn đạn axit xanh lục ăn mòn, xuyên giáp và tạo vũng axit đốt DoT.',
    skills: [
      {
        key: 'Z',
        name: 'Spiky Bomb',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 22,
        damageMultiplier: 2.3,
        description: 'Bắn quả cầu axit gai nổ tung gây sát thương diện rộng và làm chậm.',
      },
      {
        key: 'X',
        name: 'Acidic Smoke',
        requiredMastery: 1,
        cooldown: 8.0,
        energyCost: 30,
        damageMultiplier: 2.8,
        description: 'Phóng 3 tia axit tạo đám mây độc đốt kẻ địch liên tục trong 3.5 giây.',
      },
    ],
  },
  kabucha: {
    id: 'kabucha',
    name: 'Kabucha',
    vietnameseName: 'Ná Thần Kabucha',
    price: 450000,
    baseDamage: 50,
    fireRate: 0.28,
    projectileSpeed: 105,
    colorHex: 0x38bdf8,
    color: '#38bdf8',
    description: 'Ná thần bắn đạn năng lượng tốc độ siêu thanh với lực đẩy lùi cực mạnh.',
    skills: [
      {
        key: 'Z',
        name: 'Flying Bird',
        requiredMastery: 1,
        cooldown: 5.0,
        energyCost: 24,
        damageMultiplier: 2.5,
        description: 'Bắn chim năng lượng xanh lam bay vút xuyên mục tiêu và nổ tung.',
      },
      {
        key: 'X',
        name: 'Intense Wind',
        requiredMastery: 1,
        cooldown: 8.5,
        energyCost: 32,
        damageMultiplier: 3.0,
        description: 'Xoáy cuồng phong tầm xa đẩy văng và hất tung toàn bộ kẻ địch.',
      },
    ],
  },
  soul_guitar: {
    id: 'soul_guitar',
    name: 'Soul Guitar',
    vietnameseName: 'Đàn Linh Hồn',
    price: 750000,
    baseDamage: 62,
    fireRate: 0.26,
    projectileSpeed: 110,
    colorHex: 0xa855f7,
    color: '#a855f7',
    description: 'Nhạc cụ huyền thoại phóng sóng âm linh hồn tím biếc nổ AoE hút máu nhẹ.',
    skills: [
      {
        key: 'Z',
        name: 'Soul Shaker',
        requiredMastery: 1,
        cooldown: 6.0,
        energyCost: 25,
        damageMultiplier: 2.7,
        description: 'Bắn sóng âm linh hồn nổ chấn động cực đại & gây choáng.',
      },
      {
        key: 'X',
        name: 'El Diablo',
        requiredMastery: 1,
        cooldown: 9.0,
        energyCost: 35,
        damageMultiplier: 3.3,
        description: 'Triệu hồi 5 chùm linh hồn tím truy đuổi & bùng nổ rực sáng.',
      },
    ],
  },
  bizarre_rifle: {
    id: 'bizarre_rifle',
    name: 'Bizarre Rifle',
    vietnameseName: 'Súng Hỏa Lực Tối Thượng',
    price: 600000,
    baseDamage: 56,
    fireRate: 0.24,
    projectileSpeed: 102,
    colorHex: 0xf97316,
    color: '#f97316',
    description: 'Súng hỏa lực nòng đôi phóng đạn nhiệt truy đuổi tầm xa.',
    skills: [
      {
        key: 'Z',
        name: 'Heat Seeker',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 24,
        damageMultiplier: 2.6,
        description: 'Bắn 3 tên lửa nhiệt tự tìm mục tiêu quanh tâm ngắm.',
      },
      {
        key: 'X',
        name: 'Molten Cannon',
        requiredMastery: 1,
        cooldown: 8.5,
        energyCost: 34,
        damageMultiplier: 3.2,
        description: 'Bắn đại pháo plasma cam rực nổ cầu lửa khổng lồ.',
      },
    ],
  },
};

export const GUN_LIST: GunDef[] = [
  GUNS.acidum_rifle,
  GUNS.kabucha,
  GUNS.soul_guitar,
  GUNS.bizarre_rifle,
];

export const SEA1_BOSS_IDS = [
  'gorilla_king',
  'bobby',
  'yeti',
  'vice_admiral',
  'enel_thunder',
  'warden',
  'chief_warden',
  'swan',
  'colosseum_boss',
  'cyborg_boss',
] as const;

export const MELEES: Record<MeleeId, MeleeDef> = {
  godhuman: {
    id: 'godhuman',
    name: 'Godhuman (Võ Thần Cổ Đại)',
    vietnameseName: 'Godhuman · Cổ Thần Quyền Đạo',
    color: '#38bdf8',
    hex: 0x38bdf8,
    baseDamage: 145,
    attackRate: 0.24,
    npcName: 'Cổ Thần Quyền Đạo',
    locationDesc: 'Hang động thác nước bí mật — TP Đài Phun Nước (716, -214)',
    description: 'Đỉnh cao Võ Thuật V2! Đấm thường tung sóng xung kích trắng-xanh, bộc phát nội lực xé không khí.',
    m1Desc: 'Combo 4 đòn Cú Đấm Sóng Xung Kích Trắng-Xanh đánh văng diện rộng.',
    skills: [
      {
        key: 'Z',
        name: 'Soaring Beast (Mãnh Thú Thăng Thiên)',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 22,
        damageMultiplier: 3.4,
        description: 'Lao vút đấm móc hất tung kẻ địch lên không trung với vệt năng lượng trắng-xanh.',
      },
      {
        key: 'X',
        name: 'Heaven and Earth (Thiên Địa Bộc Phá)',
        requiredMastery: 1,
        cooldown: 8.0,
        energyCost: 30,
        damageMultiplier: 4.2,
        description: 'Tụ kình lực trắng-xanh cực đại tạo vụ nổ sóng xung kích rung chuyển cả khu vực.',
      },
      {
        key: 'C',
        name: 'Sixth Realm Gun (Lục Đạo Thần Quyền)',
        requiredMastery: 1,
        cooldown: 11.0,
        energyCost: 38,
        damageMultiplier: 5.2,
        description: 'Lao tốc độ ánh sáng tóm gọn kẻ địch rồi nện cú đấm sấm sét trắng-xanh nổ tung!',
      },
    ],
  },
  sanguine_art: {
    id: 'sanguine_art',
    name: 'Sanguine Art (Huyết Ma Nghệ)',
    vietnameseName: 'Sanguine Art · Huyết Tộc Lão Tổ',
    color: '#ef4444',
    hex: 0xdc2626,
    baseDamage: 142,
    attackRate: 0.25,
    npcName: 'Huyết Tộc Lão Tổ',
    locationDesc: 'Đỉnh tháp cao nhất Nhà Tù Impel Down (280, 650)',
    description: 'Huyết thuật cấm kỵ cực mạnh! Trói xích hút 25% máu và triệu hồi Quả Cầu Quái Vật Đen-Đỏ.',
    m1Desc: 'Vuốt Máu Đỏ Thẫm chém xoáy liên hoàn để lại vệt huyết quang.',
    skills: [
      {
        key: 'Z',
        name: 'Bloodbane Drain (Huyết Xích Thôn Phệ)',
        requiredMastery: 1,
        cooldown: 6.5,
        energyCost: 24,
        damageMultiplier: 3.3,
        description: 'Phóng xích máu trói chặt kẻ địch 1.5s & hút 25% sát thương thành HP cho bản thân!',
      },
      {
        key: 'X',
        name: 'Scarlet Tear (Huyết Nguyệt Trảm)',
        requiredMastery: 1,
        cooldown: 8.5,
        energyCost: 30,
        damageMultiplier: 4.1,
        description: 'Chém ra 3 lưỡi liềm huyết sắc khổng lồ xé toạc toàn bộ mục tiêu phía trước.',
      },
      {
        key: 'C',
        name: 'Devourer of Worlds (Ma Cầu Diệt Thế)',
        requiredMastery: 1,
        cooldown: 12.0,
        energyCost: 40,
        damageMultiplier: 5.4,
        description: 'Thả Quả Cầu Quái Vật Đen-Đỏ hút toàn bộ quái/Boss về tâm rồi kích nổ hủy diệt!',
      },
    ],
  },
  dragon_talon: {
    id: 'dragon_talon',
    name: 'Dragon Talon (Long Trảo Quyền)',
    vietnameseName: 'Dragon Talon · Long Sư Uzoth',
    color: '#f97316',
    hex: 0xf97316,
    baseDamage: 136,
    attackRate: 0.26,
    npcName: 'Long Sư Uzoth',
    locationDesc: 'Vành miệng núi lửa Đảo Long Tộc (276, -314)',
    description: 'Võ học Long Tộc với Hỏa Long Xanh-Cam rực cháy! Càn quét bằng vuốt rồng và lốc xoáy lửa.',
    m1Desc: 'Trảo Rồng bốc cháy hỏa diễm cam-xanh thiêu đốt kẻ địch.',
    skills: [
      {
        key: 'Z',
        name: 'Talon Gore (Long Trảo Xé Trời)',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 22,
        damageMultiplier: 3.2,
        description: 'Lướt nhanh cào nát mục tiêu bằng móng vuốt rồng lửa xanh-cam & đốt cháy.',
      },
      {
        key: 'X',
        name: 'Ember Annihilation (Hỏa Hoa Bạo Nổ)',
        requiredMastery: 1,
        cooldown: 8.5,
        energyCost: 30,
        damageMultiplier: 4.1,
        description: 'Bắn cầu lửa pháo hoa khổng lồ phát nổ liên hoàn trên diện rộng.',
      },
      {
        key: 'C',
        name: 'Infernal Vortex (Hỏa Ngục Long Quyển)',
        requiredMastery: 1,
        cooldown: 11.5,
        energyCost: 36,
        damageMultiplier: 4.9,
        description: 'Tạo cột lốc xoáy lửa rực trời cuốn toàn bộ kẻ địch lên cao rồi thiêu rụi!',
      },
    ],
  },
  electric_claw: {
    id: 'electric_claw',
    name: 'Electric Claw (Lôi Trảo Tốc Biến)',
    vietnameseName: 'Electric Claw · Lôi Thần Ẩn Danh',
    color: '#c084fc',
    hex: 0xa855f7,
    baseDamage: 132,
    attackRate: 0.21,
    npcName: 'Lôi Thần Ẩn Danh',
    locationDesc: 'Tầng mây cao nhất Thành Phố Bánh Răng (-268, -308)',
    description: 'Tốc độ ra đòn nhanh nhất dòng Võ V2! Sét tím làm tê liệt và dịch chuyển chém sau lưng.',
    m1Desc: 'Song Trảo Sét Tím chớp giật siêu tốc.',
    skills: [
      {
        key: 'Z',
        name: 'Electric Floor (Lưới Điện Tê Liệt)',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 22,
        damageMultiplier: 3.1,
        description: 'Đấm xuống mặt đất tạo mạng nhện sét tím khổng lồ làm choáng toàn bộ địch.',
      },
      {
        key: 'X',
        name: 'Lightning Thrust (Lôi Quang Xuyên Phá)',
        requiredMastery: 1,
        cooldown: 8.0,
        energyCost: 28,
        damageMultiplier: 3.9,
        description: 'Hóa tia sét tím lao xuyên qua đội hình địch để lại chớp giật liên hoàn.',
      },
      {
        key: 'C',
        name: 'Thunderclap and Flash (Nhất Thiểm Kinh Lôi)',
        requiredMastery: 1,
        cooldown: 10.5,
        energyCost: 34,
        damageMultiplier: 4.8,
        description: 'Dịch chuyển ra sau lưng mục tiêu & giáng cột sét tím khổng lồ từ bầu trời!',
      },
    ],
  },
  death_step: {
    id: 'death_step',
    name: 'Death Step (Tử Thần Hắc Cước)',
    vietnameseName: 'Death Step · Hắc Cước Chân Nhân',
    color: '#fb7185',
    hex: 0xe11d48,
    baseDamage: 128,
    attackRate: 0.24,
    npcName: 'Hắc Cước Chân Nhân',
    locationDesc: 'Bên trong hang băng sâu Làng Tuyết (-642, -288)',
    description: 'Cước pháp lửa đỏ rực bùng cháy dưới đôi chân! Càn quét bằng lốc lửa Chu Tước.',
    m1Desc: 'Liên Hoàn Cước Lửa Đỏ rực cháy đánh văng kẻ địch.',
    skills: [
      {
        key: 'Z',
        name: 'Rocket Kick (Hỏa Tiễn Cước)',
        requiredMastery: 1,
        cooldown: 5.0,
        energyCost: 20,
        damageMultiplier: 3.0,
        description: 'Đá hất văng đối thủ kèm vệt lửa đỏ rực bùng nổ.',
      },
      {
        key: 'X',
        name: 'Wind Bullet (Phong Hỏa Đao)',
        requiredMastery: 1,
        cooldown: 7.5,
        energyCost: 26,
        damageMultiplier: 3.8,
        description: 'Tung 3 luồng gió lửa đỏ hình lưỡi liềm tầm xa xé nát mục tiêu.',
      },
      {
        key: 'C',
        name: 'Vermilion Bird (Chu Tước Vũ Bão)',
        requiredMastery: 1,
        cooldown: 10.5,
        energyCost: 34,
        damageMultiplier: 4.7,
        description: 'Xoay người như cơn lốc phượng hoàng lửa đỏ quét sạch toàn bộ kẻ địch xung quanh!',
      },
    ],
  },
  sharkman_karate: {
    id: 'sharkman_karate',
    name: 'Sharkman Karate (Đại Dương Quyền)',
    vietnameseName: 'Sharkman Karate · Đại Sư Đại Dương',
    color: '#06b6d4',
    hex: 0x06b6d4,
    baseDamage: 130,
    attackRate: 0.25,
    npcName: 'Đại Sư Đại Dương',
    locationDesc: 'Bãi đá san hô giữa biển sâu Sea 4 (160, 175)',
    description: 'Võ học Đại Dương điều khiển áp suất nước! Càn quét quái vật bằng sóng thần & xoáy nước.',
    m1Desc: 'Chưởng Áp Suất Nước Xanh Ngọc đánh rộng trước mặt.',
    skills: [
      {
        key: 'Z',
        name: 'Twelve Water Palms (Thập Nhị Thủy Chưởng)',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 22,
        damageMultiplier: 3.2,
        description: 'Tung liên hoàn sóng áp suất nước xanh ngọc đẩy lùi toàn bộ địch.',
      },
      {
        key: 'X',
        name: 'Pressure Vortex (Thủy Cầu Áp Suất)',
        requiredMastery: 1,
        cooldown: 8.0,
        energyCost: 28,
        damageMultiplier: 3.9,
        description: 'Phóng quả cầu nước xoáy khổng lồ hút & nghiền nát mục tiêu bên trong.',
      },
      {
        key: 'C',
        name: 'Great Sea Spear (Thương Hải Sóng Thần)',
        requiredMastery: 1,
        cooldown: 10.5,
        energyCost: 34,
        damageMultiplier: 4.8,
        description: 'Phóng ngọn thương nước khổng lồ hóa thành cơn sóng thần cuốn phăng tất cả!',
      },
    ],
  },
};

export const MELEE_LIST: MeleeDef[] = [
  MELEES.godhuman,
  MELEES.sanguine_art,
  MELEES.dragon_talon,
  MELEES.electric_claw,
  MELEES.death_step,
  MELEES.sharkman_karate,
];

export const SWORDS: Record<SwordId, SwordDef> = {
  cdk: {
    id: 'cdk',
    name: 'Cursed Dual Katana (CDK)',
    vietnameseName: 'Song Kiếm Nguyền Rủa (CDK)',
    color: '#e879f9',
    hex: 0xc026d3,
    baseDamage: 165,
    attackRate: 0.24,
    npcName: 'Hồn Ma Kiếm Sư Oden',
    locationDesc: 'Hầm mộ bí mật dưới lòng đất — Rừng Rậm Jungle (504, -12)',
    description: 'Thanh Song Kiếm huyền thoại kết hợp Haki Đen-Tím & Hỏa Ngục Trắng-Đỏ! Sát thương chí mạng cực đại.',
    m1Desc: 'Song Kiếm Hắc Tím & Bạch Hồng chém chéo liên hoàn siêu tốc.',
    skills: [
      {
        key: 'Z',
        name: 'Revolving Ravager (Cuồng Phong Loạn Trảm)',
        requiredMastery: 1,
        cooldown: 6.0,
        energyCost: 26,
        damageMultiplier: 4.1,
        description: 'Xoay người tung hàng chục nhát chém lốc xoáy tím-đỏ giữa không trung!',
      },
      {
        key: 'X',
        name: 'Slayer of Goliath (Nhất Kích Trảm Thiên)',
        requiredMastery: 1,
        cooldown: 9.5,
        energyCost: 36,
        damageMultiplier: 5.8,
        description: 'Phóng nhát chém chữ X khổng lồ màu đỏ-tím xẻ đôi bầu trời & xuyên phá giáp Boss!',
      },
    ],
  },
  ttk: {
    id: 'ttk',
    name: 'True Triple Katana (TTK)',
    vietnameseName: 'Tam Kiếm Thật (TTK)',
    color: '#34d399',
    hex: 0x10b981,
    baseDamage: 160,
    attackRate: 0.25,
    npcName: 'Đệ Nhất Kiếm Hào',
    locationDesc: 'Đỉnh cao nhất Đảo Trên Trời Skylands (516, -564)',
    description: 'Ba thanh kiếm phát sáng lục-tím (2 thanh cầm tay, 1 thanh ngậm ngang miệng)! Quét sạch bằng Lốc Rồng.',
    m1Desc: 'Tam Kiếm Phái chém 3 vệt kiếm khí lục-tím cùng lúc.',
    skills: [
      {
        key: 'Z',
        name: 'Wolf Fang Rush (Lang Nha Đột Kích)',
        requiredMastery: 1,
        cooldown: 6.0,
        energyCost: 25,
        damageMultiplier: 4.0,
        description: 'Lao vút hóa Đầu Sói Năng Lượng Xanh Lục xuyên thủng mọi đối thủ trên đường!',
      },
      {
        key: 'X',
        name: 'Dragon Hurricane (Thanh Long Cuồng Phong)',
        requiredMastery: 1,
        cooldown: 9.5,
        energyCost: 36,
        damageMultiplier: 5.5,
        description: 'Tạo cơn bão Rồng Lốc Xoáy Xanh-Tím cực đại cuốn & chém nát toàn bộ chiến trường!',
      },
    ],
  },
  hallow_scythe: {
    id: 'hallow_scythe',
    name: 'Hallow Scythe (Lưỡi Hái Tử Thần)',
    vietnameseName: 'Hallow Scythe · Lưỡi Hái Tử Thần',
    color: '#a855f7',
    hex: 0x9333ea,
    baseDamage: 155,
    attackRate: 0.27,
    npcName: 'Thần Chết Bóng Đêm',
    locationDesc: 'Nghĩa địa u ám phía sau Nhà Tù Impel Down (280, 676)',
    description: 'Lưỡi Hái Tử Thần bùng cháy lửa linh hồn tím đen! Hút linh hồn & dịch chuyển chém chí tử.',
    m1Desc: 'Vung Lưỡi Hái Tử Thần chém vòng cung 220° lửa linh hồn tím.',
    skills: [
      {
        key: 'Z',
        name: 'Death Cyclone (Vòng Xoáy Linh Hồn)',
        requiredMastery: 1,
        cooldown: 6.0,
        energyCost: 24,
        damageMultiplier: 3.9,
        description: 'Xoay lưỡi hái tạo bão lửa linh hồn tím đen hút kẻ địch vào tâm & đốt liên tục.',
      },
      {
        key: 'X',
        name: 'Soul Execution (Tử Thần Hành Quyết)',
        requiredMastery: 1,
        cooldown: 9.0,
        energyCost: 34,
        damageMultiplier: 5.2,
        description: 'Dịch chuyển ra sau mục tiêu giáng cú bổ tử thần AoE & hút 15% sát thương thành HP!',
      },
    ],
  },
  kraken_trident: {
    id: 'kraken_trident',
    name: "Kraken's Trident (Đinh Ba Kraken)",
    vietnameseName: 'Đinh Ba Thần Biển Kraken',
    color: '#22d3ee',
    hex: 0x06b6d4,
    baseDamage: 175,
    attackRate: 0.26,
    npcName: 'Thợ Rèn Biển Sâu',
    locationDesc: 'Rớt 20% khi hạ Kraken hoặc rèn tại Lò Rèn Laugh Tale (18, 342)',
    description: 'Thần khí tối thượng của Vua Biển Kraken! Triệu hồi 5 xúc tu khổng lồ & Sóng Thần Vực Sâu.',
    m1Desc: 'Đinh Ba vảy tím phóng tia sét hồng-xanh ngọc xuyên phá.',
    skills: [
      {
        key: 'Z',
        name: 'Abyssal Surge (Xúc Tu Vực Sâu)',
        requiredMastery: 1,
        cooldown: 6.5,
        energyCost: 26,
        damageMultiplier: 4.3,
        description: 'Triệu hồi 5 xúc tu đen-tím khổng lồ trồi lên từ mặt đất trói & quật nát kẻ địch!',
      },
      {
        key: 'X',
        name: 'Wrath of the Deep (Thịnh Nộ Đại Dương)',
        requiredMastery: 1,
        cooldown: 10.0,
        energyCost: 38,
        damageMultiplier: 6.0,
        description: 'Phóng cơn Sóng Thần Đen-Tím khổng lồ kèm sét vực sâu quét sạch mọi Boss!',
      },
    ],
  },
};

export const SWORD_LIST: SwordDef[] = [
  SWORDS.cdk,
  SWORDS.ttk,
  SWORDS.hallow_scythe,
  SWORDS.kraken_trident,
];

export const FRUITS: Record<FruitId, FruitDef> = {
  gomu: {
    id: 'gomu',
    name: 'Gomu Gomu no Mi (Nika)',
    vietnameseName: 'Trái Cao Su · Thần Mặt Trời Nika (Gear 1 - Gear 5)',
    rarity: 'mythical',
    price: 10000000,
    color: '#f8fafc',
    hex: 0xf8fafc,
    icon: '👒',
    description:
      'Hito Hito no Mi, Model: Nika! Tiến hóa trọn vẹn 5 cấp độ Gear 1 → Gear 2 → Gear 3 → Gear 4: Boundman → Gear 5: Nika với Cutscene chuẩn anime.',
    skills: getGomuSkillsForGear(1),
  },
  kitsune: {
    id: 'kitsune',
    name: 'Kitsune-Kitsune no Mi',
    vietnameseName: 'Trái Hồ Ly Cửu Vĩ (Kitsune)',
    rarity: 'mythical',
    price: 8000000,
    color: '#22d3ee',
    hex: 0x22d3ee,
    icon: '🦊',
    description:
      'Trái Thần Thoại tối thượng! Mọc 9 Đuôi Hồ Ly lửa xanh ngọc, hóa hình Cửu Vĩ Hồ Ly khổng lồ đi trên mặt nước & phóng Hồ Hỏa hủy diệt.',
    skills: [
      {
        key: 'Z',
        name: 'Accursed Enchantment',
        requiredMastery: 1,
        cooldown: 5.0,
        energyCost: 22,
        damageMultiplier: 2.6,
        description: 'Bắn đầu Cáo Lửa xanh tím truy đuổi, nổ tạo Ấn Chú 9 Đuôi thiêu đốt.',
      },
      {
        key: 'X',
        name: 'Tails of Burning Agony',
        requiredMastery: 1,
        cooldown: 7.5,
        energyCost: 28,
        damageMultiplier: 3.3,
        description: 'Chém sóng trăng khuyết Hồ Hỏa & triệu hồi 9 cột lửa xanh từ lòng đất.',
      },
      {
        key: 'C',
        name: 'Fox Fire Disruption',
        requiredMastery: 1,
        cooldown: 11.0,
        energyCost: 36,
        damageMultiplier: 4.1,
        description: 'Tụ cầu Hồ Hỏa cực đại nổ tung Biển Lửa & Sét Xanh Ngọc AoE.',
      },
      {
        key: 'V',
        name: 'Nine-Tailed Transformation',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 15,
        damageMultiplier: 1.0,
        description: 'Biến hình Cửu Vĩ Hồ Ly khổng lồ! +40% ST, +35% Tốc Độ & đi trên nước.',
      },
      {
        key: 'F',
        name: 'Wild Rush',
        requiredMastery: 1,
        cooldown: 3.5,
        energyCost: 14,
        damageMultiplier: 2.0,
        description: 'Lao đi như bóng ma Hồ Ly xanh ngọc xuyên phá mọi kẻ địch trên đường.',
      },
    ],
  },
  dragon: {
    id: 'dragon',
    name: 'Uo Uo no Mi (Dragon)',
    vietnameseName: 'Trái Rồng Thần Phương Đông (Dragon)',
    rarity: 'mythical',
    price: 7500000,
    color: '#ef4444',
    hex: 0xef4444,
    icon: '🐉',
    description:
      'Hóa thân thành Rồng Thần Phương Đông 30 đốt dài uốn lượn trên bầu trời, khạc Hơi Thở Nhiệt Long & Mưa Thiên Thạch thiêu rụi mọi hòn đảo.',
    skills: [
      {
        key: 'Z',
        name: 'Heat Breath',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 24,
        damageMultiplier: 2.8,
        description: 'Khạc chùm tia Hỏa Long xoắn ốc liên tục đốt cháy mọi mục tiêu theo tâm ngắm.',
      },
      {
        key: 'X',
        name: 'Dragonic Claw Barrage',
        requiredMastery: 1,
        cooldown: 8.0,
        energyCost: 30,
        damageMultiplier: 3.4,
        description: 'Phóng cơn mưa tia lửa hình nón từ miệng Rồng công phá diện rộng.',
      },
      {
        key: 'C',
        name: 'Scorching Downfall',
        requiredMastery: 1,
        cooldown: 11.5,
        energyCost: 38,
        damageMultiplier: 4.3,
        description: 'Triệu hồi Vòm Lửa Thiên Hỏa khổng lồ trút mưa thiên thạch xuống kẻ địch.',
      },
      {
        key: 'V',
        name: 'Eastern Dragon Form',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 15,
        damageMultiplier: 1.0,
        description: 'Hóa Rồng Thần 30 đốt bay tự do trên không! +45% ST & giảm 40% ST nhận.',
      },
      {
        key: 'F',
        name: 'Draconic Soar',
        requiredMastery: 1,
        cooldown: 3.5,
        energyCost: 14,
        damageMultiplier: 2.1,
        description: 'Lao xoáy cuồng phong lửa Rồng trên không (hoặc bật/tắt bay tự do).',
      },
    ],
  },
  leopard: {
    id: 'leopard',
    name: 'Neko Neko no Mi (Leopard)',
    vietnameseName: 'Trái Báo Đốm Hoàng Kim (Leopard)',
    rarity: 'mythical',
    price: 5000000,
    color: '#f97316',
    hex: 0xf97316,
    icon: '🐆',
    description:
      'Biến hình Người Báo Hoàng Kim cơ bắp tỏa khí nóng cam đỏ! Tốc độ siêu thanh, Liên Hoàn Tàn Ảnh & Cú Đá Lốc Xoáy Lửa.',
    skills: [
      {
        key: 'Z',
        name: 'Finger Revolver',
        requiredMastery: 1,
        cooldown: 4.5,
        energyCost: 20,
        damageMultiplier: 2.5,
        description: 'Bắn liên hoàn 4 luồng khí nén Báo Đốm Gầm Vang xuyên phá mục tiêu.',
      },
      {
        key: 'X',
        name: 'Spiraling Kick',
        requiredMastery: 1,
        cooldown: 7.0,
        energyCost: 26,
        damageMultiplier: 3.2,
        description: 'Lao tới tung cú đá xoáy triệu hồi Lốc Xoáy Lửa Hoàng Kim khổng lồ.',
      },
      {
        key: 'C',
        name: 'Afterimage Assault',
        requiredMastery: 1,
        cooldown: 10.0,
        energyCost: 34,
        damageMultiplier: 3.9,
        description: 'Phân thân tàn ảnh sét cam chém ziczac rồi giáng nứt dung nham mặt đất.',
      },
      {
        key: 'V',
        name: 'Leopard Transformation',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 15,
        damageMultiplier: 1.0,
        description: 'Biến hình Người Báo Đốm Hoàng Kim! +45% Tốc Độ, +35% ST & -25% Hồi Chiêu.',
      },
      {
        key: 'F',
        name: 'Body Flicker',
        requiredMastery: 1,
        cooldown: 3.0,
        energyCost: 12,
        damageMultiplier: 1.9,
        description: 'Thuấn thân tốc độ ánh sáng với tia chớp cam & dư ảnh báo đốm.',
      },
    ],
  },
  dough: {
    id: 'dough',
    name: 'Mochi Mochi no Mi (V2)',
    vietnameseName: 'Trái Mochi Thức Tỉnh (Dough V2)',
    rarity: 'mythical',
    price: 2800000,
    color: '#f472b6',
    hex: 0xf472b6,
    icon: '🍩',
    description:
      'Trái Mochi V2 Thức Tỉnh! Cú Đấm Tên Lửa Haki, Sông Gai Mochi Băng Bạc & Bánh Xe Donut Bốc Cháy càn quét mọi kẻ thù.',
    skills: [
      {
        key: 'Z',
        name: 'Missile Jab',
        requiredMastery: 1,
        cooldown: 5.0,
        energyCost: 22,
        damageMultiplier: 2.6,
        description: 'Phóng nắm đấm Mochi khổng lồ bọc Haki nổ chấn động.',
      },
      {
        key: 'X',
        name: 'Pastry River V2',
        requiredMastery: 1,
        cooldown: 7.5,
        energyCost: 28,
        damageMultiplier: 3.3,
        description: 'Biến mặt đất thành Sông Mochi mọc hàng loạt gai nhọn hất tung kẻ địch.',
      },
      {
        key: 'C',
        name: 'Piercing Clothesline',
        requiredMastery: 1,
        cooldown: 10.0,
        energyCost: 32,
        damageMultiplier: 3.7,
        description: 'Hóa Bánh Xe Mochi gai nhọn lao thẳng nghiền nát mọi mục tiêu.',
      },
      {
        key: 'V',
        name: 'Dough Fist Fusillade',
        requiredMastery: 1,
        cooldown: 12.0,
        energyCost: 38,
        damageMultiplier: 4.2,
        description: 'Triệu hồi mưa nắm đấm Mochi giáng từ không trung xuống vùng chỉ định.',
      },
      {
        key: 'F',
        name: 'Scorching Donut',
        requiredMastery: 1,
        cooldown: 3.5,
        energyCost: 14,
        damageMultiplier: 2.0,
        description: 'Cuộn tròn thành Bánh Donut bốc lửa lăn siêu tốc húc văng kẻ địch.',
      },
    ],
  },
  buddha: {
    id: 'buddha',
    name: 'Hito Hito no Mi (Buddha V2)',
    vietnameseName: 'Trái Phật Tổ Hoàng Kim (Buddha V2)',
    rarity: 'legendary',
    price: 1200000,
    color: '#facc15',
    hex: 0xfacc15,
    icon: '☸️',
    description:
      'Vua Farm & Raid! Hóa thân thành Phật Tổ Hoàng Kim khổng lồ gấp 4 lần với Vòng Hào Quang, giảm 55% sát thương & đi trên nước.',
    skills: [
      {
        key: 'Z',
        name: 'Heavenly Impact',
        requiredMastery: 1,
        cooldown: 5.5,
        energyCost: 22,
        damageMultiplier: 2.6,
        description: 'Nhảy lên giáng Thiên Đạo Chấn Động tạo sóng xung kích vàng rực.',
      },
      {
        key: 'X',
        name: 'Divine Judgement',
        requiredMastery: 1,
        cooldown: 8.0,
        energyCost: 28,
        damageMultiplier: 3.3,
        description: 'Triệu hồi cột ánh sáng vàng & sấm sét thánh trừng phạt tại tâm ngắm.',
      },
      {
        key: 'C',
        name: 'Twilight of the Gods',
        requiredMastery: 1,
        cooldown: 11.0,
        energyCost: 36,
        damageMultiplier: 4.0,
        description: 'Giải phóng năng lượng Phật Quang nổ tung 3 tầng sóng vàng AoE cực rộng.',
      },
      {
        key: 'V',
        name: 'Buddha Transformation',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 15,
        damageMultiplier: 1.0,
        description: 'Biến hình Phật Tổ Hoàng Kim 4.0x! Tăng tầm M1, đi trên nước & giảm 55% ST.',
      },
      {
        key: 'F',
        name: 'Retribution Dash',
        requiredMastery: 1,
        cooldown: 3.5,
        energyCost: 14,
        damageMultiplier: 2.0,
        description: 'Lao vút hóa vệt sáng vàng đâm sầm đẩy lùi toàn bộ kẻ địch.',
      },
    ],
  },
  rumble: {
    id: 'rumble',
    name: 'Goro Goro no Mi (Rumble)',
    vietnameseName: 'Trái Sấm Sét (Rumble)',
    rarity: 'legendary',
    price: 2100000,
    color: '#38bdf8',
    hex: 0x38bdf8,
    icon: '⚡',
    description:
      'Hệ Tự Nhiên tối thượng! Triệu hồi Lôi Long, Thiên Phạt Sấm Sét, Quả Cầu Raigo hủy diệt & Thuấn Thân Sấm Sét cực nhanh.',
    skills: [
      {
        key: 'Z',
        name: 'Rumble Dragon',
        requiredMastery: 1,
        cooldown: 5.0,
        energyCost: 22,
        damageMultiplier: 2.6,
        description: 'Phóng Lôi Long xanh biếc lao tới nổ tung điện trường.',
      },
      {
        key: 'X',
        name: 'Sky Judgement',
        requiredMastery: 1,
        cooldown: 7.5,
        energyCost: 28,
        damageMultiplier: 3.3,
        description: 'Gọi tia sét Thiên Phạt khổng lồ giáng thẳng từ bầu trời xuống mục tiêu.',
      },
      {
        key: 'C',
        name: 'Thunderball Raigo',
        requiredMastery: 1,
        cooldown: 11.0,
        energyCost: 36,
        damageMultiplier: 4.1,
        description: 'Ném Quả Cầu Lôi Nghênh Raigo cực đại nổ biển sét AoE.',
      },
      {
        key: 'V',
        name: 'Lightning Storm',
        requiredMastery: 1,
        cooldown: 12.0,
        energyCost: 38,
        damageMultiplier: 4.2,
        description: 'Triệu hồi Bão Tố Lôi Đình 8 tia sét đánh xung quanh bản thân.',
      },
      {
        key: 'F',
        name: 'Thunder Flash',
        requiredMastery: 1,
        cooldown: 2.8,
        energyCost: 12,
        damageMultiplier: 1.8,
        description: 'Hóa tia chớp dịch chuyển tức thời về phía trước & giật điện AoE.',
      },
    ],
  },
  light: {
    id: 'light',
    name: 'Pika Pika no Mi (Light)',
    vietnameseName: 'Trái Ánh Sáng (Light)',
    rarity: 'rare',
    price: 650000,
    color: '#fde047',
    hex: 0xfde047,
    icon: '✨',
    description:
      'Trái Ánh Sáng tốc độ cao nhất Sea 4! Sở hữu Kiếm Ánh Sáng M1, Mưa Tia Sáng & khả năng Bay Ánh Sáng nhanh nhất game.',
    skills: [
      {
        key: 'Z',
        name: 'Light Kick',
        requiredMastery: 1,
        cooldown: 4.5,
        energyCost: 18,
        damageMultiplier: 2.4,
        description: 'Lao chớp nhoáng tung cước ánh sáng nổ bùng hạt photon vàng.',
      },
      {
        key: 'X',
        name: 'Sky Beam Barrage',
        requiredMastery: 1,
        cooldown: 7.0,
        energyCost: 26,
        damageMultiplier: 3.1,
        description: 'Bắn liên hoàn 6 tia laser ánh sáng vàng xuyên phá mục tiêu.',
      },
      {
        key: 'C',
        name: 'Divine Mirror Pillar',
        requiredMastery: 1,
        cooldown: 10.0,
        energyCost: 32,
        damageMultiplier: 3.7,
        description: 'Phóng cột ánh sáng khổng lồ từ trên cao thiêu đốt vùng mục tiêu.',
      },
      {
        key: 'V',
        name: 'Sacred Jewel',
        requiredMastery: 1,
        cooldown: 11.5,
        energyCost: 36,
        damageMultiplier: 4.0,
        description: 'Bát Xích Quỳnh Câu Ngọc phóng 8 tia sáng hủy diệt quanh tâm ngắm.',
      },
      {
        key: 'F',
        name: 'Light Flight',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 10,
        damageMultiplier: 1.5,
        description: 'Bật/Tắt hóa vệt Ánh Sáng bay lượn với tốc độ nhanh nhất đại dương!',
      },
    ],
  },
  ice: {
    id: 'ice',
    name: 'Hie Hie no Mi (Ice)',
    vietnameseName: 'Trái Băng Giá (Ice)',
    rarity: 'rare',
    price: 350000,
    color: '#7dd3fc',
    hex: 0x7dd3fc,
    icon: '❄️',
    description:
      'Hệ Tự Nhiên khống chế cực mạnh! Tự động Đóng Băng mặt biển để đi trên nước & đóng băng toàn bộ Boss/Quái trong nhiều giây.',
    skills: [
      {
        key: 'Z',
        name: 'Ice Spears',
        requiredMastery: 1,
        cooldown: 4.5,
        energyCost: 18,
        damageMultiplier: 2.4,
        description: 'Phóng 3 ngọn Thương Băng xuyên thấu & đóng băng kẻ địch 2.5s.',
      },
      {
        key: 'X',
        name: 'Ice Bird',
        requiredMastery: 1,
        cooldown: 7.0,
        energyCost: 25,
        damageMultiplier: 3.0,
        description: 'Triệu hồi Chim Băng khổng lồ bay tới phát nổ đóng băng 3.5s.',
      },
      {
        key: 'C',
        name: 'Glacial Epoch',
        requiredMastery: 1,
        cooldown: 10.5,
        energyCost: 32,
        damageMultiplier: 3.6,
        description: 'Kỷ Băng Hà mọc hàng loạt gai băng khổng lồ đóng băng 4.5s quanh bản thân.',
      },
      {
        key: 'V',
        name: 'Absolute Zero',
        requiredMastery: 1,
        cooldown: 12.0,
        energyCost: 36,
        damageMultiplier: 4.0,
        description: 'Không Độ Tuyệt Đối tạo bão tuyết & cột băng tại tâm ngắm (Đóng băng 5s).',
      },
      {
        key: 'F',
        name: 'Ice Surge',
        requiredMastery: 1,
        cooldown: 3.0,
        energyCost: 12,
        damageMultiplier: 1.8,
        description: 'Trượt băng tốc độ cao để lại gai băng gây sát thương & đóng băng.',
      },
    ],
  },
  flame: {
    id: 'flame',
    name: 'Mera Mera no Mi (Flame)',
    vietnameseName: 'Trái Lửa Địa Ngục (Flame)',
    rarity: 'rare',
    price: 250000,
    color: '#fb923c',
    hex: 0xfb923c,
    icon: '🔥',
    description:
      'Trái Lửa kinh điển! Ném Hỏa Quyền Xoắn Ốc, Triệu Hồi Đại Viêm Đế mặt trời lửa & Bật Hỏa Dực bay tự do.',
    skills: [
      {
        key: 'Z',
        name: 'Fire Bullets',
        requiredMastery: 1,
        cooldown: 4.5,
        energyCost: 18,
        damageMultiplier: 2.4,
        description: 'Bắn liên thanh 5 viên Đạn Hỏa Diễm truy đuổi mục tiêu.',
      },
      {
        key: 'X',
        name: 'Burning Blast',
        requiredMastery: 1,
        cooldown: 7.0,
        energyCost: 26,
        damageMultiplier: 3.1,
        description: 'Phóng Hỏa Quyền Đỏ xoắn ốc khổng lồ nổ bùng ngọn lửa rực cháy.',
      },
      {
        key: 'C',
        name: 'Flame Emperor',
        requiredMastery: 1,
        cooldown: 11.0,
        energyCost: 35,
        damageMultiplier: 3.9,
        description: 'Đại Viêm Đế tạo cột & quả cầu lửa mặt trời hủy diệt vùng rộng.',
      },
      {
        key: 'V',
        name: 'Enkai Inferno',
        requiredMastery: 1,
        cooldown: 12.0,
        energyCost: 36,
        damageMultiplier: 4.0,
        description: 'Vòng Lửa Địa Ngục bùng nổ 3 đợt sóng nhiệt quanh bản thân.',
      },
      {
        key: 'F',
        name: 'Flame Flight',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 10,
        damageMultiplier: 1.5,
        description: 'Bật/Tắt Hỏa Dực bay lượn trên bầu trời để lại vệt lửa rực rỡ.',
      },
    ],
  },
  saitama: {
    id: 'saitama',
    name: 'Saitama · One Punch Man',
    vietnameseName: 'Trái Áo Choàng Trắng (Saitama)',
    rarity: 'mythical',
    price: 15000000,
    color: '#fde047',
    hex: 0xfacc15,
    icon: '🥊',
    description:
      'Sức mạnh Áo Choàng Hói One Punch Man với 8 kỹ năng hủy diệt [Z][X][C][V][F][U][N][P]! Đấm Thường Liên Hoàn, Lật Bàn Địa Chấn, Cú Đấm Nghiêm Túc xẻ trời & Cutscene Đấm Tử Thần (DEATH).',
    skills: [
      {
        key: 'Z',
        name: 'Đấm Thường Liên Hoàn',
        requiredMastery: 1,
        cooldown: 4.0,
        energyCost: 22,
        damageMultiplier: 3.4,
        description: 'Khuỵu gối vung hai tay tạo bức tường hàng chục nắm đấm trắng-đỏ áp suất cực lớn trong 2s!',
      },
      {
        key: 'X',
        name: 'Bật Nhảy Ngang Nghiêm Túc',
        requiredMastery: 1,
        cooldown: 6.0,
        energyCost: 26,
        damageMultiplier: 3.6,
        description: 'Nhảy ngang siêu thanh tạo 12 phân thân 3D dàn hàng đẩy lùi & làm choáng kẻ địch!',
      },
      {
        key: 'C',
        name: 'Lật Bàn Nghiêm Túc',
        requiredMastery: 1,
        cooldown: 9.0,
        energyCost: 34,
        damageMultiplier: 4.5,
        description: 'Cắm 10 ngón tay nhổ mảng địa hình khổng lồ hất tung địch lên trời rồi đấm vỡ thành mưa thiên thạch!',
      },
      {
        key: 'V',
        name: 'Trạng Thái Nghiêm Túc',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 15,
        damageMultiplier: 1.0,
        description: 'Zoom cận khuôn mặt nghiêm túc sắc lẹm + hào quang trắng vàng, tăng +350% sát thương toàn chiêu!',
      },
      {
        key: 'F',
        name: 'Cú Nhảy Tử Thần',
        requiredMastery: 1,
        cooldown: 3.0,
        energyCost: 14,
        damageMultiplier: 2.6,
        description: 'Đạp nứt hố sâu bay vọt lên tầng mây rồi lao xuống như thiên thạch nổ rung đảo.',
      },
      {
        key: 'U',
        name: 'SERIOUS PUNCH (Cú Đấm Nghiêm Túc)',
        requiredMastery: 1,
        cooldown: 12.0,
        energyCost: 42,
        damageMultiplier: 6.8,
        description: 'Tụ luồng khí trắng-vàng 0.8s tung sóng xung kích khổng lồ dài 2000m xẻ đôi bầu trời & mặt biển!',
      },
      {
        key: 'N',
        name: 'OMNI-DIRECTIONAL SERIOUS PUNCH',
        requiredMastery: 1,
        cooldown: 15.0,
        energyCost: 48,
        damageMultiplier: 7.5,
        description: '16 phân thân bao vây mục tiêu 360° lao vào cùng lúc kéo mạng nhện ánh sáng trắng nổ tung!',
      },
      {
        key: 'P',
        name: 'DEATH PUNCH (Cú Đấm Tử Thần)',
        requiredMastery: 1,
        cooldown: 20.0,
        energyCost: 55,
        damageMultiplier: 10.5,
        description: 'Cutscene 2.5s Đen-Trắng + chữ 死 DEATH đỏ rực! Khí áp phía sau thổi bay mây & quét sạch hòn đảo!',
      },
    ],
  },
  sahur: {
    id: 'sahur',
    name: 'Tung Tung Sahur (ADMIN)',
    vietnameseName: 'Trái Admin: Tung Tung Sahur',
    rarity: 'mythical',
    price: 99999999,
    color: '#fbbf24',
    hex: 0xfbbf24,
    icon: '🏏',
    description:
      'TRÁI QUẢN TRỊ VIÊN ĐỘC QUYỀN! Sát thương 9.999.999 (1-Hit mọi Boss/Titan 10M HP), Chày Gỗ Khổng Lồ cổ ngữ đỏ-vàng, Cổng Trời Mưa Chày & Thần Trống Tối Thượng bất tử.',
    skills: [
      {
        key: 'Z',
        name: 'Tiếng Trống Thức Tỉnh',
        requiredMastery: 1,
        cooldown: 2.0,
        energyCost: 10,
        damageMultiplier: 100.0,
        description: 'Đập chày gỗ hiện chữ 3D "TUNG! TUNG! SAHUR!" & 5 sóng âm vàng-đỏ quét toàn đảo (9,999,999 ST).',
      },
      {
        key: 'X',
        name: 'Cú Đập Siêu Thanh',
        requiredMastery: 1,
        cooldown: 3.0,
        energyCost: 10,
        damageMultiplier: 100.0,
        description: 'Lướt tia chớp vàng hất tung Boss bay lên tận tầng mây với sóng xung kích 3D (9,999,999 ST).',
      },
      {
        key: 'C',
        name: 'Mưa Chày Vô Hạn',
        requiredMastery: 1,
        cooldown: 4.0,
        energyCost: 15,
        damageMultiplier: 100.0,
        description: 'Mở cổng trời vàng thả 30 cây chày gỗ khổng lồ cắm xuống tạo 30 cột lửa vàng (9,999,999 ST).',
      },
      {
        key: 'V',
        name: 'Thần Trống Tối Thượng',
        requiredMastery: 1,
        cooldown: 1.5,
        energyCost: 5,
        damageMultiplier: 100.0,
        description: 'Phóng to gấp 4 lần như Thần Mặt Trời! Miễn nhiễm 100% sát thương, +500% tốc độ & bước đi nứt đất!',
      },
      {
        key: 'F',
        name: 'Dịch Chuyển Âm Thanh',
        requiredMastery: 1,
        cooldown: 1.0,
        energyCost: 5,
        damageMultiplier: 100.0,
        description: 'Dịch chuyển tức thời tới tâm ngắm kèm sóng âm trống nổ văng toàn bộ địch (9,999,999 ST).',
      },
    ],
  },
};

export const FRUIT_LIST: FruitDef[] = [
  FRUITS.gomu,
  FRUITS.kitsune,
  FRUITS.dragon,
  FRUITS.leopard,
  FRUITS.dough,
  FRUITS.buddha,
  FRUITS.rumble,
  FRUITS.light,
  FRUITS.ice,
  FRUITS.flame,
];

export const NPCS: NpcDef[] = [
  // Đảo Trung Tâm (Central Island): full hub NPCs
  {
    id: 'quest_central',
    name: 'Chỉ Huy Nhiệm Vụ (Trung Tâm)',
    role: 'Nhận Nhiệm Vụ Lv.1000-1500',
    type: 'quest',
    islandId: 'central',
    x: -10,
    z: 24,
    rotationY: 0.4,
  },
  {
    id: 'boat_central',
    name: 'Thuyền Trưởng Bến Cảng',
    role: 'Triệu hồi Thuyền Buồm Vượt Biển',
    type: 'boat',
    islandId: 'central',
    x: 5,
    z: 50,
    rotationY: Math.PI,
  },
  {
    id: 'gun_central',
    name: 'Thợ Súng (Gun Dealer)',
    role: 'Mua & Đổi Súng Huyền Thoại',
    type: 'gun',
    islandId: 'central',
    x: 16,
    z: 26,
    rotationY: -0.5,
  },
  {
    id: 'gacha_central',
    name: 'Nhà Buôn Trái Ác Quỷ',
    role: 'Quay Gacha 10 Trái Ác Quỷ & Mua Buff',
    type: 'gacha',
    islandId: 'central',
    x: -24,
    z: 10,
    rotationY: 0.7,
  },
  {
    id: 'race_central',
    name: 'Hiền Giả Đổi Tộc V1',
    role: 'Đổi Chủng Tộc Khởi Đầu & Phe Hải Tặc / Hải Quân',
    type: 'race',
    islandId: 'central',
    x: 24,
    z: 10,
    rotationY: -0.7,
  },
  {
    id: 'race_alchemist_central',
    name: 'Nhà Khoa Học Tộc · Alchemist Arowe',
    role: 'Tiến Hóa Tộc V1 → V2 (3 Hoa Cổ) → V3 (Thử Thách)',
    type: 'race_alchemist',
    islandId: 'central',
    x: 24,
    z: -4,
    rotationY: -0.9,
  },
  {
    id: 'scientist_central',
    name: 'Raid Scientist',
    role: 'Mua Chip & Vào Đấu Trường Raid',
    type: 'scientist',
    islandId: 'central',
    x: 16,
    z: -16,
    rotationY: -0.6,
  },
  {
    id: 'awakener_central',
    name: 'Nika Awakening Master',
    role: 'Tăng Sức Mạnh Nika & Đổi Fragments',
    type: 'awakener',
    islandId: 'central',
    x: -16,
    z: -16,
    rotationY: 0.6,
  },
  {
    id: 'v4_archmage_temple',
    name: 'Đại Pháp Sư Cổ Đại',
    role: 'Thức Tỉnh Tộc V4 · Đỉnh Đền Cổ Thần',
    type: 'v4_archmage',
    islandId: 'central',
    x: 0,
    z: -948,
    rotationY: 0,
  },

  // Đảo Long Tộc Cổ Đại (Đông Bắc)
  {
    id: 'quest_dragon',
    name: 'Long Tộc Trưởng Lão',
    role: 'Nhiệm Vụ Đảo Long Tộc (Lv.2600-2750)',
    type: 'quest',
    islandId: 'dragon_isle',
    x: 262,
    z: -260,
    rotationY: 0.5,
  },

  // Thành Phố Bánh Răng (Tây Bắc)
  {
    id: 'quest_gear',
    name: 'Kỹ Sư Thành Phố Mây',
    role: 'Nhiệm Vụ Thành Phố Bánh Răng (Lv.2800-2900)',
    type: 'quest',
    islandId: 'gear_city',
    x: -262,
    z: -248,
    rotationY: -0.5,
  },

  // Đảo Kho Báu Laugh Tale (Nam)
  {
    id: 'quest_laughtale',
    name: 'Người Giữ Kho Báu',
    role: 'Bí Mật Kho Báu Tận Cùng Sea 4',
    type: 'quest',
    islandId: 'laugh_tale',
    x: -8,
    z: 325,
    rotationY: 0.3,
  },

  // ==================== 10 SEA 1 QUEST GIVER NPCs (NONE ON FORGOTTEN ISLAND) ====================
  {
    id: 'quest_starter',
    name: 'Chỉ Huy Đảo Khởi Đầu',
    role: 'Nhiệm Vụ Sea 1 (Lv.1-15)',
    type: 'quest',
    islandId: 'starter',
    x: 326,
    z: 128,
    rotationY: -1.1,
  },
  {
    id: 'quest_jungle',
    name: 'Nhà Thám Hiểm Rừng',
    role: 'Nhiệm Vụ Rừng Rậm (Lv.15-30)',
    type: 'quest',
    islandId: 'jungle',
    x: 500,
    z: -24,
    rotationY: -0.9,
  },
  {
    id: 'quest_pirate_village',
    name: 'Trưởng Làng Hải Tặc',
    role: 'Nhiệm Vụ Làng Hải Tặc (Lv.30-60)',
    type: 'quest',
    islandId: 'pirate_village',
    x: -338,
    z: 112,
    rotationY: 1.2,
  },
  {
    id: 'quest_desert',
    name: 'Lữ Khách Sa Mạc',
    role: 'Nhiệm Vụ Sa Mạc (Lv.60-90)',
    type: 'quest',
    islandId: 'desert',
    x: 614,
    z: 306,
    rotationY: -0.8,
  },
  {
    id: 'quest_frozen_village',
    name: 'Dẫn Đường Làng Tuyết',
    role: 'Nhiệm Vụ Làng Tuyết (Lv.90-120)',
    type: 'quest',
    islandId: 'frozen_village',
    x: -594,
    z: -246,
    rotationY: 1.0,
  },
  {
    id: 'quest_marine_fortress',
    name: 'Sĩ Quan Pháo Đài',
    role: 'Nhiệm Vụ Pháo Đài Hải Quân (Lv.120-150)',
    type: 'quest',
    islandId: 'marine_fortress',
    x: -530,
    z: 404,
    rotationY: 0.9,
  },
  {
    id: 'quest_skylands',
    name: 'Chiến Binh Bầu Trời',
    role: 'Nhiệm Vụ Đảo Trên Trời (Lv.150-575)',
    type: 'quest',
    islandId: 'skylands',
    x: 530,
    z: -522,
    rotationY: -0.8,
  },
  {
    id: 'quest_prison',
    name: 'Cựu Cai Ngục Impel Down',
    role: 'Nhiệm Vụ 3 Boss Nhà Tù (Lv.190-240)',
    type: 'quest',
    islandId: 'prison',
    x: 274,
    z: 590,
    rotationY: 0.2,
  },
  {
    id: 'quest_colosseum',
    name: 'Võ Sư Đấu Trường',
    role: 'Nhiệm Vụ Đấu Trường La Mã (Lv.250-300)',
    type: 'quest',
    islandId: 'colosseum',
    x: -268,
    z: 590,
    rotationY: 0.2,
  },
  {
    id: 'quest_fountain_city',
    name: 'Thị Trưởng Đài Phun Nước',
    role: 'Nhiệm Vụ TP Đài Phun Nước (Lv.625-700)',
    type: 'quest',
    islandId: 'fountain_city',
    x: 712,
    z: -176,
    rotationY: -1.3,
  },

  // ==================== 6 MELEE V2 MASTER NPCs ====================
  {
    id: 'melee_godhuman',
    name: 'Cổ Thần Quyền Đạo',
    role: 'Truyền Thụ Godhuman (Võ Thần Cổ Đại)',
    type: 'melee_master',
    meleeId: 'godhuman',
    islandId: 'fountain_city',
    x: 716,
    z: -214,
    rotationY: 0.65,
  },
  {
    id: 'melee_sanguine',
    name: 'Huyết Tộc Lão Tổ',
    role: 'Truyền Thụ Sanguine Art (Huyết Ma Nghệ)',
    type: 'melee_master',
    meleeId: 'sanguine_art',
    islandId: 'prison',
    x: 280,
    z: 650,
    rotationY: Math.PI,
  },
  {
    id: 'melee_dragon_talon',
    name: 'Long Sư Uzoth',
    role: 'Truyền Thụ Dragon Talon (Long Trảo Quyền)',
    type: 'melee_master',
    meleeId: 'dragon_talon',
    islandId: 'dragon_isle',
    x: 276,
    z: -314,
    rotationY: 1.2,
  },
  {
    id: 'melee_electric_claw',
    name: 'Lôi Thần Ẩn Danh',
    role: 'Truyền Thụ Electric Claw (Lôi Trảo Tốc Biến)',
    type: 'melee_master',
    meleeId: 'electric_claw',
    islandId: 'gear_city',
    x: -268,
    z: -308,
    rotationY: -0.6,
  },
  {
    id: 'melee_death_step',
    name: 'Hắc Cước Chân Nhân',
    role: 'Truyền Thụ Death Step (Tử Thần Hắc Cước)',
    type: 'melee_master',
    meleeId: 'death_step',
    islandId: 'frozen_village',
    x: -642,
    z: -288,
    rotationY: 0.4,
  },
  {
    id: 'melee_sharkman',
    name: 'Đại Sư Đại Dương',
    role: 'Truyền Thụ Sharkman Karate (Biển Sâu Sea 4)',
    type: 'melee_master',
    meleeId: 'sharkman_karate',
    islandId: 'central',
    x: 160,
    z: 175,
    rotationY: -2.3,
  },

  // ==================== 4 LEGENDARY SWORD MASTER NPCs ====================
  {
    id: 'sword_cdk',
    name: 'Hồn Ma Kiếm Sư Oden',
    role: 'Truyền Kiếm Cursed Dual Katana (CDK)',
    type: 'sword_master',
    swordId: 'cdk',
    islandId: 'jungle',
    x: 504,
    z: -12,
    rotationY: -2.8,
  },
  {
    id: 'sword_ttk',
    name: 'Đệ Nhất Kiếm Hào',
    role: 'Truyền Kiếm True Triple Katana (TTK)',
    type: 'sword_master',
    swordId: 'ttk',
    islandId: 'skylands',
    x: 516,
    z: -564,
    rotationY: 0.78,
  },
  {
    id: 'sword_hallow',
    name: 'Thần Chết Bóng Đêm',
    role: 'Truyền Lưỡi Hái Tử Thần (Hallow Scythe)',
    type: 'sword_master',
    swordId: 'hallow_scythe',
    islandId: 'prison',
    x: 280,
    z: 676,
    rotationY: Math.PI,
  },
  {
    id: 'sword_kraken',
    name: 'Thợ Rèn Biển Sâu',
    role: "Rèn Đinh Ba Kraken (Kraken's Trident)",
    type: 'sword_master',
    swordId: 'kraken_trident',
    islandId: 'laugh_tale',
    x: 18,
    z: 342,
    rotationY: -0.7,
  },
];

export const ENEMY_TYPES: Record<string, EnemyTypeDef> = {
  elite_pirate: {
    id: 'elite_pirate',
    name: 'Hải Tặc Tinh Nhuệ',
    level: 1250,
    maxHp: 3800,
    damage: 45,
    expReward: 6500,
    beliReward: 4200,
    masteryReward: 120,
    scale: 1.08,
    primaryColor: 0x991b1b,
    secondaryColor: 0x1e293b,
    accentColor: 0xfacc15,
    factionTag: 'pirates',
  },
  marine_captain: {
    id: 'marine_captain',
    name: 'Đại Tá Hải Quân',
    level: 1500,
    maxHp: 5200,
    damage: 58,
    expReward: 8500,
    beliReward: 5600,
    masteryReward: 150,
    scale: 1.15,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x1d4ed8,
    accentColor: 0x38bdf8,
    factionTag: 'marines',
  },
  dragon_guard: {
    id: 'dragon_guard',
    name: 'Long Vệ Binh',
    level: 2600,
    maxHp: 14500,
    damage: 115,
    expReward: 22000,
    beliReward: 12500,
    masteryReward: 260,
    scale: 1.28,
    primaryColor: 0x0f766e,
    secondaryColor: 0x134e4a,
    accentColor: 0x22d3ee,
  },
  fire_dragon_king: {
    id: 'fire_dragon_king',
    name: 'Boss Hỏa Long Vương',
    level: 2750,
    maxHp: 68000,
    damage: 210,
    expReward: 95000,
    beliReward: 65000,
    masteryReward: 650,
    scale: 2.05,
    primaryColor: 0x991b1b,
    secondaryColor: 0x0f172a,
    accentColor: 0x22d3ee,
    isBoss: true,
    bossKind: 'dragon_king',
  },
  mech_warrior: {
    id: 'mech_warrior',
    name: 'Chiến Binh Cơ Khí',
    level: 2800,
    maxHp: 21000,
    damage: 145,
    expReward: 32000,
    beliReward: 18000,
    masteryReward: 320,
    scale: 1.32,
    primaryColor: 0x475569,
    secondaryColor: 0x1e293b,
    accentColor: 0xfacc15,
    bossKind: 'mech_warrior',
  },
  mech_thunder_god: {
    id: 'mech_thunder_god',
    name: 'Boss Thần Sấm Cơ Khí',
    level: 2900,
    maxHp: 92000,
    damage: 260,
    expReward: 135000,
    beliReward: 95000,
    masteryReward: 850,
    scale: 2.15,
    primaryColor: 0x1e3a8a,
    secondaryColor: 0x334155,
    accentColor: 0xfde047,
    isBoss: true,
    bossKind: 'thunder_god',
  },
  raid_flame_mob: {
    id: 'raid_flame_mob',
    name: 'Quỷ Lửa Raid',
    level: 1800,
    maxHp: 6500,
    damage: 75,
    expReward: 9000,
    beliReward: 4000,
    masteryReward: 140,
    scale: 1.15,
    primaryColor: 0x9a3412,
    secondaryColor: 0x431407,
    accentColor: 0xf97316,
  },
  raid_ice_mob: {
    id: 'raid_ice_mob',
    name: 'Chiến Binh Băng Raid',
    level: 1900,
    maxHp: 7200,
    damage: 85,
    expReward: 10000,
    beliReward: 4500,
    masteryReward: 150,
    scale: 1.15,
    primaryColor: 0x075985,
    secondaryColor: 0x0c4a6e,
    accentColor: 0x38bdf8,
  },
  raid_dough_mob: {
    id: 'raid_dough_mob',
    name: 'Hộ Vệ Mochi Raid',
    level: 2100,
    maxHp: 8500,
    damage: 95,
    expReward: 12000,
    beliReward: 5500,
    masteryReward: 180,
    scale: 1.2,
    primaryColor: 0xfef3c7,
    secondaryColor: 0x78350f,
    accentColor: 0xf472b6,
  },
  raid_flame_boss: {
    id: 'raid_flame_boss',
    name: 'Boss Hỏa Đế Raid (15M HP)',
    level: 2600,
    maxHp: 15_000_000,
    damage: 240,
    expReward: 85000,
    beliReward: 150000,
    masteryReward: 700,
    scale: 2.85,
    primaryColor: 0x7c2d12,
    secondaryColor: 0x1c1917,
    accentColor: 0xf97316,
    isBoss: true,
  },
  raid_ice_boss: {
    id: 'raid_ice_boss',
    name: 'Boss Băng Vương Raid (15M HP)',
    level: 2700,
    maxHp: 15_000_000,
    damage: 260,
    expReward: 95000,
    beliReward: 180000,
    masteryReward: 750,
    scale: 2.85,
    primaryColor: 0x0369a1,
    secondaryColor: 0x0f172a,
    accentColor: 0x7dd3fc,
    isBoss: true,
  },
  dough_king: {
    id: 'dough_king',
    name: 'Boss Vua Mochi Thức Tỉnh (15M HP)',
    level: 2950,
    maxHp: 15_000_000,
    damage: 310,
    expReward: 140000,
    beliReward: 250000,
    masteryReward: 950,
    scale: 2.95,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x581c87,
    accentColor: 0xfacc15,
    isBoss: true,
  },

  // ==================== SEA 1 CLASSIC ENEMIES & BOSSES ====================
  bandit: {
    id: 'bandit',
    name: 'Bandit (Cướp Đường)',
    level: 5,
    maxHp: 240,
    damage: 12,
    expReward: 420,
    beliReward: 380,
    masteryReward: 28,
    scale: 1.0,
    primaryColor: 0x78350f,
    secondaryColor: 0x1e293b,
    accentColor: 0xd97706,
  },
  trainee: {
    id: 'trainee',
    name: 'Hải Quân Tập Sự (Trainee)',
    level: 10,
    maxHp: 380,
    damage: 16,
    expReward: 680,
    beliReward: 560,
    masteryReward: 36,
    scale: 1.02,
    primaryColor: 0xf1f5f9,
    secondaryColor: 0x1d4ed8,
    accentColor: 0x38bdf8,
    factionTag: 'marines',
  },
  monkey: {
    id: 'monkey',
    name: 'Khỉ Rừng (Monkey)',
    level: 14,
    maxHp: 560,
    damage: 20,
    expReward: 1050,
    beliReward: 820,
    masteryReward: 45,
    scale: 0.94,
    primaryColor: 0x92400e,
    secondaryColor: 0x451a03,
    accentColor: 0xfde68a,
  },
  gorilla: {
    id: 'gorilla',
    name: 'Khỉ Đột (Gorilla)',
    level: 20,
    maxHp: 950,
    damage: 26,
    expReward: 1650,
    beliReward: 1250,
    masteryReward: 60,
    scale: 1.24,
    primaryColor: 0x334155,
    secondaryColor: 0x0f172a,
    accentColor: 0x94a3b8,
  },
  gorilla_king: {
    id: 'gorilla_king',
    name: 'Boss Gorilla King',
    level: 25,
    maxHp: 4600,
    damage: 42,
    expReward: 6800,
    beliReward: 4500,
    masteryReward: 140,
    scale: 1.85,
    primaryColor: 0x1e293b,
    secondaryColor: 0x090d16,
    accentColor: 0xfacc15,
    isBoss: true,
    bossKind: 'gorilla_king',
  },
  pirate_mob: {
    id: 'pirate_mob',
    name: 'Hải Tặc (Pirate)',
    level: 35,
    maxHp: 1350,
    damage: 32,
    expReward: 2200,
    beliReward: 1600,
    masteryReward: 72,
    scale: 1.04,
    primaryColor: 0xb91c1c,
    secondaryColor: 0x1e293b,
    accentColor: 0xfef08a,
    factionTag: 'pirates',
  },
  brute: {
    id: 'brute',
    name: 'Đô Vật Hải Tặc (Brute)',
    level: 45,
    maxHp: 1950,
    damage: 40,
    expReward: 3100,
    beliReward: 2200,
    masteryReward: 92,
    scale: 1.28,
    primaryColor: 0x7f1d1d,
    secondaryColor: 0x111827,
    accentColor: 0xf97316,
    factionTag: 'pirates',
  },
  bobby: {
    id: 'bobby',
    name: 'Boss Bobby (Chú Hề Hải Tặc)',
    level: 55,
    maxHp: 8200,
    damage: 58,
    expReward: 11500,
    beliReward: 8200,
    masteryReward: 190,
    scale: 1.72,
    primaryColor: 0x2563eb,
    secondaryColor: 0xdc2626,
    accentColor: 0xfacc15,
    isBoss: true,
    bossKind: 'bobby',
    factionTag: 'pirates',
  },
  desert_bandit: {
    id: 'desert_bandit',
    name: 'Cướp Sa Mạc (Desert Bandit)',
    level: 60,
    maxHp: 2400,
    damage: 46,
    expReward: 3900,
    beliReward: 2700,
    masteryReward: 105,
    scale: 1.05,
    primaryColor: 0xb45309,
    secondaryColor: 0x451a03,
    accentColor: 0xfde047,
  },
  desert_officer: {
    id: 'desert_officer',
    name: 'Sĩ Quan Sa Mạc (Desert Officer)',
    level: 75,
    maxHp: 3200,
    damage: 54,
    expReward: 5100,
    beliReward: 3400,
    masteryReward: 125,
    scale: 1.12,
    primaryColor: 0xd97706,
    secondaryColor: 0x1e293b,
    accentColor: 0xfef08a,
  },
  snow_bandit: {
    id: 'snow_bandit',
    name: 'Cướp Tuyết (Snow Bandit)',
    level: 90,
    maxHp: 3900,
    damage: 62,
    expReward: 6200,
    beliReward: 4100,
    masteryReward: 140,
    scale: 1.08,
    primaryColor: 0x0369a1,
    secondaryColor: 0xe2e8f0,
    accentColor: 0x38bdf8,
  },
  yeti: {
    id: 'yeti',
    name: 'Boss Yeti (Quái Vật Tuyết)',
    level: 105,
    maxHp: 14500,
    damage: 85,
    expReward: 18500,
    beliReward: 13000,
    masteryReward: 240,
    scale: 1.95,
    primaryColor: 0xf8fafc,
    secondaryColor: 0xcbd5e1,
    accentColor: 0x38bdf8,
    isBoss: true,
    bossKind: 'yeti',
  },
  marine_guard: {
    id: 'marine_guard',
    name: 'Lính Pháo Đài Hải Quân',
    level: 120,
    maxHp: 4600,
    damage: 70,
    expReward: 7400,
    beliReward: 4900,
    masteryReward: 160,
    scale: 1.08,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x1e40af,
    accentColor: 0x60a5fa,
    factionTag: 'marines',
  },
  vice_admiral: {
    id: 'vice_admiral',
    name: 'Boss Phó Đô Đốc (Vice Admiral)',
    level: 130,
    maxHp: 22000,
    damage: 108,
    expReward: 28000,
    beliReward: 19500,
    masteryReward: 310,
    scale: 1.9,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x1e3a8a,
    accentColor: 0xfacc15,
    isBoss: true,
    bossKind: 'vice_admiral',
    factionTag: 'marines',
  },
  sky_bandit: {
    id: 'sky_bandit',
    name: 'Hải Tặc Bầu Trời (Sky Bandit)',
    level: 150,
    maxHp: 5600,
    damage: 82,
    expReward: 9600,
    beliReward: 6500,
    masteryReward: 185,
    scale: 1.12,
    primaryColor: 0xfef3c7,
    secondaryColor: 0x0284c7,
    accentColor: 0xfde047,
  },
  enel_thunder: {
    id: 'enel_thunder',
    name: 'Boss Thần Sấm (Thunder God)',
    level: 575,
    maxHp: 38000,
    damage: 145,
    expReward: 52000,
    beliReward: 34000,
    masteryReward: 460,
    scale: 2.0,
    primaryColor: 0xfef9c3,
    secondaryColor: 0x1e3a8a,
    accentColor: 0xfde047,
    isBoss: true,
    bossKind: 'thunder_god',
  },
  warden: {
    id: 'warden',
    name: 'Boss Warden (Cai Ngục)',
    level: 190,
    maxHp: 24000,
    damage: 112,
    expReward: 32000,
    beliReward: 21000,
    masteryReward: 330,
    scale: 1.82,
    primaryColor: 0x334155,
    secondaryColor: 0x0f172a,
    accentColor: 0x94a3b8,
    isBoss: true,
    bossKind: 'warden',
  },
  chief_warden: {
    id: 'chief_warden',
    name: 'Boss Chief Warden (Tổng Giám Ngục)',
    level: 220,
    maxHp: 32000,
    damage: 128,
    expReward: 42000,
    beliReward: 27000,
    masteryReward: 390,
    scale: 1.98,
    primaryColor: 0x581c87,
    secondaryColor: 0x1e1b4b,
    accentColor: 0xd946ef,
    isBoss: true,
    bossKind: 'chief_warden',
  },
  swan: {
    id: 'swan',
    name: 'Boss Swan (Thiên Nga Hồng)',
    level: 240,
    maxHp: 36000,
    damage: 138,
    expReward: 48000,
    beliReward: 31000,
    masteryReward: 420,
    scale: 1.88,
    primaryColor: 0xf472b6,
    secondaryColor: 0x831843,
    accentColor: 0xfbcfe8,
    isBoss: true,
    bossKind: 'swan',
  },
  toga_warrior: {
    id: 'toga_warrior',
    name: 'Đấu Sĩ Toga (Toga Warrior)',
    level: 250,
    maxHp: 7400,
    damage: 96,
    expReward: 13500,
    beliReward: 8800,
    masteryReward: 215,
    scale: 1.12,
    primaryColor: 0xe2e8f0,
    secondaryColor: 0xb91c1c,
    accentColor: 0xf59e0b,
  },
  gladiator: {
    id: 'gladiator',
    name: 'Võ Sĩ Giác Đấu (Gladiator)',
    level: 275,
    maxHp: 9200,
    damage: 110,
    expReward: 16500,
    beliReward: 10500,
    masteryReward: 240,
    scale: 1.2,
    primaryColor: 0x92400e,
    secondaryColor: 0x334155,
    accentColor: 0xfbbf24,
  },
  colosseum_boss: {
    id: 'colosseum_boss',
    name: 'Boss Chiến Thần La Mã (Colosseum)',
    level: 300,
    maxHp: 40000,
    damage: 148,
    expReward: 54000,
    beliReward: 34000,
    masteryReward: 460,
    scale: 1.95,
    primaryColor: 0xb91c1c,
    secondaryColor: 0x1e293b,
    accentColor: 0xfacc15,
    isBoss: true,
    bossKind: 'colosseum_boss',
  },
  galley_pirate: {
    id: 'galley_pirate',
    name: 'Hải Tặc Galley (Galley Pirate)',
    level: 625,
    maxHp: 12500,
    damage: 125,
    expReward: 21000,
    beliReward: 13500,
    masteryReward: 270,
    scale: 1.18,
    primaryColor: 0x1e40af,
    secondaryColor: 0x0f172a,
    accentColor: 0x38bdf8,
    factionTag: 'pirates',
  },
  cyborg_boss: {
    id: 'cyborg_boss',
    name: 'Boss Cyborg (Đô Đốc Người Máy)',
    level: 675,
    maxHp: 48000,
    damage: 175,
    expReward: 65000,
    beliReward: 42000,
    masteryReward: 520,
    scale: 2.02,
    primaryColor: 0x475569,
    secondaryColor: 0x0f172a,
    accentColor: 0x38bdf8,
    isBoss: true,
    bossKind: 'cyborg_boss',
  },
};

export interface EnemySpawnPoint {
  typeId: string;
  islandId: IslandId;
  x: number;
  z: number;
}

export const ENEMY_SPAWNS: EnemySpawnPoint[] = [
  // Đảo Trung Tâm: Hải Tặc Tinh Nhuệ (phía Tây Cảng Hải Tặc) & Đại Tá Hải Quân (phía Đông Pháo Đài)
  { typeId: 'elite_pirate', islandId: 'central', x: -32, z: -4 },
  { typeId: 'elite_pirate', islandId: 'central', x: -38, z: 14 },
  { typeId: 'elite_pirate', islandId: 'central', x: -26, z: -26 },
  { typeId: 'elite_pirate', islandId: 'central', x: -12, z: -34 },
  { typeId: 'marine_captain', islandId: 'central', x: 30, z: -8 },
  { typeId: 'marine_captain', islandId: 'central', x: 36, z: 12 },

  // Đảo Long Tộc Cổ Đại (Đông Bắc): Long Vệ Binh + Boss Hỏa Long Vương
  { typeId: 'dragon_guard', islandId: 'dragon_isle', x: 266, z: -276 },
  { typeId: 'dragon_guard', islandId: 'dragon_isle', x: 284, z: -262 },
  { typeId: 'dragon_guard', islandId: 'dragon_isle', x: 312, z: -268 },
  { typeId: 'dragon_guard', islandId: 'dragon_isle', x: 316, z: -306 },
  { typeId: 'fire_dragon_king', islandId: 'dragon_isle', x: 294, z: -314 },

  // Thành Phố Bánh Răng (Tây Bắc): Chiến Binh Cơ Khí + Boss Thần Sấm Cơ Khí
  { typeId: 'mech_warrior', islandId: 'gear_city', x: -266, z: -276 },
  { typeId: 'mech_warrior', islandId: 'gear_city', x: -282, z: -252 },
  { typeId: 'mech_warrior', islandId: 'gear_city', x: -314, z: -264 },
  { typeId: 'mech_warrior', islandId: 'gear_city', x: -316, z: -304 },
  { typeId: 'mech_thunder_god', islandId: 'gear_city', x: -292, z: -306 },

  // ==================== SEA 1 SPAWNS (NONE ON FORGOTTEN ISLAND) ====================
  // 1. Starter Island (340, 120)
  { typeId: 'bandit', islandId: 'starter', x: 344, z: 102 },
  { typeId: 'bandit', islandId: 'starter', x: 356, z: 114 },
  { typeId: 'bandit', islandId: 'starter', x: 346, z: 136 },
  { typeId: 'trainee', islandId: 'starter', x: 364, z: 126 },
  { typeId: 'trainee', islandId: 'starter', x: 332, z: 96 },

  // 2. Jungle (520, -40)
  { typeId: 'monkey', islandId: 'jungle', x: 506, z: -56 },
  { typeId: 'monkey', islandId: 'jungle', x: 528, z: -64 },
  { typeId: 'gorilla', islandId: 'jungle', x: 544, z: -36 },
  { typeId: 'gorilla', islandId: 'jungle', x: 536, z: -14 },
  { typeId: 'gorilla_king', islandId: 'jungle', x: 546, z: -58 },

  // 3. Pirate Village (-360, 110)
  { typeId: 'pirate_mob', islandId: 'pirate_village', x: -358, z: 90 },
  { typeId: 'pirate_mob', islandId: 'pirate_village', x: -378, z: 102 },
  { typeId: 'brute', islandId: 'pirate_village', x: -386, z: 124 },
  { typeId: 'brute', islandId: 'pirate_village', x: -362, z: 136 },
  { typeId: 'bobby', islandId: 'pirate_village', x: -388, z: 96 },

  // 4. Desert (640, 320)
  { typeId: 'desert_bandit', islandId: 'desert', x: 636, z: 298 },
  { typeId: 'desert_bandit', islandId: 'desert', x: 656, z: 312 },
  { typeId: 'desert_officer', islandId: 'desert', x: 662, z: 338 },
  { typeId: 'desert_officer', islandId: 'desert', x: 634, z: 344 },

  // 5. Frozen Village (-620, -260)
  { typeId: 'snow_bandit', islandId: 'frozen_village', x: -618, z: -280 },
  { typeId: 'snow_bandit', islandId: 'frozen_village', x: -640, z: -268 },
  { typeId: 'snow_bandit', islandId: 'frozen_village', x: -632, z: -240 },
  { typeId: 'yeti', islandId: 'frozen_village', x: -648, z: -256 },

  // 6. Marine Fortress (-560, 420)
  { typeId: 'marine_guard', islandId: 'marine_fortress', x: -552, z: 396 },
  { typeId: 'marine_guard', islandId: 'marine_fortress', x: -576, z: 408 },
  { typeId: 'marine_guard', islandId: 'marine_fortress', x: -568, z: 442 },
  { typeId: 'vice_admiral', islandId: 'marine_fortress', x: -588, z: 422 },

  // 7. Skylands (540, -540) — high plateau y = 26
  { typeId: 'sky_bandit', islandId: 'skylands', x: 534, z: -556 },
  { typeId: 'sky_bandit', islandId: 'skylands', x: 558, z: -536 },
  { typeId: 'sky_bandit', islandId: 'skylands', x: 544, z: -518 },
  { typeId: 'enel_thunder', islandId: 'skylands', x: 562, z: -560 },

  // 8. Impel Down Prison (280, 620) — 3 signature Bosses!
  { typeId: 'warden', islandId: 'prison', x: 256, z: 618 },
  { typeId: 'chief_warden', islandId: 'prison', x: 280, z: 632 },
  { typeId: 'swan', islandId: 'prison', x: 304, z: 618 },

  // 9. Colosseum (-260, 620)
  { typeId: 'toga_warrior', islandId: 'colosseum', x: -276, z: 616 },
  { typeId: 'toga_warrior', islandId: 'colosseum', x: -244, z: 616 },
  { typeId: 'gladiator', islandId: 'colosseum', x: -272, z: 640 },
  { typeId: 'gladiator', islandId: 'colosseum', x: -248, z: 640 },
  { typeId: 'colosseum_boss', islandId: 'colosseum', x: -260, z: 648 },

  // 10. Fountain City (740, -180)
  { typeId: 'galley_pirate', islandId: 'fountain_city', x: 734, z: -206 },
  { typeId: 'galley_pirate', islandId: 'fountain_city', x: 758, z: -194 },
  { typeId: 'galley_pirate', islandId: 'fountain_city', x: 744, z: -156 },
  { typeId: 'cyborg_boss', islandId: 'fountain_city', x: 768, z: -176 },
];

export const QUESTS: QuestDef[] = [
  {
    id: 'q_elite_pirates',
    islandId: 'central',
    title: 'Tiêu diệt Hải Tặc Tinh Nhuệ',
    minLevel: 1000,
    enemyTypeId: 'elite_pirate',
    enemyName: 'Hải Tặc Tinh Nhuệ',
    targetCount: 5,
    rewardExp: 45000,
    rewardBeli: 35000,
  },
  {
    id: 'q_marine_captains',
    islandId: 'central',
    title: 'Thử thách Đại Tá Hải Quân',
    minLevel: 1400,
    enemyTypeId: 'marine_captain',
    enemyName: 'Đại Tá Hải Quân',
    targetCount: 4,
    rewardExp: 65000,
    rewardBeli: 50000,
  },
  {
    id: 'q_dragon_guards',
    islandId: 'dragon_isle',
    title: 'Đột kích Đền Long Tộc',
    minLevel: 2000,
    enemyTypeId: 'dragon_guard',
    enemyName: 'Long Vệ Binh',
    targetCount: 5,
    rewardExp: 145000,
    rewardBeli: 95000,
  },
  {
    id: 'q_fire_dragon_king',
    islandId: 'dragon_isle',
    title: 'Săn Boss Hỏa Long Vương',
    minLevel: 2500,
    enemyTypeId: 'fire_dragon_king',
    enemyName: 'Boss Hỏa Long Vương',
    targetCount: 1,
    rewardExp: 280000,
    rewardBeli: 180000,
  },
  {
    id: 'q_mech_warriors',
    islandId: 'gear_city',
    title: 'Phá hủy Binh Đoàn Cơ Khí',
    minLevel: 2700,
    enemyTypeId: 'mech_warrior',
    enemyName: 'Chiến Binh Cơ Khí',
    targetCount: 5,
    rewardExp: 220000,
    rewardBeli: 140000,
  },
  {
    id: 'q_mech_thunder_god',
    islandId: 'gear_city',
    title: 'Hạ gục Thần Sấm Cơ Khí',
    minLevel: 2850,
    enemyTypeId: 'mech_thunder_god',
    enemyName: 'Boss Thần Sấm Cơ Khí',
    targetCount: 1,
    rewardExp: 420000,
    rewardBeli: 280000,
  },

  // ==================== SEA 1 QUESTS ====================
  {
    id: 'q_sea1_bandit',
    islandId: 'starter',
    title: 'Dẹp Loạn Cướp Đường',
    minLevel: 1,
    enemyTypeId: 'bandit',
    enemyName: 'Bandit (Cướp Đường)',
    targetCount: 5,
    rewardExp: 2400,
    rewardBeli: 1800,
  },
  {
    id: 'q_sea1_trainee',
    islandId: 'starter',
    title: 'Thử Sức Hải Quân Tập Sự',
    minLevel: 10,
    enemyTypeId: 'trainee',
    enemyName: 'Hải Quân Tập Sự (Trainee)',
    targetCount: 4,
    rewardExp: 3600,
    rewardBeli: 2600,
  },
  {
    id: 'q_sea1_monkey',
    islandId: 'jungle',
    title: 'Săn Khỉ Rừng Nhiệt Đới',
    minLevel: 15,
    enemyTypeId: 'monkey',
    enemyName: 'Khỉ Rừng (Monkey)',
    targetCount: 5,
    rewardExp: 5500,
    rewardBeli: 4200,
  },
  {
    id: 'q_sea1_gorilla_king',
    islandId: 'jungle',
    title: 'Hạ Gục Boss Gorilla King',
    minLevel: 25,
    enemyTypeId: 'gorilla_king',
    enemyName: 'Boss Gorilla King',
    targetCount: 1,
    rewardExp: 12000,
    rewardBeli: 8500,
  },
  {
    id: 'q_sea1_pirates',
    islandId: 'pirate_village',
    title: 'Quét Sạch Làng Hải Tặc',
    minLevel: 30,
    enemyTypeId: 'pirate_mob',
    enemyName: 'Hải Tặc (Pirate)',
    targetCount: 5,
    rewardExp: 14000,
    rewardBeli: 9800,
  },
  {
    id: 'q_sea1_bobby',
    islandId: 'pirate_village',
    title: 'Đánh Bại Boss Bobby',
    minLevel: 55,
    enemyTypeId: 'bobby',
    enemyName: 'Boss Bobby (Chú Hề Hải Tặc)',
    targetCount: 1,
    rewardExp: 26000,
    rewardBeli: 18500,
  },
  {
    id: 'q_sea1_desert',
    islandId: 'desert',
    title: 'Thanh Trừng Cướp Sa Mạc',
    minLevel: 60,
    enemyTypeId: 'desert_bandit',
    enemyName: 'Cướp Sa Mạc (Desert Bandit)',
    targetCount: 5,
    rewardExp: 28000,
    rewardBeli: 21000,
  },
  {
    id: 'q_sea1_desert_officer',
    islandId: 'desert',
    title: 'Sĩ Quan Sa Mạc Cát Đỏ',
    minLevel: 75,
    enemyTypeId: 'desert_officer',
    enemyName: 'Sĩ Quan Sa Mạc (Desert Officer)',
    targetCount: 4,
    rewardExp: 34000,
    rewardBeli: 25000,
  },
  {
    id: 'q_sea1_snow',
    islandId: 'frozen_village',
    title: 'Đuổi Cướp Tuyết Làng Băng',
    minLevel: 90,
    enemyTypeId: 'snow_bandit',
    enemyName: 'Cướp Tuyết (Snow Bandit)',
    targetCount: 5,
    rewardExp: 42000,
    rewardBeli: 30000,
  },
  {
    id: 'q_sea1_yeti',
    islandId: 'frozen_village',
    title: 'Săn Boss Yeti Khổng Lồ',
    minLevel: 105,
    enemyTypeId: 'yeti',
    enemyName: 'Boss Yeti (Quái Vật Tuyết)',
    targetCount: 1,
    rewardExp: 55000,
    rewardBeli: 40000,
  },
  {
    id: 'q_sea1_vice_admiral',
    islandId: 'marine_fortress',
    title: 'Khiêu Chiến Boss Phó Đô Đốc',
    minLevel: 130,
    enemyTypeId: 'vice_admiral',
    enemyName: 'Boss Phó Đô Đốc (Vice Admiral)',
    targetCount: 1,
    rewardExp: 78000,
    rewardBeli: 54000,
  },
  {
    id: 'q_sea1_sky_bandit',
    islandId: 'skylands',
    title: 'Trấn Áp Hải Tặc Bầu Trời',
    minLevel: 150,
    enemyTypeId: 'sky_bandit',
    enemyName: 'Hải Tặc Bầu Trời (Sky Bandit)',
    targetCount: 5,
    rewardExp: 68000,
    rewardBeli: 48000,
  },
  {
    id: 'q_sea1_enel',
    islandId: 'skylands',
    title: 'Hạ Gục Boss Thần Sấm (Enel)',
    minLevel: 500,
    enemyTypeId: 'enel_thunder',
    enemyName: 'Boss Thần Sấm (Thunder God)',
    targetCount: 1,
    rewardExp: 135000,
    rewardBeli: 90000,
  },
  {
    id: 'q_sea1_warden',
    islandId: 'prison',
    title: 'Vượt Ngục: Boss Warden',
    minLevel: 190,
    enemyTypeId: 'warden',
    enemyName: 'Boss Warden (Cai Ngục)',
    targetCount: 1,
    rewardExp: 88000,
    rewardBeli: 60000,
  },
  {
    id: 'q_sea1_chief_warden',
    islandId: 'prison',
    title: 'Vượt Ngục: Boss Chief Warden',
    minLevel: 220,
    enemyTypeId: 'chief_warden',
    enemyName: 'Boss Chief Warden (Tổng Giám Ngục)',
    targetCount: 1,
    rewardExp: 105000,
    rewardBeli: 72000,
  },
  {
    id: 'q_sea1_swan',
    islandId: 'prison',
    title: 'Vượt Ngục: Boss Swan',
    minLevel: 240,
    enemyTypeId: 'swan',
    enemyName: 'Boss Swan (Thiên Nga Hồng)',
    targetCount: 1,
    rewardExp: 118000,
    rewardBeli: 80000,
  },
  {
    id: 'q_sea1_colosseum',
    islandId: 'colosseum',
    title: 'Vinh Quang Đấu Trường La Mã',
    minLevel: 250,
    enemyTypeId: 'gladiator',
    enemyName: 'Võ Sĩ Giác Đấu (Gladiator)',
    targetCount: 5,
    rewardExp: 112000,
    rewardBeli: 76000,
  },
  {
    id: 'q_sea1_colosseum_boss',
    islandId: 'colosseum',
    title: 'Hạ Boss Chiến Thần La Mã',
    minLevel: 300,
    enemyTypeId: 'colosseum_boss',
    enemyName: 'Boss Chiến Thần La Mã (Colosseum)',
    targetCount: 1,
    rewardExp: 145000,
    rewardBeli: 98000,
  },
  {
    id: 'q_sea1_galley',
    islandId: 'fountain_city',
    title: 'Hải Tặc Galley Đài Phun Nước',
    minLevel: 625,
    enemyTypeId: 'galley_pirate',
    enemyName: 'Hải Tặc Galley (Galley Pirate)',
    targetCount: 5,
    rewardExp: 145000,
    rewardBeli: 98000,
  },
  {
    id: 'q_sea1_cyborg',
    islandId: 'fountain_city',
    title: 'Đánh Bại Boss Cyborg',
    minLevel: 675,
    enemyTypeId: 'cyborg_boss',
    enemyName: 'Boss Cyborg (Đô Đốc Người Máy)',
    targetCount: 1,
    rewardExp: 195000,
    rewardBeli: 135000,
  },
];

export const ROLL_GACHA_BASE_COST = 15000;
export function getGachaPrice(level: number): number {
  return Math.round(ROLL_GACHA_BASE_COST + level * 150);
}

export const RAID_CHIPS: Array<{
  type: RaidType;
  name: string;
  price: number;
  unlockFruit: string;
  unlockLabel: string;
  subtitle: string;
  color: string;
}> = [
  {
    type: 'flame',
    name: 'Flame Microchip',
    price: RAID_CHIP_COST,
    unlockFruit: 'flame',
    unlockLabel: 'Flame Fragments',
    subtitle: '5 Đảo Hỏa Diệm · Boss 15M HP (+5,000 Frags · +1M Beli · +200k EXP)',
    color: '#f97316',
  },
  {
    type: 'ice',
    name: 'Ice Microchip',
    price: RAID_CHIP_COST,
    unlockFruit: 'ice',
    unlockLabel: 'Ice Fragments',
    subtitle: '5 Đảo Băng Vĩnh Cửu · Boss 15M HP (+5,000 Frags · +1M Beli · +200k EXP)',
    color: '#38bdf8',
  },
  {
    type: 'dough',
    name: 'Dough Microchip (Raid Đảo Mochi)',
    price: RAID_CHIP_COST,
    unlockFruit: 'dough',
    unlockLabel: 'Mochi V2 Awakening',
    subtitle: '5 Đảo Mochi · Boss 15M HP (+5,000 Frags · +1M Beli · +200k EXP)',
    color: '#fef08a',
  },
];

export const RARITY_LABELS: Record<FruitDef['rarity'], { label: string; color: string }> = {
  common: { label: 'Thường', color: '#94a3b8' },
  rare: { label: 'Hiếm', color: '#38bdf8' },
  legendary: { label: 'Huyền Thoại', color: '#c084fc' },
  mythical: { label: 'Thần Thoại', color: '#facc15' },
};

export interface DealerStockState {
  inStock: FruitId[];
  nextRefreshAt: number;
}

export const DEALER_REFRESH_MS = 5 * 60 * 1000;

export function generateDealerStock(nowMs = Date.now()): DealerStockState {
  const inStock: FruitId[] = FRUIT_LIST.map((f) => f.id);
  return {
    inStock,
    nextRefreshAt: nowMs + DEALER_REFRESH_MS,
  };
}

export function rollGachaFruit(): FruitDef {
  const weights: Record<FruitDef['rarity'], number> = {
    common: 40,
    rare: 25,
    legendary: 10,
    mythical: 4,
  };
  const pool: FruitDef[] = [];
  for (const fruit of FRUIT_LIST) {
    const w = weights[fruit.rarity] ?? 10;
    for (let i = 0; i < w; i++) {
      pool.push(fruit);
    }
  }
  return pool[Math.floor(Math.random() * pool.length)] ?? FRUITS.gomu;
}

export function getNearestIsland(x: number, z: number): IslandDef {
  let best = ISLANDS.central;
  let bestDist = Infinity;
  for (const isl of ISLAND_LIST) {
    const d = Math.hypot(x - isl.centerX, z - isl.centerZ);
    if (d < bestDist) {
      bestDist = d;
      best = isl;
    }
  }
  return best;
}

/**
 * Analytic height function matching the 3D Sea 4 island meshes & docks so player and mobs stand cleanly on ground.
 */
export function groundHeightAt(x: number, z: number, unlockedRaidStage = -1): number {
  let h = -2.0;

  // 1. Đảo Trung Tâm (0, 0)
  const dCentral = Math.hypot(x, z);
  if (dCentral < 58) h = Math.max(h, 2.2);
  if (dCentral < 46) h = Math.max(h, 3.4);
  if (Math.hypot(x, z + 12) < 22) h = Math.max(h, 5.2);
  // Central South Dock (0, 44..69)
  if (Math.abs(x) < 4.4 && z >= 42 && z <= 69) h = Math.max(h, 1.75);

  // 2. Đảo Long Tộc Cổ Đại (290, -290)
  const dxD = x - 290;
  const dzD = z + 290;
  const dDragon = Math.hypot(dxD, dzD);
  if (dDragon < 60) h = Math.max(h, 2.2);
  if (dDragon < 48) h = Math.max(h, 3.8);
  if (Math.hypot(dxD - 4, dzD + 22) < 22) h = Math.max(h, 6.2); // Temple Arena
  // Volcano crater rim (Dragon Talon NPC at 276, -314 -> local -14, -24) + stepped ramp from (-2, -24)
  if (Math.hypot(x - 276, z + 314) < 7.5) h = Math.max(h, 11.5);
  if (x >= 274 && x <= 290 && Math.abs(z + 314) < 3.6) {
    const tVol = Math.min(1, Math.max(0, (290 - x) / 14));
    h = Math.max(h, 6.2 + tVol * (11.5 - 6.2));
  }
  // Dragon Dock southwest
  const rotDx = -0.71 * (x - 242) + 0.71 * (z + 242);
  const perpDx = 0.71 * (x - 242) + 0.71 * (z + 242);
  if (rotDx >= -2 && rotDx <= 24 && Math.abs(perpDx) < 4.2) h = Math.max(h, 1.75);

  // 3. Thành Phố Bánh Răng (-290, -280)
  const dxG = x + 290;
  const dzG = z + 280;
  const dGear = Math.hypot(dxG, dzG);
  if (dGear < 58) h = Math.max(h, 2.6);
  if (dGear < 46) h = Math.max(h, 4.2);
  if (Math.hypot(dxG + 2, dzG + 24) < 22) h = Math.max(h, 6.5); // Boss Thunder God Arena
  // Highest Cloud Spire (Electric Claw NPC at -268, -308) + cloud ramp from (-280, -294)
  if (Math.hypot(x + 268, z + 308) < 7.5) h = Math.max(h, 14.0);
  {
    const rx = x + 280;
    const rz = z + 294;
    const along = 0.65 * rx - 0.76 * rz;
    const perp = 0.76 * rx + 0.65 * rz;
    if (along >= 0 && along <= 18.5 && Math.abs(perp) < 3.6) {
      const tCloud = Math.min(1, Math.max(0, along / 18.5));
      h = Math.max(h, 4.2 + tCloud * (14.0 - 4.2));
    }
  }
  // Gear Dock southeast
  const rotGx = 0.71 * (x + 244) + 0.71 * (z + 234);
  const perpGx = -0.71 * (x + 244) + 0.71 * (z + 234);
  if (rotGx >= -2 && rotGx <= 24 && Math.abs(perpGx) < 4.2) h = Math.max(h, 1.75);

  // 4. Đảo Kho Báu Laugh Tale (0, 350)
  const dLaugh = Math.hypot(x, z - 350);
  if (dLaugh < 50) h = Math.max(h, 2.2);
  if (dLaugh < 38) h = Math.max(h, 3.6);
  if (Math.hypot(x, z - 362) < 16) h = Math.max(h, 5.4);
  // Laugh Tale north dock
  if (Math.abs(x) < 4.4 && z >= 292 && z <= 318) h = Math.max(h, 1.75);

  // 4B. Bãi Đá San Hô Biển Sâu Sea 4 (Sharkman Karate NPC at 160, 175)
  const dReef = Math.hypot(x - 160, z - 175);
  if (dReef < 13.5) h = Math.max(h, 2.6);

  // 5. 5-Island Raid Arena at z = -620 (ONLY exists while Raid is active!)
  if (unlockedRaidStage >= 0 && Math.abs(z - RAID_ISLAND_Z) <= RAID_ISLAND_RADIUS + 8) {
    for (let i = 0; i < RAID_ISLAND_X.length; i++) {
      if (Math.hypot(x - RAID_ISLAND_X[i], z - RAID_ISLAND_Z) <= RAID_ISLAND_RADIUS) {
        h = Math.max(h, 2.5);
      }
      if (
        i < unlockedRaidStage &&
        x >= RAID_ISLAND_X[i] + RAID_ISLAND_RADIUS - 2 &&
        x <= RAID_ISLAND_X[i + 1] - RAID_ISLAND_RADIUS + 2 &&
        Math.abs(z - RAID_ISLAND_Z) <= 5.2
      ) {
        h = Math.max(h, 2.4);
      }
    }
  }

  // 6. Đỉnh Đền Cổ Thần (Temple of Time) trên bầu trời (0, 48, -1020)
  const dTemple = Math.hypot(x - TEMPLE_POS.x, z - TEMPLE_POS.z);
  if (dTemple <= TEMPLE_POS.radius) {
    h = Math.max(h, TEMPLE_POS.y);
    if (Math.hypot(x - TEMPLE_POS.x, z - TEMPLE_POS.bossSpawnZ) <= 34) {
      h = Math.max(h, TEMPLE_POS.y + 1.4);
    }
  }

  // 7. 10 Hòn Đảo Sea 1 Cổ Điển + Đảo Hoang Bị Lãng Quên
  // 7A. Đảo Khởi Đầu (340, 120) + West Dock (296, 120)
  const dStarter = Math.hypot(x - 340, z - 120);
  if (dStarter < 46) h = Math.max(h, 2.2);
  if (dStarter < 36) h = Math.max(h, 3.2);
  if (Math.abs(z - 120) < 4.4 && x >= 272 && x <= 298) h = Math.max(h, 1.75);

  // 7B. Rừng Rậm Jungle (520, -40) + West Dock (468, -40) + Secret Underground Crypt (504, -12)
  const dJungle = Math.hypot(x - 520, z + 40);
  if (dJungle < 54) h = Math.max(h, 2.2);
  if (dJungle < 42) h = Math.max(h, 3.5);
  if (Math.abs(z + 40) < 4.4 && x >= 444 && x <= 472) h = Math.max(h, 1.75);
  if (Math.hypot(x - 504, z + 12) < 6.5) {
    h = 1.6; // Sunken open-air crypt chamber for CDK Master Oden
  } else if (Math.abs(x - 504) < 3.2 && z >= -23 && z <= -16) {
    const tCrypt = Math.min(1, Math.max(0, (z + 23) / 7));
    h = 3.5 - tCrypt * (3.5 - 1.6);
  }

  // 7C. Làng Hải Tặc (-360, 110) + East Dock (-308, 110)
  const dPirate = Math.hypot(x + 360, z - 110);
  if (dPirate < 54) h = Math.max(h, 2.2);
  if (dPirate < 42) h = Math.max(h, 3.4);
  if (Math.abs(z - 110) < 4.4 && x >= -312 && x <= -284) h = Math.max(h, 1.75);

  // 7D. Sa Mạc (640, 320) + West Dock (584, 320)
  const dDesert = Math.hypot(x - 640, z - 320);
  if (dDesert < 58) h = Math.max(h, 2.2);
  if (dDesert < 44) h = Math.max(h, 3.5);
  if (Math.abs(z - 320) < 4.4 && x >= 560 && x <= 588) h = Math.max(h, 1.75);

  // 7E. Làng Tuyết (-620, -260) + East Dock (-566, -260) + Deep Ice Cave (-642, -288)
  const dFrozen = Math.hypot(x + 620, z + 260);
  if (dFrozen < 56) h = Math.max(h, 2.3);
  if (dFrozen < 44) h = Math.max(h, 3.8);
  if (Math.abs(z + 260) < 4.4 && x >= -570 && x <= -542) h = Math.max(h, 1.75);

  // 7F. Pháo Đài Hải Quân (-560, 420) + East Dock (-500, 420)
  const dMarine = Math.hypot(x + 560, z - 420);
  if (dMarine < 62) h = Math.max(h, 2.5);
  if (dMarine < 48) h = Math.max(h, 4.0);
  if (Math.abs(z - 420) < 4.4 && x >= -504 && x <= -476) h = Math.max(h, 1.75);

  // 7G. Đảo Trên Trời Skylands (540, -540) — Mây bồng bềnh y=26 + Đỉnh cao nhất TTK (516, -564, y=38)
  const dSky = Math.hypot(x - 540, z + 540);
  if (dSky < 52) h = Math.max(h, 26.0);
  if (Math.hypot(x - 554, z + 554) < 20) h = Math.max(h, 27.6);
  if (Math.hypot(x - 516, z + 564) < 8.5) h = Math.max(h, 38.0);
  // Golden stair from plateau (528, -552) to summit (516, -564)
  {
    const sx = 528 - x;
    const sz = -552 - z;
    const along = 0.7071 * sx + 0.7071 * sz;
    const perp = 0.7071 * sx - 0.7071 * sz;
    if (along >= 0 && along <= 17 && Math.abs(perp) < 3.6) {
      const tSum = Math.min(1, Math.max(0, along / 17));
      h = Math.max(h, 26.0 + tSum * (38.0 - 26.0));
    }
  }
  const rotSx = -0.7071 * (x - 492) + 0.7071 * (z + 492);
  const perpSx = 0.7071 * (x - 492) + 0.7071 * (z + 492);
  if (rotSx >= -2 && rotSx <= 24 && Math.abs(perpSx) < 4.4) h = Math.max(h, 1.75);
  // Sloped cloud stairway leading from dock (492, -492) inward to plateau (518, -518)
  const inSkyProj = 0.7071 * (x - 492) - 0.7071 * (z + 492);
  if (inSkyProj >= 0 && inSkyProj <= 39 && Math.abs(perpSx) < 5.6) {
    const tRamp = Math.min(1, Math.max(0, inSkyProj / 36.8));
    h = Math.max(h, 1.75 + tRamp * (26.0 - 1.75));
  }

  // 7H. Nhà Tù Impel Down (280, 620) + Tower Top (280, 650, y=28) + Rear Graveyard (280, 676)
  const dPrison = Math.hypot(x - 280, z - 620);
  if (dPrison < 62) h = Math.max(h, 2.4);
  if (dPrison < 48) h = Math.max(h, 3.6);
  if (Math.abs(x - 280) < 4.4 && z >= 536 && z <= 564) h = Math.max(h, 1.75);
  // Highest tower roof for Sanguine Art (280, 650) + ramp along west edge of keep (x = 266..271, z = 626..646)
  if (Math.hypot(x - 280, z - 650) < 7.5) h = Math.max(h, 28.0);
  if (x >= 264 && x <= 273 && z >= 626 && z <= 650) {
    const tTw = Math.min(1, Math.max(0, (z - 626) / 22));
    h = Math.max(h, 3.6 + tTw * (28.0 - 3.6));
  }
  // Rear graveyard peninsula + stone bridge (280, 660..692)
  if (Math.abs(x - 280) < 4.5 && z >= 656 && z <= 670) h = Math.max(h, 3.6);
  if (Math.hypot(x - 280, z - 676) < 16.5) h = Math.max(h, 3.6);

  // 7I. Đấu Trường La Mã (-260, 620) + North Dock (-260, 564)
  const dColo = Math.hypot(x + 260, z - 620);
  if (dColo < 58) h = Math.max(h, 2.4);
  if (dColo < 44) h = Math.max(h, 3.6);
  if (Math.abs(x + 260) < 4.4 && z >= 540 && z <= 568) h = Math.max(h, 1.75);

  // 7J. Thành Phố Đài Phun Nước (740, -180) + West Dock (680, -180)
  const dFountain = Math.hypot(x - 740, z + 180);
  if (dFountain < 62) h = Math.max(h, 2.4);
  if (dFountain < 48) h = Math.max(h, 3.8);
  if (Math.abs(z + 180) < 4.4 && x >= 656 && x <= 684) h = Math.max(h, 1.75);

  // 7K. Đảo Hoang Bị Lãng Quên (-980, 880) + Dock (-940, 842)
  const dForgotten = Math.hypot(x - FORGOTTEN_ISLAND_POS.x, z - FORGOTTEN_ISLAND_POS.z);
  if (dForgotten < 54) h = Math.max(h, 2.0);
  if (dForgotten < 44) h = Math.max(h, FORGOTTEN_ISLAND_POS.y);
  const rotFx = 0.7071 * (x - -940) - 0.7071 * (z - 842);
  const perpFx = 0.7071 * (x - -940) + 0.7071 * (z - 842);
  if (rotFx >= -2 && rotFx <= 24 && Math.abs(perpFx) < 4.2) h = Math.max(h, 1.75);

  return h;
}

export const FORGOTTEN_ISLAND_POS = {
  x: -980,
  y: 2.4,
  z: 880,
  radius: 54,
};

export const TEMPLE_POS = {
  x: 0,
  y: 48,
  z: -1020,
  radius: 96,
  playerSpawnZ: -956,
  returnPortalZ: -934,
  bossSpawnZ: -1072,
};

export const TEMPLE_PORTAL_CENTRAL = {
  x: 0,
  y: 3.4,
  z: 2,
};

export const V4_UNLOCK_BELI = 50_000_000;
export const V4_UNLOCK_FRAGMENTS = 50_000;
export const TITAN_BOSS_MAX_HP = 10_500_000;
export const TITAN_REWARD_BELI = 2_000_000;
export const TITAN_REWARD_FRAGMENTS = 10_000;

export const V4_RACE_META: Record<
  import('../types/game').RaceId,
  { title: string; badge: string; color: string; hex: number; summary: string; details: string[] }
> = {
  ghoul: {
    title: 'Ghoul V4 · Domain Expansion',
    badge: 'Bành Trướng Lãnh Địa',
    color: '#fb7185',
    hex: 0xef4444,
    summary: 'Sừng quỷ đen-đỏ, Lãnh Địa Tối & đàn quạ 3D xoay quanh người.',
    details: [
      'Hút máu 35% trên mọi đòn đánh & kỹ năng',
      'Giảm 60% thời gian hồi chiêu kỹ năng',
      'Kẻ địch trong Lãnh Địa bị chậm 40%, đốt máu liên tục & khóa hồi máu',
    ],
  },
  angel: {
    title: 'Angel V4 · King\'s Rule',
    badge: '6 Cánh Thần Hoàng Kim',
    color: '#fde047',
    hex: 0xfacc15,
    summary: '6 cánh trắng-vàng khổng lồ, vòng hào quang & vùng ánh sáng thần thánh.',
    details: [
      'Kẻ địch bước vào hào quang bị QUỲ GỐI ĐẦU HÀNG & mất máu liên tục/s',
      'Bay tự do trên không (Space lên, Ctrl xuống)',
      'Hồi phục 10% Máu & 10% Energy mỗi giây',
    ],
  },
  shark: {
    title: 'Shark V4 · Leviathan Armor',
    badge: 'Giáp Nước Leviathan',
    color: '#22d3ee',
    hex: 0x06b6d4,
    summary: 'Giáp vây Leviathan xanh ngọc, dòng nước xoáy & quả cầu bảo hộ.',
    details: [
      'Thanh Giáp Nước riêng biệt hấp thụ 85% sát thương (nạp lại khi đánh trúng địch)',
      'Đòn đánh tạo Xoáy Nước làm chậm 50% kẻ địch',
      '+25% sát thương chuẩn xuyên giáp',
    ],
  },
  mink: {
    title: 'Mink V4 · Lightning Speed',
    badge: 'Tốc Độ Ánh Sáng & Lốc Sét',
    color: '#67e8f9',
    hex: 0x38bdf8,
    summary: 'Tai thỏ điện quang & cơn bão sét trắng-xanh quanh thân.',
    details: [
      '+250% tốc độ di chuyển & lướt nhanh',
      'Mỗi lần Dash [Q] hoặc Nhảy [Space] để lại Lốc Xoáy Sét 3D tại chỗ',
      'Lốc Sét làm choáng & giật sét liên hoàn kẻ địch xung quanh',
    ],
  },
  cyborg: {
    title: 'Cyborg V4 · Aftershock',
    badge: 'Pháo Plasma & Sóng Âm EMP',
    color: '#e879f9',
    hex: 0xd946ef,
    summary: 'Giáp cơ khí công nghệ tím-hồng & 2 Pháo Plasma tự xoay trên lưng.',
    details: [
      'Mọi đòn M1 & kỹ năng tạo vụ nổ Sóng Âm EMP tím lan tỏa diện rộng',
      '2 Pháo Plasma trên lưng tự động bắn tia laser vào Boss/quái gần',
      'Chuyển hóa 30% sát thương nhận vào thành Energy',
    ],
  },
};

export const KRAKEN_WHIRLPOOL_POS = { x: -245, z: 220 } as const;
export const SEA_BEAST_MAX_HP = 1_575_000;
export const KRAKEN_BOSS_MAX_HP = 150_000_000;
export const KRAKEN_REWARD_BELI = 500_000_000;
export const KRAKEN_REWARD_FRAGMENTS = 250_000;
export const KRAKEN_REWARD_LEVELS = 500;

