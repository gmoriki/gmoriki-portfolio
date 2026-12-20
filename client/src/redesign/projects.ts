export type SlideSpecimenFrame = {
  id: string;
  page: string;
  label: string;
  alt: string;
};

export type ProjectItem = {
  id: string;
  category: "tool" | "slides";
  name: string;
  description: string;
  role: string;
  year: string;
  mark?: string;
  image: string;
  width: number;
  height: number;
  mobile: { image: string; width: number; height: number } | null;
  alt: string;
  href: string;
  action: string;
  embed?: string;
  slides?: SlideSpecimenFrame[];
  defaultSlideIndex?: number;
};

export const projects: ProjectItem[] = [
  {
    id: "aramashi",
    category: "tool",
    name: "あらまし",
    description:
      "文部科学省や国会などに散らばる高等教育政策を時系列で整理し、人とAI（MCP）の両方から引ける公開ツール。",
    role: "企画・開発・継続公開",
    year: "2026",
    mark: "/redesign/marks/aramashi-mark.svg",
    image: "/redesign/captures/aramashi.webp",
    width: 2880,
    height: 1960,
    mobile: {
      image: "/redesign/captures/aramashi-mobile.webp",
      width: 1260,
      height: 1020,
    },
    alt: "あらましで高等教育政策に関わる会議の動きをテーマ別・時系列で確認する画面",
    href: "https://aramashi.app/",
    action: "ツールを使う",
  },
  {
    id: "governance",
    category: "slides",
    name: "生成AIと共存する時代の大学ガバナンス",
    description:
      "龍谷大学の執行部・管理職・専任事務職員向けセミナーの公開Webスライド。操作権限と情報機密度による線引き、循環型のルール運用、人の判断力を育てる経営設計を扱う。",
    role: "講演・スライド制作",
    year: "2026",
    image: "/redesign/captures/ryukoku-01.webp",
    width: 3600,
    height: 2025,
    mobile: null,
    alt: "龍谷大学BD研修 執行部マネジメントセミナー公開スライド表紙「生成AIと共存する時代の大学ガバナンス」",
    href: "https://sites.gmoriki.com/20261214_ryukoku/",
    action: "Webスライドを開く",
    embed: "/redesign/embeds/ryukoku-specimen.html",
    defaultSlideIndex: 0,
    slides: [
      {
        id: "ryukoku-01",
        page: "01 / 44",
        label: "表紙",
        alt: "公開スライド表紙。生成AIと共存する時代の大学ガバナンス（2026年12月14日 龍谷大学 BD研修 執行部マネジメントセミナー）",
      },
      {
        id: "ryukoku-14",
        page: "14 / 44",
        label: "循環型のルール設計",
        alt: "作って終わる固定ルールと、原則とカタログを分離して更新し続ける循環型ルールデザインの対比図",
      },
      {
        id: "ryukoku-17",
        page: "17 / 44",
        label: "利用範囲の12区分",
        alt: "AI操作の4段階と情報の3区分を掛け合わせ、申請不要の許可ゾーン・条件付き承認・原則禁止を分けた12区分マトリクス",
      },
      {
        id: "ryukoku-28",
        page: "28 / 44",
        label: "判断の支点",
        alt: "AIという「てこ」を働かせる人間の基礎知識と実務経験の支点を示した図解スライド",
      },
    ],
  },
  {
    id: "hokudai-learning",
    category: "slides",
    name: "AIができることを人はなぜ学ぶのか",
    description:
      "北海道大学での公開講演スライドと図解サイト。AIに仕事を任せる時代に、専門性を育て、大学自身が協働の経験から学び続ける条件を考える。",
    role: "講演・スライド・サイト制作",
    year: "2026",
    image: "/redesign/captures/hokudai-12.webp",
    width: 3600,
    height: 2025,
    mobile: null,
    alt: "北海道大学公開講演スライドの一頁。読む・考える経験が省かれると判断の知識が育ちにくくなる「知識獲得のパラドクス」の図解",
    href: "https://hokudai-learning.sites.gmoriki.com",
    action: "講演サイトを見る",
    embed: "/redesign/embeds/hokudai-specimen.html",
    defaultSlideIndex: 1,
    slides: [
      {
        id: "hokudai-01",
        page: "01 / 44",
        label: "表紙",
        alt: "北海道大学公開講演スライド表紙。AIができることを人はなぜ学ぶのか ― 専門性を育て、AIと学び続ける大学へ",
      },
      {
        id: "hokudai-12",
        page: "12 / 44",
        label: "知識獲得のパラドクス",
        alt: "AIに仕事を任せるには知識が要り、その知識を得る過程もAIに任せられる構造を示した図解スライド",
      },
      {
        id: "hokudai-40",
        page: "40 / 44",
        label: "学習過程を見る評価",
        alt: "完成品だけではなく対話や改稿から比較・問い返し・考えの変化を見る評価設計の図解スライド",
      },
      {
        id: "hokudai-44",
        page: "44 / 44",
        label: "結び",
        alt: "AIと何を実現するかを自分たちで考え続けるために学ぶ、と結ぶ最終スライド",
      },
    ],
  },
  {
    id: "p4us",
    category: "tool",
    name: "P4Us",
    description:
      "大学の実務から、AIエージェントへの任せ方までを扱う公開ガイド。",
    role: "企画・開発・継続公開",
    year: "",
    image: "/redesign/captures/p4us.webp",
    width: 2880,
    height: 1960,
    mobile: {
      image: "/redesign/captures/p4us-mobile.webp",
      width: 1260,
      height: 1020,
    },
    alt: "P4Usの公開教材。AIエージェントに仕事を任せるときの目標とタスクの設計例",
    href: "https://promptforus.com/docs/intermediate/advanced-use/agent-task-design/",
    action: "ガイドを読む",
  },
];
