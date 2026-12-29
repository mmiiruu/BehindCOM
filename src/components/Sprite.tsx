/** รูปร่างที่ใช้ซ้ำด้วย <use href="#..."> วางหนึ่งครั้งต่อหน้า */
export function Sprite() {
  return (
    <svg width="0" height="0" className="sr-only" aria-hidden="true" focusable="false">
      <symbol id="sparkle" viewBox="0 0 100 100">
        <path d="M50 0C52.5 36 64 47.5 100 50 64 52.5 52.5 64 50 100 47.5 64 36 52.5 0 50 36 47.5 47.5 36 50 0Z" />
      </symbol>
      <symbol id="chevrons-left" viewBox="0 0 37.25 25.75">
        <path d="M0 12.9 8 0h6.5L6.75 12.9l7.75 12.85H8ZM22.75 12.9 30.75 0h6.5L29.5 12.9l7.75 12.85h-6.5Z" />
      </symbol>
      <symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.1" /></symbol>
    </svg>
  );
}

export const Sparkle = ({ className }: { className: string }) => (
  <svg className={`sparkle ${className}`} aria-hidden="true"><use href="#sparkle" /></svg>
);
