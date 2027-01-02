// Eigene Zeichnungen: Packungen, Box und Kühlschrank. Bewusst grau, denn Farbe hat in der App immer eine Bedeutung. Die Töne (--t, --h, --m, --a, --w) stehen in stil.css.
const Dinge = (() => {
  // Jede Packung steht auf y = 100, Mitte x = 0
  const PACKUNG = {
    flasche:'<rect x="-13" y="0" width="26" height="17" rx="3" fill="var(--w)"></rect><path d="M-10 17H10V26Q28 30 28 46V93Q28 100 21 100H-21Q-28 100-28 93V46Q-28 30-10 26z" fill="var(--t)"></path><path d="M14 31Q28 34 28 46V93Q28 100 21 100H14z" fill="#000" opacity=".22"></path><rect x="-28" y="52" width="56" height="32" fill="var(--w)"></rect><path d="M-19 62h30" stroke="var(--t)" stroke-width="3.5" stroke-linecap="round"></path><path d="M-19 72h18" stroke="var(--m)" stroke-width="3.5" stroke-linecap="round"></path>',
    schachtel:'<path d="M-36 40L-27 31H45L36 40z" fill="var(--w)"></path><path d="M36 40L45 31V91L36 100z" fill="var(--t)" opacity=".85"></path><rect x="-36" y="40" width="72" height="60" fill="var(--m)"></rect><path d="M-36 100V82L36 62V100z" fill="var(--t)" opacity=".22"></path><path d="M-27 54h38" stroke="var(--t)" stroke-width="5" stroke-linecap="round"></path><path d="M-27 65h22" stroke="var(--t)" stroke-width="3.5" stroke-linecap="round"></path>',
    hoch:'<path d="M-22 12L-15 5H29L22 12z" fill="var(--w)"></path><path d="M22 12L29 5V93L22 100z" fill="var(--t)" opacity=".85"></path><rect x="-22" y="12" width="44" height="88" fill="var(--a)"></rect><circle cx="0" cy="68" r="15" fill="var(--w)"></circle><path d="M-14 28h28" stroke="var(--t)" stroke-width="5" stroke-linecap="round"></path><path d="M-14 39h16" stroke="var(--t)" stroke-width="3.5" stroke-linecap="round"></path>',
    tube:'<path d="M-22 4H22L14 82H-14z" fill="var(--w)"></path><path d="M-22 4H22L21 13H-21z" fill="var(--m)"></path><path d="M-18.500 34H18.500L16 62H-16z" fill="var(--a)"></path><rect x="-13" y="82" width="26" height="18" rx="3" fill="var(--t)"></rect><path d="M-10 44h20" stroke="var(--t)" stroke-width="3.5" stroke-linecap="round"></path><path d="M-10 53h12" stroke="var(--t)" stroke-width="3.5" stroke-linecap="round"></path>',
    spray:'<path d="M-6 6Q0 0 6 6L8 32H-8z" fill="var(--w)"></path><rect x="-15" y="31" width="30" height="8" rx="2" fill="var(--t)"></rect><rect x="-21" y="39" width="42" height="61" rx="8" fill="var(--w)"></rect><path d="M-21 58H21V86H-21z" fill="var(--m)"></path><path d="M-13 68h24" stroke="var(--t)" stroke-width="3.5" stroke-linecap="round"></path><path d="M-13 77h14" stroke="var(--t)" stroke-width="3.5" stroke-linecap="round"></path>',
    blister:'<g transform="rotate(-8 0 60)"><rect x="-28" y="26" width="56" height="74" rx="7" fill="var(--w)"></rect><ellipse cx="-16" cy="41" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="-16" cy="63" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="-16" cy="85" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="1" cy="41" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="1" cy="63" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="1" cy="85" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="18" cy="41" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="18" cy="63" rx="7" ry="8.500" fill="var(--m)"></ellipse><ellipse cx="18" cy="85" rx="7" ry="8.500" fill="var(--m)"></ellipse></g>'
  };
  /** Welche Zeichnung passt? Folgt nur aus Name und Inhalt. */
  function form(p) {
    const t = `${p.name} ${p.menge ?? ''}`.toLowerCase();
    if (/tablett|dragee|pastille/.test(t)) return 'schachtel';
    if (/kapsel|zäpfchen|beutel|stück|pflaster|pulver|ampull/.test(t)) return 'hoch';
    if (/spray/.test(t)) return 'spray';
    if (/salbe|creme|gel\b|paste|lotion/.test(t)) return 'tube';
    if (/saft|sirup|suspension|lösung|tropfen|\d\s?ml\b/.test(t)) return 'flasche';
    return 'schachtel';
  }
  const packung = p => `<svg class="pack" viewBox="-48 0 96 101" aria-hidden="true">${PACKUNG[form(p)]}</svg>`;
  /** Offene Box von vorn, die Packung steckt dahinter */
  const box = (p, nr) => `<svg class="ort" viewBox="0 -22 300 272" aria-hidden="true"><path d="M28 92h244l-16-26H44z" fill="var(--tief)"/><g class="packung"><g transform="translate(150 -20) scale(1.25)">${PACKUNG[form(p)]}</g></g><path d="M18 92h264l-9 146q-1 10-11 10H38q-10 0-11-10z" fill="var(--front)"/><path d="M10 84h280v17H10z" fill="var(--kante)"/><rect x="82" y="112" width="136" height="124" rx="6" fill="var(--schild)"/><text x="150" y="219" font-size="128" font-weight="700" text-anchor="middle" fill="var(--text)">${nr}</text></svg>`;
  const kuehlschrank = p => `<svg class="ort" viewBox="0 -22 300 272" aria-hidden="true"><rect x="62" y="-20" width="176" height="262" rx="12" fill="var(--front)"/><path d="M62 62h176" stroke="var(--tief)" stroke-width="5"/><path d="M84 16v28M84 84v60" stroke="var(--tief)" stroke-width="9" stroke-linecap="round"/><path d="M76 242h24v8H76zM200 242h24v8h-24z" fill="var(--tief)"/><g class="packung"><g transform="translate(164 88) scale(1.3)">${PACKUNG[form(p)]}</g></g></svg>`;
  return { packung, box, kuehlschrank };
})();
