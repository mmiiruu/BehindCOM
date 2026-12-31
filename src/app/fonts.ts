import { Cinzel, IBM_Plex_Mono, IBM_Plex_Sans_Thai_Looped, Inter, Kode_Mono, Noto_Sans_Thai_Looped, Prompt } from "next/font/google";

// โหลดล่วงหน้าเฉพาะ IBM Plex Sans Thai Looped ซึ่งใช้ทุกหน้า ตัวอื่นเบราว์เซอร์จะโหลดเมื่อเจอข้อความที่ใช้
const ibmPlexThaiLooped = IBM_Plex_Sans_Thai_Looped({ variable: "--font-ibm-plex-thai-looped", subsets: ["thai", "latin"], weight: ["300", "400", "500", "600", "700"] });
const prompt = Prompt({ variable: "--font-prompt", subsets: ["thai", "latin"], weight: ["300", "600"], preload: false });
const plex = IBM_Plex_Mono({ variable: "--font-plex", subsets: ["latin"], weight: "400", preload: false });
const kode = Kode_Mono({ variable: "--font-kode", subsets: ["latin"], preload: false });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], preload: false });
// การ์ดกำหนดการใช้ Inter กับตัวไทยของ Noto ปิดฟอนต์สำรองของ Inter ไม่งั้นตัวไทยอาจไปตกที่ Arial ก่อนถึง Noto
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], preload: false, adjustFontFallback: false });
const looped = Noto_Sans_Thai_Looped({ variable: "--font-looped", subsets: ["thai"], weight: ["400", "700"], preload: false });

export const fontVariables = [ibmPlexThaiLooped, prompt, plex, kode, cinzel, inter, looped].map((f) => f.variable).join(" ");
