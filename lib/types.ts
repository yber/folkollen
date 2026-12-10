export interface Mare {
  id: string;
  name: string;
  breed: string;
  /** Betäckningsdatum, YYYY-MM-DD */
  coverDate: string;
  stallion: string;
  vetPhone: string;
  createdAt: number;
  /** Avbockade milstolpar, nyckel = Milestone.id */
  checklist?: Record<string, boolean>;
  /** Loggade observationer, äldst först */
  signs?: SignEntry[];
  /** Pågående/senaste fölning: tidpunkt (ms) per loggat steg */
  foaling?: Partial<Record<FoalingEventKey, number>>;
}

export type FoalingEventKey = "waterBroke" | "foalOut" | "foalStanding" | "foalNursing" | "placenta";

export interface SignInput {
  udderFull: boolean;
  waxPlugs: boolean;
  relaxedPelvis: boolean;
  /** Mjölk-pH, null om det inte mättes */
  milkPh: number | null;
}

export interface SignEntry extends SignInput {
  id: string;
  /** Tidsstämpel (ms sedan epoch) */
  at: number;
}

export type MareInput = Omit<Mare, "id" | "createdAt" | "checklist" | "signs" | "foaling">;
