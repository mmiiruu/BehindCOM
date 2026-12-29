export async function readDocument(file: File): Promise<string> {
  if (file.type !== "application/pdf") {
    const url = URL.createObjectURL(file);
    try {
      return await shrinkPhoto(url, 2000);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return new Promise((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * ย่อรูปในเครื่องก่อนส่ง: ด้านยาวไม่เกิน 1200px เป็น JPEG
 * ส่งได้เร็วบนเน็ตมือถือ ไม่ติดขนาดที่ Vercel รับได้ และข้อมูลตำแหน่ง (GPS) ในรูปหายไปด้วย
 * คืนค่าเป็น base64 ไม่มี "data:" นำหน้า
 */
export async function shrinkPhoto(url: string, max = 1200): Promise<string> {
  const blob = await (await fetch(url)).blob();
  // createImageBitmap หมุนรูปตามข้อมูลกล้องให้แล้ว
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  // PNG โปร่งใสให้พื้นเป็นสีขาว ไม่ใช่สีดำ
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.55]) {
    const out = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", quality));
    if (out && (out.size < 1_500_000 || quality === 0.55)) {
      const bytes = new Uint8Array(await out.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    }
  }
  throw new Error("toBlob failed");
}
