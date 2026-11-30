/** 홈 관람 유형 샘플 목록 (STEP 5t) */

import type { MoodId } from "@/lib/leaflet/emotions";
import { EMOTIONS } from "@/lib/leaflet/emotions";
import { type TypeName } from "@/lib/leaflet/typeTable";

/** 표 순서: 밝은→감각적인→경이로운→사색적인→강렬한→다정한 × 몰입가→탐험가→수집가 */
const HOME_TYPE_SAMPLES = [
  "밝은 몰입가",
  "설렘 탐험가",
  "행복 수집가",
  "감각 몰입가",
  "미감 탐험가",
  "컬러 수집가",
  "경이 몰입가",
  "호기심 탐험가",
  "영감 수집가",
  "여운 몰입가",
  "사유 탐험가",
  "감정 수집가",
  "강렬 몰입가",
  "경계 탐험가",
  "인상 수집가",
  "공감 몰입가",
  "이야기 탐험가",
  "마음 수집가",
] as const satisfies readonly TypeName[];

type HomeSampleName = (typeof HOME_TYPE_SAMPLES)[number];

const TYPE_MOOD: Readonly<Record<HomeSampleName, MoodId>> = {
  "밝은 몰입가": "bright",
  "설렘 탐험가": "bright",
  "행복 수집가": "bright",
  "감각 몰입가": "sensory",
  "미감 탐험가": "sensory",
  "컬러 수집가": "sensory",
  "경이 몰입가": "wonder",
  "호기심 탐험가": "wonder",
  "영감 수집가": "wonder",
  "여운 몰입가": "reflective",
  "사유 탐험가": "reflective",
  "감정 수집가": "reflective",
  "강렬 몰입가": "intense",
  "경계 탐험가": "intense",
  "인상 수집가": "intense",
  "공감 몰입가": "tender",
  "이야기 탐험가": "tender",
  "마음 수집가": "tender",
};

export function homeTypeSamples(): TypeName[] {
  return [...HOME_TYPE_SAMPLES];
}

/** 대체 카드용: 유형 무드의 표 순서 첫 감정 displayColor */
export function typeSampleFallbackColor(typeName: TypeName): string {
  const moodId = TYPE_MOOD[typeName as HomeSampleName];
  if (!moodId) return "#2C1E5E";
  const first = EMOTIONS.find((e) => e.moodId === moodId);
  return first?.displayColor ?? "#2C1E5E";
}
