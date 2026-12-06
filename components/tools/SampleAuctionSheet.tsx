function Marker({ n, x, y }: { n: number; x: number; y: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={x} cy={y} r={13} fill="#b59a6e" stroke="#0d0c0b" strokeWidth={2} />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0d0c0b" fontFamily="Arial, sans-serif">
        {n}
      </text>
    </g>
  );
}

/**
 * A simplified sample auction sheet (drawn, not a real sheet) with numbered
 * markers. The numbers match the explanations next to it.
 */
export default function SampleAuctionSheet({ title }: { title: string }) {
  const box = { fill: "#fbf8f1", stroke: "#3b352c", strokeWidth: 1.2 };
  const label = { fill: "#5b5348", fontSize: 11, fontFamily: "'Noto Sans JP','Hiragino Sans','Yu Gothic',sans-serif" };
  const value = { fill: "#1c1a17", fontSize: 15, fontFamily: "Arial, sans-serif", fontWeight: 700 };
  const hand = { fill: "#2848a8", fontSize: 13, fontFamily: "'Comic Sans MS','Segoe Print',cursive" };

  return (
    <svg viewBox="0 0 640 470" role="img" aria-label={title} className="h-auto w-full rounded-2xl border border-line bg-[#efe9dc]">
      <rect x={10} y={10} width={620} height={450} rx={6} fill="#f6f1e6" stroke="#3b352c" />

      {/* 1 Lot number, 2 Year + model, 6 Chassis */}
      <rect x={24} y={24} width={120} height={50} {...box} />
      <text x={32} y={40} {...label}>出品番号</text>
      <text x={32} y={64} {...value}>40215</text>
      <rect x={144} y={24} width={110} height={50} {...box} />
      <text x={152} y={40} {...label}>年式</text>
      <text x={152} y={64} {...value}>R2 (2020)</text>
      <rect x={254} y={24} width={190} height={50} {...box} />
      <text x={262} y={40} {...label}>車名 / グレード</text>
      <text x={262} y={64} {...value}>VEZEL HYBRID Z</text>
      <rect x={444} y={24} width={172} height={50} {...box} />
      <text x={452} y={40} {...label}>車台番号</text>
      <text x={452} y={64} {...value}>RU3-1312345</text>

      {/* 3 Grade, 4 Interior / exterior, 5 Mileage */}
      <rect x={24} y={74} width={120} height={70} {...box} />
      <text x={32} y={90} {...label}>評価点</text>
      <text x={84} y={132} textAnchor="middle" fill="#b0261c" fontSize={34} fontWeight={700} fontFamily="Arial, sans-serif">4.5</text>
      <rect x={144} y={74} width={110} height={70} {...box} />
      <text x={152} y={90} {...label}>内装 / 外装</text>
      <text x={160} y={128} {...value} fontSize={24}>B / B</text>
      <rect x={254} y={74} width={190} height={70} {...box} />
      <text x={262} y={90} {...label}>走行 (km)</text>
      <text x={262} y={126} {...value} fontSize={22}>32,000</text>
      <rect x={444} y={74} width={172} height={70} {...box} />
      <text x={452} y={90} {...label}>色 / シフト</text>
      <text x={452} y={124} {...value}>WHITE / FA</text>

      {/* 7 Inspector comments */}
      <rect x={24} y={144} width={300} height={300} {...box} />
      <text x={32} y={162} {...label}>検査員報告</text>
      <text x={36} y={196} {...hand}>・ナビ・バックカメラ</text>
      <text x={36} y={224} {...hand}>・左リアドア 小キズ</text>
      <text x={36} y={252} {...hand}>・フロントガラス 飛石</text>
      <text x={36} y={280} {...hand}>・禁煙車</text>
      <text x={36} y={308} {...hand}>・記録簿あり</text>
      <line x1={36} y1={336} x2={300} y2={336} stroke="#d8d0bf" />
      <line x1={36} y1={364} x2={300} y2={364} stroke="#d8d0bf" />
      <line x1={36} y1={392} x2={300} y2={392} stroke="#d8d0bf" />

      {/* 8 Damage diagram (car seen from above) */}
      <rect x={324} y={144} width={292} height={300} {...box} />
      <text x={332} y={162} {...label}>展開図</text>
      <g fill="none" stroke="#3b352c" strokeWidth={1.4}>
        <rect x={420} y={180} width={100} height={240} rx={40} />
        <path d="M432 236 Q470 220 508 236 L502 268 Q470 260 438 268 Z" />
        <path d="M438 350 Q470 342 502 350 L508 380 Q470 394 432 380 Z" />
        <line x1={420} y1={290} x2={520} y2={290} />
        <rect x={398} y={210} width={22} height={40} rx={6} />
        <rect x={520} y={210} width={22} height={40} rx={6} />
        <rect x={398} y={350} width={22} height={40} rx={6} />
        <rect x={520} y={350} width={22} height={40} rx={6} />
      </g>
      <text x={468} y={250} {...hand} fontSize={12}>G</text>
      <text x={530} y={318} {...hand}>A1</text>
      <text x={380} y={312} {...hand}>U2</text>
      <text x={452} y={204} {...hand}>W1</text>
      <text x={472} y={414} {...hand}>XX</text>

      <Marker n={1} x={136} y={30} />
      <Marker n={2} x={246} y={30} />
      <Marker n={3} x={136} y={82} />
      <Marker n={4} x={246} y={82} />
      <Marker n={5} x={436} y={82} />
      <Marker n={6} x={608} y={30} />
      <Marker n={7} x={316} y={152} />
      <Marker n={8} x={608} y={152} />
    </svg>
  );
}
