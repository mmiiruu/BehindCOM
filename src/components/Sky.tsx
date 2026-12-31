import type { ReactNode } from "react";
import "@/app/sky.css";

/** ของตกแต่งท้องฟ้า วางหลังเนื้อหาในที่ว่างของแต่ละส่วน (สไตล์อยู่ใน sky.css) */

const STAR = "M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10Z";

/** ดาวสี่แฉก r คือระยะจากกลางถึงปลายแฉก */
const Star = ({ x, y, r, gold }: { x: number; y: number; r: number; gold?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
    <path className={`landing-sky__star ${gold ? "is-gold" : ""}`} d={STAR} />
  </g>
);

const SCENES = {
  /** กลุ่มดาวหมีใหญ่กับประกายสองข้างหัวข้อกิจกรรม */
  activity: (
    <>
      <svg className="landing-sky__dipper" viewBox="0 0 260 150">
        <path className="landing-sky__link" d="M14 34 66 24 108 52 150 70 168 122 232 116 240 62 150 70" />
        <Star x={14} y={34} r={8} /><Star x={66} y={24} r={6} /><Star x={108} y={52} r={7} /><Star x={150} y={70} r={9} />
        <Star x={168} y={122} r={7} /><Star x={232} y={116} r={12} gold /><Star x={240} y={62} r={7} />
      </svg>
      <svg className="landing-sky__sparkles" viewBox="0 0 160 130">
        <Star x={96} y={56} r={30} gold /><Star x={34} y={100} r={11} /><Star x={142} y={16} r={9} />
      </svg>
    </>
  ),
  /** ดาวเคราะห์มีวงแหวน เส้นแบบเดียวกับวงโคจรใน hero */
  schedule: (
    <svg className="landing-sky__planet" viewBox="0 0 300 180">
      <defs>
        <linearGradient id="sky-planet" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8d7ae6" /><stop offset="1" stopColor="#2c2668" /></linearGradient>
        <clipPath id="sky-planet-clip"><circle cx="150" cy="90" r="46" /></clipPath>
      </defs>
      <g transform="rotate(-16 150 90)">
        <path className="landing-sky__ring" d="M42 90A108 27 0 0 1 258 90" />
        <circle cx="150" cy="90" r="46" fill="url(#sky-planet)" />
        <g clipPath="url(#sky-planet-clip)" fill="none" stroke="#b9a5ff" strokeOpacity=".28" strokeWidth="6"><path d="M100 70Q150 82 200 70M100 108Q150 122 200 108" /></g>
        <path className="landing-sky__ring" d="M42 90A108 27 0 0 0 258 90" />
      </g>
      <Star x={262} y={30} r={10} gold /><Star x={34} y={146} r={7} />
    </svg>
  ),
  /** กลุ่มดาวรูป </> */
  faq: (
    <svg className="landing-sky__code" viewBox="0 0 360 210">
      <path className="landing-sky__link" d="M92 34 22 105 92 176M206 22 154 188M268 34 338 105 268 176" />
      <Star x={92} y={34} r={8} /><Star x={22} y={105} r={13} gold /><Star x={92} y={176} r={7} />
      <Star x={206} y={22} r={11} /><Star x={154} y={188} r={8} />
      <Star x={268} y={34} r={7} /><Star x={338} y={105} r={13} gold /><Star x={268} y={176} r={9} />
    </svg>
  ),
  /** ดาวตก */
  location: (
    <svg className="landing-sky__comet" viewBox="0 0 320 130">
      <defs><linearGradient id="sky-tail" x1="1" y1="0" x2="0" y2="1"><stop stopColor="#b9a5ff" stopOpacity="0" /><stop offset="1" stopColor="#f2daac" /></linearGradient></defs>
      <g className="landing-sky__fall">
        <path d="M44 108 300 12" stroke="url(#sky-tail)" strokeWidth="3" strokeLinecap="round" />
        <path d="M74 112 212 60" stroke="url(#sky-tail)" strokeWidth="1.5" strokeLinecap="round" />
        <Star x={40} y={110} r={16} gold />
      </g>
    </svg>
  ),
};

/** แทรกไว้หน้าส่วนนั้น สูงศูนย์ ไม่กินที่ */
export const Sky = ({ scene }: { scene: keyof typeof SCENES }) => (
  <div className="landing-sky" aria-hidden="true">{SCENES[scene]}</div>
);

/** พระจันทร์เหนือทะเลเมฆท้ายหน้า */
export const Clouds = () => (
  <div className="landing-clouds" aria-hidden="true">
    <svg className="landing-clouds__moon" viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="98" fill="#f2daac" fillOpacity=".04" /><circle cx="100" cy="100" r="74" fill="#f2daac" fillOpacity=".05" />
      <path d="M118 48A54 54 0 1 0 152 118 44 44 0 0 1 118 48Z" fill="#f2daac" />
      <Star x={138} y={72} r={11} gold /><Star x={176} y={42} r={6} />
    </svg>
    <svg className="landing-clouds__layer landing-clouds__layer--back" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">
      <path fill="#241f50" d="M0 300V150C40 104 116 104 146 142 170 74 288 66 322 132 366 98 430 112 444 156 500 128 552 146 566 184 640 160 700 170 734 196 790 150 860 156 884 184 906 96 1040 84 1078 150 1122 112 1190 124 1206 166 1236 90 1360 76 1398 140 1450 96 1560 104 1600 148V300Z" />
    </svg>
    <svg className="landing-clouds__layer landing-clouds__layer--mid" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">
      <path fill="#2e2664" d="M0 300V206C50 164 130 172 156 208 210 178 270 190 286 222 316 150 436 142 470 204 520 176 580 190 594 226 670 204 740 214 770 236 830 196 900 204 922 230 960 170 1070 164 1104 216 1160 186 1226 200 1240 232 1290 196 1370 200 1396 230 1440 180 1540 176 1600 214V300Z" />
    </svg>
    <svg className="landing-clouds__layer landing-clouds__layer--front" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">
      <path fill="#392e76" d="M0 300V252C70 218 150 226 180 252 230 212 330 212 360 250 430 226 500 236 526 260 600 238 690 246 716 266 790 236 870 244 896 264 950 218 1060 216 1096 254 1160 230 1240 238 1266 262 1330 232 1420 232 1450 258 1500 234 1560 236 1600 252V300Z" />
    </svg>
  </div>
);

/** ฉากกลางคืนครอบเนื้อหาของหน้าภายใน ให้เข้าชุดกับหน้าแรก */
export const Night = ({ children }: { children: ReactNode }) => (
  <div className="night">
    {children}
    <Clouds />
  </div>
);
