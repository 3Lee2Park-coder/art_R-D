import type { LeafletLocale } from "@/lib/i18n/locale";
import type { LeafletResult } from "@/lib/leaflet/buildLeafletResult";
import type { VisitRecord } from "@/lib/leaflet/dwell";

export type Role =
  | "visitor-guest"
  | "visitor-member"
  | "gallery-contracted"
  | "gallery-uncontracted"
  | "gallery-ended"
  | "operator";

export type Mode = "light" | "dark" | "utility";

export type ExhibitionStatus = "contracted" | "uncontracted" | "unregistered";

export type Exhibition = {
  id: string;
  title: string;
  galleryId: string | null;
  status: ExhibitionStatus;
  venue: string;
  startDate: string;
  endDate: string;
  posterUrl: string;
  description: string | null;
  leafletEnabled: boolean;
  published: boolean;
  approvalState: "none" | "pending" | "approved";
  /** 종료 확정 방식이 정해지기 전, 데이터에 직접 둔다. */
  ended: boolean;
  /** 배치도 이미지. 없으면 맵 상단 블록 숨김 */
  floorPlanUrl: string | null;
  /**
   * 리플릿 테마 색 이름(65색). null이면 fixture defaultThemeColor.
   * 런타임 선택은 KEYS.exhibitionThemeColor가 우선 (CL-009).
   */
  themeColorName: string | null;
};

export type Artwork = {
  id: string;
  title: string;
  artistId: string;
  exhibitionId: string | null;
  zone: string | null;
  imageUrl: string;
  description: string | null;
  priceKrw: number | null;
  forSale: boolean;
  likeCount: number;
  /** 가로 크기(cm). 없으면 null */
  widthCm: number | null;
};

export type Artist = {
  id: string;
  name: string;
  bio: string | null;
  imageUrl: string | null;
};

export type Gallery = {
  id: string;
  name: string;
  region: string;
  initial: string;
  contractState: "contracted" | "uncontracted" | "ended";
  /** ISO 날짜 또는 일시. 없으면 컷오프 없음 */
  contractStartAt: string | null;
  /** ISO 날짜 또는 일시. 종료 계약 아카이브 컷오프 (recordedAt ≤ 이 값) */
  contractEndAt: string | null;
  bio: string | null;
  address: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
};

/** 전시 목표 (5h). 시드에는 지어 넣지 않음. */
export type ExhibitionGoals = {
  exhibitionId: string;
  objectives: string[];
  targets: {
    records: number | null;
    interests: number | null;
    inquiries: number | null;
  };
};

/** 전시 구역 (5h / 5i). Artwork.zone은 name과 동일 문자열. */
export type ExhibitionZone = {
  exhibitionId: string;
  zoneId: string;
  name: string;
  wallLengthM: number | null;
};

export type LeafletPhoto = {
  id: string;
  url: string;
  capturedAt?: string;
  source: "camera" | "upload";
  recognizedArtworkId: string | null;
};

export type LeafletNotes = {
  onePickArtworkId?: string;
  reasonChips?: string[];
  comment?: string;
};

export type Leaflet = {
  id: string;
  kind: "visit" | "record";
  exhibitionId: string | null;
  unregisteredTitle?: string;
  unregisteredVenue?: string;
  unregisteredStart?: string;
  unregisteredEnd?: string;
  visitDate: string;
  themeId: string | null;
  photos: LeafletPhoto[];
  notes?: LeafletNotes;
  comment?: string;
  recommendationArtworkIds: string[];
  inArchive?: boolean;
  /** 관람 기록 (카드 2) */
  records?: VisitRecord[];
  /** STEP1 계산 결과 (카드는 이 값만 그린다) */
  result?: LeafletResult;
  /** 65색 이름 (LEAFLET_SPEC 7-3) */
  themeColor?: string;
  myPhotoUrl?: string;
  /** 관람 UI·콘텐츠 로케일. 번역문 본문은 저장하지 않는다 [5p] */
  locale?: LeafletLocale;
};

export type Report = {
  id: string;
  exhibitionId: string;
  galleryId: string;
  zones: { zone: string; interest: string }[];
  artworks: { artworkId: string; interest: string }[];
  dwell: { zone: string; estimate: string | null }[];
};

export type ErrorLog = {
  id: string;
  at: string;
  area: string;
  summary: string;
  status: string;
};

export type CaptureSession = {
  exhibitionId: string;
  photos: LeafletPhoto[];
  /** STEP3 관람 기록. photos는 화면 호환용 */
  records?: VisitRecord[];
  /** QR 입장 방문 키. 리플릿 ID 생성 전 익명 기록 묶음 */
  visitId?: string;
  /** 카메라 촬영 시도 횟수(연속 동일작 포함). mockRecognize 인덱스 */
  cameraIndex?: number;
};

export type DecorState = {
  wall: string;
};
