import type { LeafletLocale } from "@/lib/i18n/locale";
import type { EmotionId } from "@/lib/leaflet/emotions";
import { EMOTIONS } from "@/lib/leaflet/emotions";
import type { TypeName } from "@/lib/leaflet/typeTable";
import { ONE_LINERS } from "@/lib/leaflet/typeTable";

type Msg = Record<LeafletLocale, string>;

function m(ko: string, en: string, zh: string, ja: string): Msg {
  return { ko, en, zh, ja };
}

/** UI 고정 사전 — 기계 번역 금지 */
export const UI = {
  enter: m("입장하기", "Enter", "入场", "入場する"),
  login: m("로그인", "Log in", "登录", "ログイン"),
  signup: m("회원가입", "Sign up", "注册", "会員登録"),
  myRecords: m("나의 기록", "My records", "我的记录", "わたしの記録"),
  recordsCount: m("기록 {n}점", "{n} works", "记录 {n} 件", "記録 {n} 点"),
  coverStats: m(
    "기록 {n}점 · {m}분",
    "{n} works · {m} min",
    "记录 {n} 件 · {m} 分钟",
    "記録 {n} 点 · {m} 分",
  ),
  noRecords: m("기록이 없습니다.", "No records yet.", "暂无记录。", "記録がありません。"),
  interestAdd: m("관심 작품", "Save interest", "关注作品", "気になる作品"),
  interestRemove: m("관심 해제", "Remove interest", "取消关注", "関心を解除"),
  inquireShort: m("작품 문의", "Inquire", "咨询作品", "作品を問い合わせ"),
  inquire: m("작품 문의하기", "Inquire about work", "咨询作品", "作品を問い合わせる"),
  noDescription: m("설명이 없습니다.", "No description.", "暂无说明。", "説明がありません。"),
  similarWork: m("나와 닮은 작품", "A work like mine", "与我相近的作品", "わたしに近い作品"),
  recommended: m("추천 작품", "Recommended", "推荐作品", "おすすめ作品"),
  myEmotions: m("나의 감성", "My feelings", "我的感受", "わたしの感性"),
  myColors: m("나의 색", "My colors", "我的色彩", "わたしの色"),
  nextViewing: m("다음 감상", "What's next", "接下来", "次の鑑賞"),
  newsReceive: m("다음 전시 소식 받기", "Get next show news", "接收下展资讯", "次の展示のお知らせ"),
  newsOn: m("소식 받는 중", "Subscribed", "已订阅", "受信中"),
  interestInquire: m("관심 작품 문의하기", "Inquire about interests", "咨询关注作品", "気になる作品を問い合わせる"),
  saveMyRoom: m("마이룸에 저장", "Save to My Room", "保存到我的房间", "マイルームに保存"),
  archive: m("기록함", "Archive", "收藏夹", "記録箱"),
  share: m("공유하기", "Share", "分享", "シェア"),
  shareTitle: m("공유하기", "Share", "分享", "シェア"),
  yourViewingType: m(
    "당신의 관람 유형은?",
    "Your viewing type?",
    "你的观展类型是？",
    "あなたの鑑賞タイプは？",
  ),
  colorsIGathered: m(
    "내가 담은 전시의 색",
    "Colors I gathered here",
    "我留下的展览色彩",
    "わたしが残した展示の色",
  ),
  shareFormatCollage: m("콜라주", "Collage", "拼贴", "コラージュ"),
  shareFormatFeatured: m("대표 사진", "Featured photo", "代表照片", "代表写真"),
  shareFormatPoster: m("색과 포스터", "Colors and poster", "色彩与海报", "色とポスター"),
  saveImage: m("이미지 저장", "Save image", "保存图片", "画像を保存"),
  shareIcon: m("공유", "Share", "分享", "共有"),
  cumulative: m("나의 누적 · 전시 {n}곳", "My history · {n} shows", "累计 · {n} 场展览", "これまでの展示 · {n} か所"),
  topEmotions: m("Top 감성", "Top feelings", "热门感受", "Top 感性"),
  topColors: m("Top 색", "Top colors", "热门色彩", "Top 色"),
  artworkDetail: m("작품 상세 보기", "View artwork", "查看作品", "作品詳細を見る"),
  inquiryTitle: m("작품 문의", "Artwork inquiry", "作品咨询", "作品の問い合わせ"),
  inquiryName: m("이름", "Name", "姓名", "お名前"),
  inquiryContact: m("연락 수단", "Contact method", "联系方式", "連絡手段"),
  inquiryEmail: m("이메일", "Email", "邮箱", "メール"),
  inquiryPhone: m("연락처", "Phone", "电话", "電話"),
  inquiryWorks: m("문의 작품", "Works", "咨询作品", "問い合わせ作品"),
  inquiryInterests: m("관심 작품", "Interests", "关注作品", "気になる作品"),
  inquiryNone: m("없음", "None", "无", "なし"),
  inquiryMessage: m("문의 내용", "Message", "留言", "内容"),
  inquiryConsentContact: m(
    "문의 답변을 위한 연락에 동의합니다",
    "I agree to be contacted about this inquiry",
    "同意就咨询事项与我联系",
    "お問い合わせへの回答のための連絡に同意します",
  ),
  inquiryConsentNews: m(
    "전시 소식을 받겠습니다",
    "I'd like exhibition news",
    "希望接收展览资讯",
    "展示のお知らせを受け取ります",
  ),
  inquirySend: m("보내기", "Send", "发送", "送信"),
  inquiryClose: m("닫기", "Close", "关闭", "閉じる"),
  inquiryDone: m("문의가 접수되었습니다.", "Inquiry submitted.", "已提交咨询。", "お問い合わせを受け付けました。"),
  inquiryConfirm: m("확인", "OK", "确认", "確認"),
  errName: m("이름을 입력해 주세요.", "Enter your name.", "请输入姓名。", "お名前を入力してください。"),
  errMethod: m("연락 수단을 골라 주세요.", "Choose a contact method.", "请选择联系方式。", "連絡手段を選んでください。"),
  errEmail: m("이메일을 입력해 주세요.", "Enter your email.", "请输入邮箱。", "メールを入力してください。"),
  errPhone: m("연락처를 입력해 주세요.", "Enter your phone number.", "请输入电话。", "電話番号を入力してください。"),
  errConsent: m(
    "문의 답변을 위한 연락에 동의해 주세요.",
    "Please agree to be contacted.",
    "请同意就咨询事项与您联系。",
    "お問い合わせへの回答のための連絡に同意してください。",
  ),
  howDidItFeel: m("어떤 느낌이었나요?", "How did it feel?", "感觉如何？", "どんな感じでしたか？"),
  pickOne: m("하나만 눌러 주세요", "Tap just one", "请只选一个", "ひとつだけ選んでください"),
  pullForDescription: m(
    "위로 올려 작품 설명 보기",
    "Swipe up for description",
    "上滑查看作品说明",
    "上にスワイプして作品説明",
  ),
  continueCapture: m("계속 촬영하기", "Keep capturing", "继续拍摄", "撮影を続ける"),
  consentLead: m(
    "촬영한 사진과 관람 순서는 리플릿을 만드는 데 쓰입니다. 동의하면 이어서 촬영할 수 있고, 거부하면 전시 소개로 돌아갑니다.",
    "Photos and visit order help make your leaflet. Agree to continue, or decline to return.",
    "拍摄的照片与参观顺序用于制作手册。同意后可继续拍摄，拒绝则返回展览介绍。",
    "撮影した写真と鑑賞順はリーフレット作成に使います。同意すると撮影へ、拒否すると展示紹介へ戻ります。",
  ),
  agree: m("동의하고 계속", "Agree and continue", "同意并继续", "同意して続ける"),
  decline: m("동의하지 않음", "Decline", "不同意", "同意しない"),
  guideTitle: m(
    "오늘의 관람이 카드가 돼요",
    "Today's visit becomes a card",
    "今天的观展会变成卡片",
    "今日の鑑賞がカードになります",
  ),
  guideStart: m("촬영하기", "Start capture", "开始拍摄", "撮影する"),
  guideLead: m(
    "작품을 화면 가운데 두고 한 장씩 찍어요. 사진은 이 기기에만 남아요.",
    "Center each work and take one photo at a time. Photos stay on this device.",
    "将作品放在画面中央，逐张拍摄。照片只保存在本机。",
    "作品を画面の中央に置いて一枚ずつ撮ります。写真はこの端末にだけ残ります。",
  ),
  guideSample: m(
    "관람을 마치면 받을 수 있어요",
    "You can get a card like this after your visit.",
    "参观结束后可以拿到这样的卡片",
    "鑑賞を終えると、このようなカードを受け取れます",
  ),
  guideHideWeek: m(
    "1주일 동안 보지 않기",
    "Don't show for a week",
    "一周内不再显示",
    "1週間表示しない",
  ),
  consentTitle: m("관람 기록 안내", "Visit recording", "参观记录说明", "鑑賞記録のご案内"),
  otherArtwork: m("다른 작품이에요", "Wrong artwork", "不是这件作品", "別の作品です"),
  decorate: m("꾸미기", "Decorate", "装饰", "飾る"),
  times: m("{n}회", "{n}×", "{n} 次", "{n} 回"),
  noLeafletResult: m(
    "리플릿 결과가 없습니다.",
    "No leaflet result.",
    "暂无手册结果。",
    "リーフレット結果がありません。",
  ),
} as const;

