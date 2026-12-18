// 🎣 스피닝 릴 아이콘(실제 릴 사진을 보고 단순하게 그린 그림): 캐스팅은 줄이 날아가는 모양, 릴링은 손잡이가 도는 모양.
const BODY = `<defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f5f8"/><stop offset="1" stop-color="#8d99a6"/></linearGradient></defs>
<path d="M25 6h20l-3 5H22z" fill="#c9d1d9" stroke="#46525e" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M32 11q0 9-4 14" fill="none" stroke="#46525e" stroke-width="5" stroke-linecap="round"/>
<rect x="12" y="22" width="25" height="17" rx="4" fill="url(#rg)" stroke="#46525e" stroke-width="1.8"/>
<path d="M13 25q-8 0-9 9" fill="none" stroke="#46525e" stroke-width="2.4" stroke-linecap="round"/>
<ellipse cx="24" cy="30.5" rx="7" ry="5" fill="#dfe6ec" stroke="#46525e" stroke-width="1.4"/>
<path d="M34 34q7 2 6 12" fill="none" stroke="#46525e" stroke-width="3.6" stroke-linecap="round"/>`;
export const CAST_ICON = `<svg class="reel" viewBox="0 0 56 56" width="34" height="34" aria-hidden="true">${BODY}
<rect x="35" y="43" width="12" height="6" rx="3" fill="#20262c"/>
<path d="M4 34Q14 12 34 12" fill="none" stroke="#fff" stroke-width="0" />
<path d="M12 31Q-2 40 4 52" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 2.5" stroke-linecap="round"/><path d="M1 49l3 5 3-5z" fill="#fff"/></svg>`;
export const REEL_ICON = `<svg class="reel" viewBox="0 0 56 56" width="34" height="34" aria-hidden="true">${BODY}
<g class="reel-handle"><rect x="35" y="43" width="12" height="6" rx="3" fill="#20262c"/></g>
<path d="M49 36a9 9 0 0 1-3 11" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M43 48l5 2 1-5z" fill="#fff"/></svg>`;
