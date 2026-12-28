/** Mascote original do torneio: tigre fofo com a camisa 10 e uma bola de futsal. */
export function Tiger({ width = 500, className = "" }: { width?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={width}
      height={width * 1.1}
      viewBox="0 0 400 440"
      role="img"
      aria-label="Mascote do torneio: tigre fofo com a camisa 10 segurando uma bola de futsal"
    >
      <path d="M108 272 C108 252 140 240 200 240 C260 240 292 252 292 272 L304 398 C304 420 282 434 200 434 C118 434 96 420 96 398 Z" fill="#141B4A" />
      <path d="M100 330 L300 330" stroke="#FFCD1E" strokeWidth="6" opacity={0.5} />
      <path d="M166 246 L200 282 L234 246" stroke="#FFCD1E" strokeWidth="10" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <text x="188" y="400" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="800" fontSize="64" fill="#FFCD1E">10</text>
      <ellipse cx="104" cy="336" rx="30" ry="48" fill="#FF9A2E" />
      <path d="M84 318 L112 322 M82 342 L110 344" stroke="#3A2210" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="104" cy="380" rx="24" ry="18" fill="#FFB35C" />
      <circle cx="306" cy="384" r="52" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="4" />
      <path d="M306 364 L325 378 L318 400 L294 400 L287 378 Z" fill="#1A1A1A" />
      <path d="M306 364 L306 334 M325 378 L352 368 M318 400 L334 424 M294 400 L278 424 M287 378 L260 368" stroke="#1A1A1A" strokeWidth="4" />
      <ellipse cx="274" cy="366" rx="26" ry="22" fill="#FFB35C" />
      <path d="M262 356 L262 372 M274 352 L274 372 M286 356 L286 372" stroke="#E07B12" strokeWidth="3" strokeLinecap="round" />
      <circle cx="96" cy="72" r="40" fill="#FF9A2E" /><circle cx="304" cy="72" r="40" fill="#FF9A2E" />
      <circle cx="98" cy="76" r="22" fill="#FFD9B0" /><circle cx="302" cy="76" r="22" fill="#FFD9B0" />
      <path d="M200 40 C292 40 342 96 342 166 C342 236 282 272 200 272 C118 272 58 236 58 166 C58 96 108 40 200 40 Z" fill="#FF9A2E" />
      <path d="M200 42 L186 82 L200 96 L214 82 Z" fill="#3A2210" />
      <path d="M158 52 L160 88 L174 76 Z" fill="#3A2210" /><path d="M242 52 L240 88 L226 76 Z" fill="#3A2210" />
      <path d="M60 146 L102 158 L62 172 Z" fill="#3A2210" /><path d="M64 192 L104 196 L72 210 Z" fill="#3A2210" />
      <path d="M340 146 L298 158 L338 172 Z" fill="#3A2210" /><path d="M336 192 L296 196 L328 210 Z" fill="#3A2210" />
      <ellipse cx="200" cy="210" rx="82" ry="58" fill="#FFF4E2" />
      <path d="M118 110 C132 100 150 100 164 108" stroke="#3A2210" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M282 110 C268 100 250 100 236 108" stroke="#3A2210" strokeWidth="6" fill="none" strokeLinecap="round" />
      <ellipse cx="150" cy="150" rx="32" ry="36" fill="#FFFFFF" /><ellipse cx="250" cy="150" rx="32" ry="36" fill="#FFFFFF" />
      <ellipse cx="154" cy="155" rx="24" ry="28" fill="#1B1F4A" /><ellipse cx="246" cy="155" rx="24" ry="28" fill="#1B1F4A" />
      <ellipse cx="154" cy="160" rx="16" ry="19" fill="#E9A100" /><ellipse cx="246" cy="160" rx="16" ry="19" fill="#E9A100" />
      <ellipse cx="154" cy="160" rx="8" ry="11" fill="#1B1F4A" /><ellipse cx="246" cy="160" rx="8" ry="11" fill="#1B1F4A" />
      <circle cx="164" cy="140" r="9" fill="#FFFFFF" /><circle cx="256" cy="140" r="9" fill="#FFFFFF" />
      <circle cx="146" cy="170" r="4" fill="#FFFFFF" /><circle cx="238" cy="170" r="4" fill="#FFFFFF" />
      <ellipse cx="114" cy="206" rx="18" ry="11" fill="#FF6B6B" opacity={0.5} /><ellipse cx="286" cy="206" rx="18" ry="11" fill="#FF6B6B" opacity={0.5} />
      <path d="M182 190 L218 190 C218 202 208 209 200 211 C192 209 182 202 182 190 Z" fill="#3A2210" />
      <path d="M184 226 C190 250 210 250 216 226 Z" fill="#E2455E" />
      <path d="M200 211 L200 222 M172 220 C184 236 198 232 200 222 C202 232 216 236 228 220" stroke="#3A2210" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="160" cy="214" r="3.5" fill="#C9A47A" /><circle cx="150" cy="224" r="3.5" fill="#C9A47A" /><circle cx="164" cy="230" r="3.5" fill="#C9A47A" />
      <circle cx="240" cy="214" r="3.5" fill="#C9A47A" /><circle cx="250" cy="224" r="3.5" fill="#C9A47A" /><circle cx="236" cy="230" r="3.5" fill="#C9A47A" />
    </svg>
  );
}