export type UiKey = keyof typeof UI;

export function t(locale: LeafletLocale, key: UiKey, vars?: Record<string, string | number>) {
  let s = UI[key][locale] ?? UI[key].ko;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.replace(`{${k}}`, String(v));
    }
  }
  return s;
}

const EMOTION_I18N: Record<EmotionId, Msg> = {
  happiness: m("행복", "Happiness", "幸福", "幸福"),
  joy: m("기쁨", "Joy", "喜悦", "喜び"),
  love: m("사랑", "Love", "爱", "愛"),
  sophistication: m("세련됨", "Sophistication", "雅致", "洗練"),
  sensuous: m("감각적", "Sensuous", "感官", "感覚的"),
  curiosity: m("호기심", "Curiosity", "好奇", "好奇心"),
  awe: m("경외심", "Awe", "敬畏", "畏敬"),
  sadness: m("슬픔", "Sadness", "悲伤", "悲しみ"),
  worry: m("걱정", "Worry", "担忧", "心配"),
  confusion: m("혼란", "Confusion", "困惑", "混乱"),
  fear: m("두려움", "Fear", "恐惧", "恐れ"),
  hatred: m("혐오", "Hatred", "厌恶", "嫌悪"),
  anger: m("분노", "Anger", "愤怒", "怒り"),
  greed: m("탐욕", "Greed", "贪欲", "貪欲"),
  compassion: m("연민", "Compassion", "怜悯", "慈悲"),
};

