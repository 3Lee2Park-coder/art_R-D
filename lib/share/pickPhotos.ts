/**
 * 콜라주용 기록 사진 선택.
 * 4장 이상이면 4장만. myPhotoUrl이 기록 집합에 있으면 반드시 포함.
 */

export function pickCollagePhotos(
  recordUrls: string[],
  myPhotoUrl?: string | null,
  limit = 4,
): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const u of recordUrls) {
    const url = u.trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    unique.push(url);
  }
  if (unique.length === 0) return [];
  if (unique.length <= limit) return unique;

  const my = myPhotoUrl?.trim() || null;
  const picked: string[] = [];
  if (my && seen.has(my)) {
    picked.push(my);
  }

  // 나머지는 최신(배열 끝) 우선 — 촬영 순이 앞→뒤라면 reverse
  const rest = [...unique].reverse().filter((u) => u !== my);
  for (const u of rest) {
    if (picked.length >= limit) break;
    picked.push(u);
  }
  return picked.slice(0, limit);
}