export function emotionLabel(locale: LeafletLocale, id: EmotionId) {
  return EMOTION_I18N[id]?.[locale] ?? EMOTIONS.find((e) => e.id === id)?.nameKo ?? id;
}

const TYPE_I18N: Record<TypeName, Msg> = Object.fromEntries(
  (Object.keys(ONE_LINERS) as TypeName[]).map((name) => {
    const enMap: Partial<Record<TypeName, string>> = {
      "밝은 몰입가": "Bright Immersive",
      "설렘 탐험가": "Thrilled Explorer",
      "행복 수집가": "Happy Collector",
      "감각 몰입가": "Sensory Immersive",
      "미감 탐험가": "Aesthetic Explorer",
      "컬러 수집가": "Color Collector",
      "경이 몰입가": "Wonder Immersive",
      "호기심 탐험가": "Curious Explorer",
      "영감 수집가": "Inspired Collector",
      "여운 몰입가": "Lingering Immersive",
      "사유 탐험가": "Reflective Explorer",
      "감정 수집가": "Emotion Collector",
      "강렬 몰입가": "Intense Immersive",
      "경계 탐험가": "Edge Explorer",
      "인상 수집가": "Impression Collector",
      "공감 몰입가": "Empathic Immersive",
      "이야기 탐험가": "Story Explorer",
      "마음 수집가": "Heart Collector",
      "오늘의 산책자": "Today's Walker",
    };
    const zhMap: Partial<Record<TypeName, string>> = {
      "밝은 몰입가": "明亮沉浸者",
      "설렘 탐험가": "心动探索者",
      "행복 수집가": "幸福收集者",
      "감각 몰입가": "感官沉浸者",
      "미감 탐험가": "美感探索者",
      "컬러 수집가": "色彩收集者",
      "경이 몰입가": "惊叹沉浸者",
      "호기심 탐험가": "好奇探索者",
      "영감 수집가": "灵感收集者",
      "여운 몰입가": "余韵沉浸者",
      "사유 탐험가": "思索探索者",
      "감정 수집가": "情感收集者",
      "강렬 몰입가": "强烈沉浸者",
      "경계 탐험가": "边界探索者",
      "인상 수집가": "印象收集者",
      "공감 몰입가": "共鸣沉浸者",
      "이야기 탐험가": "故事探索者",
      "마음 수집가": "心意收集者",
      "오늘의 산책자": "今日漫步者",
    };
    const jaMap: Partial<Record<TypeName, string>> = {
      "밝은 몰입가": "明るい没入者",
      "설렘 탐험가": "ときめき探検家",
      "행복 수집가": "しあわせ収集家",
      "감각 몰입가": "感覚の没入者",
      "미감 탐험가": "美意識の探検家",
      "컬러 수집가": "色彩収集家",
      "경이 몰입가": "驚異の没入者",
      "호기심 탐험가": "好奇心の探検家",
      "영감 수집가": "インスピレーション収集家",
      "여운 몰입가": "余韻の没入者",
      "사유 탐험가": "思索の探検家",
      "감정 수집가": "感情収集家",
      "강렬 몰입가": "強烈な没入者",
      "경계 탐험가": "境界の探検家",
      "인상 수집가": "印象収集家",
      "공감 몰입가": "共感の没入者",
      "이야기 탐험가": "物語の探検家",
      "마음 수집가": "こころ収集家",
      "오늘의 산책자": "今日の散歩者",
    };
    return [
      name,
      m(name, enMap[name] ?? name, zhMap[name] ?? name, jaMap[name] ?? name),
    ];
  }),
) as Record<TypeName, Msg>;

const ONE_LINER_I18N: Record<TypeName, Msg> = Object.fromEntries(
  (Object.keys(ONE_LINERS) as TypeName[]).map((name) => {
    const ko = ONE_LINERS[name];
    // Keep readable short lines; non-ko use English paraphrase stubs keyed by type
    const en =
      {
        "밝은 몰입가": "You lingered warmly before works you loved.",
        "설렘 탐험가": "Your steps felt light, curious for the next work.",
        "행복 수집가": "You gathered moments that brightened you.",
        "감각 몰입가": "You looked long at color, texture, and detail.",
        "미감 탐험가": "You hunted beauty across the galleries.",
        "컬러 수집가": "You collected every color that caught your eye.",
        "경이 몰입가": "You stood still before works that overwhelmed you.",
        "호기심 탐험가": "Curiosity led you through every corner.",
        "영감 수집가": "You stacked works that sparked new thoughts.",
        "여운 몰입가": "The aftertaste of works stayed with you.",
        "사유 탐험가": "You walked slowly, linking thoughts between works.",
        "감정 수집가": "You left an honest feeling for each work.",
        "강렬 몰입가": "You faced intense works without looking away.",
        "경계 탐험가": "You approached unfamiliar works first.",
        "인상 수집가": "You kept the scenes that moved you.",
        "공감 몰입가": "You listened long to someone in the work.",
        "이야기 탐험가": "You followed hidden stories through the show.",
        "마음 수집가": "You gathered quiet pieces of heart.",
        "오늘의 산책자": "Today you simply walked through the show.",
      }[name] ?? ko;
    return [name, m(ko, en, en, en)];
  }),
) as Record<TypeName, Msg>;

export function typeNameLabel(locale: LeafletLocale, typeName: string) {
  const row = TYPE_I18N[typeName as TypeName];
  return row?.[locale] ?? typeName;
}

export function oneLinerLabel(locale: LeafletLocale, typeName: string) {
  const row = ONE_LINER_I18N[typeName as TypeName];
  return row?.[locale] ?? ONE_LINERS[typeName as TypeName] ?? typeName;
}

/** 고정된 닮은 이유 문장 — 원문이 사전에 있으면 번역 */
const REASON_I18N: Record<string, Msg> = {
  "오늘의 기록과 가장 닮은 작품이에요.": m(
    "오늘의 기록과 가장 닮은 작품이에요.",
    "This work is closest to today's records.",
    "这是与今日记录最相近的作品。",
    "今日の記録にもっとも近い作品です。",
  ),
  "오늘 기록한 작품이에요.": m(
    "오늘 기록한 작품이에요.",
    "You recorded this work today.",
    "这是你今天记录的作品。",
    "今日記録した作品です。",
  ),
  "가장 오래 머문 작품이에요.": m(
    "가장 오래 머문 작품이에요.",
    "You spent the longest time here.",
    "你在这件作品前停留最久。",
    "いちばん長く見た作品です。",
  ),
};

export function similarReasonLabel(locale: LeafletLocale, reason: string) {
  return REASON_I18N[reason]?.[locale] ?? reason;
}
