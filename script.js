const canvas = document.getElementById('klickerCanvas');
const ctx = canvas.getContext('2d');
const vorschau = document.getElementById('vorschau');

const reihenRegler = document.getElementById('reihenRegler');
const spaltenRegler = document.getElementById('spaltenRegler');
const eckenRegler = document.getElementById('eckenRegler');
const hoeheRegler = document.getElementById('hoeheRegler');

let zeigeBasis = true, zeigeTasten = true;
let drehX = -0.6, drehY = 0.6, zoomFaktor = 1.0, zieheMaus = false, letzteMausX = 0, letzteMausY = 0;
let klickTiefe = [];
let klickTiefen = {}, kappenHitboxen = [];
const btnBasis = document.getElementById('btnBasis');
const btnTasten = document.getElementById('btnTasten');
btnBasis.addEventListener('click', () => {
  zeigeBasis = !zeigeBasis;
  btnBasis.textContent = zeigeBasis ? 'Basis: AN' : 'Basis: AUS';
  btnBasis.classList.toggle('aktiv', zeigeBasis);
  zeichne3D();
});
btnTasten.addEventListener('click', () => {
  zeigeTasten = !zeigeTasten;
  btnTasten.textContent = zeigeTasten ? 'Tasten: AN' : 'Tasten: AUS';
  btnTasten.classList.toggle('aktiv', zeigeTasten);
  zeichne3D();
});


const btnModus = document.getElementById('btnModus');
btnModus.addEventListener('click', () => {
  document.body.classList.toggle('hell');
  btnModus.textContent = document.body.classList.contains('hell') ? 'Dark Mode' : 'Light Mode';
});

const btnDruecken = document.getElementById('btnDruecken');
function tastenKlicken() {
  klickTiefe = 3.8;
  zeichne3D();
  setTimeout(() => { klickTiefe = 0; zeichne3D(); }, 140);
}
btnDruecken.addEventListener('click', tastenKlicken);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); tastenKlicken(); }
});
document.getElementById('btnHome').addEventListener('click', () => {
  drehX = -0.45;
  drehY = -0.55;
  zoomFaktor = 1;
  versatzX = 0;
  versatzY = 0;
  zeichne3D();
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

let verschiebeMaus = false, versatzX = 0, versatzY = 0;
let renderModus = true;
const btnRender = document.getElementById('btnRender');
btnRender.addEventListener('click', () => {
  renderModus = !renderModus;
  btnRender.textContent = renderModus ? 'Ansicht: Render' : 'Ansicht: CAD';
  btnRender.classList.toggle('aktiv', renderModus);
  zeichne3D();
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 1) { e.preventDefault(); verschiebeMaus = true; }
  else { zieheMaus = true; }
  letzteMausX = e.clientX; letzteMausY = e.clientY;
});
window.addEventListener('mouseup', () => { zieheMaus = false; verschiebeMaus = false; });
window.addEventListener('mousemove', (e) => {
  if (!zieheMaus && !verschiebeMaus) return;
  if (verschiebeMaus) {
    versatzX += e.clientX - letzteMausX;
    versatzY += e.clientY - letzteMausY;
  } else {
    drehY += (e.clientX - letzteMausX) * 0.01;
    drehX = Math.max(-1.4, Math.min(1.4, drehX - (e.clientY - letzteMausY) * 0.01));
  }
  letzteMausX = e.clientX; letzteMausY = e.clientY;
  zeichne3D();
});
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left - versatzX;
  const my = e.clientY - rect.top - versatzY;
  for (let i = kappenHitboxen.length - 1; i >= 0; i--) {
    const hb = kappenHitboxen[i];
    ctx.beginPath();
    hb.pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath();
    if (ctx.isPointInPath(mx, my)) {
      klickTiefen[hb.idx] = 3.8;
      zeichne3D();
      setTimeout(() => { delete klickTiefen[hb.idx]; zeichne3D(); }, 140);
      break;
    }
  }
});


canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomFaktor *= (e.deltaY < 0 ? 1.1 : 0.9);
  zoomFaktor = Math.max(0.4, Math.min(7.0, zoomFaktor));
  zeichne3D();
}, { passive: false });

function projiziere(x, y, z) {
  const cosY = Math.cos(drehY), sinY = Math.sin(drehY);
  const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY;
  const cosX = Math.cos(drehX), sinX = Math.sin(drehX);
  const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;
  const scale = (Math.min(canvas.width, canvas.height) / 90) * zoomFaktor;
  return { x: canvas.width / 2 + x1 * scale, y: canvas.height / 2 - y2 * scale, z: z2 };
}

function rundeEckenPunkte(breite, tiefe, radius) {
  const punkte = [], r = Math.min(radius, breite / 2 - 0.1, tiefe / 2 - 0.1);
  const ecken = [
    { cx: breite / 2 - r, cz: tiefe / 2 - r, start: 0, ende: Math.PI / 2 },
    { cx: -breite / 2 + r, cz: tiefe / 2 - r, start: Math.PI / 2, ende: Math.PI },
    { cx: -breite / 2 + r, cz: -tiefe / 2 + r, start: Math.PI, ende: Math.PI * 1.5 },
    { cx: breite / 2 - r, cz: -tiefe / 2 + r, start: Math.PI * 1.5, ende: Math.PI * 2 }
  ];
  ecken.forEach(e => {
    for (let i = 0; i <= 5; i++) {
      const w = e.start + (e.ende - e.start) * (i / 5);
      punkte.push({ x: e.cx + Math.cos(w) * r, z: e.cz + Math.sin(w) * r });
    }
  });
  return punkte;
}
function geschwungeneOesePunkte(wandX, ausladung, laenge, anzahl) {
  const punkte = [];
  for (let i = 0; i <= anzahl; i++) {
    const t = i / anzahl;
    const z = -laenge / 2 + t * laenge;
    const kurve = Math.pow(Math.sin(Math.PI * t), 2);
    punkte.push({ x: wandX - ausladung * kurve, z: z });
  }
  return punkte;
}

function zeichne3D() {
  canvas.width = vorschau.clientWidth;
  canvas.height = vorschau.clientHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(versatzX, versatzY);
      if (renderModus) {
    ctx.save();
    const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2 + 28 * zoomFaktor, 5, canvas.width / 2, canvas.height / 2 + 28 * zoomFaktor, 65 * zoomFaktor);
    g.addColorStop(0, 'rgba(0,0,0,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-versatzX, -versatzY, canvas.width, canvas.height);
    ctx.restore();
  }



  const reihen = Number(reihenRegler.value), spalten = Number(spaltenRegler.value);
  const radius = Number(eckenRegler.value), hoehe = Number(hoeheRegler.value);
  const basisFarbe = document.getElementById('farbeBasis').value;
  const tastenFarbe = document.getElementById('farbeTasten').value;
const mitOese = document.getElementById('oeseCheck').checked;
  document.getElementById('reihenText').textContent = reihen;
  document.getElementById('spaltenText').textContent = spalten;
  document.getElementById('eckenText').textContent = radius;
  document.getElementById('hoeheText').textContent = hoehe;

  const abstand = 21, breite = spalten * abstand + 4, tiefe = reihen * abstand + 4;
  const obenY = 4.5, schachtUntenY = -4.5, bodenY = -4.5 - (hoehe - 9);
  const aussen = rundeEckenPunkte(breite, tiefe, radius);
  const loecher = [], kerben = [], positionen = [];

  for (let r = 0; r < reihen; r++) {
    for (let s = 0; s < spalten; s++) {
      const cx = (s - (spalten - 1) / 2) * abstand, cz = (r - (reihen - 1) / 2) * abstand;
      positionen.push({ cx, cz });
      loecher.push([{ x: cx - 7.05, z: cz - 7.05 }, { x: cx + 7.05, z: cz - 7.05 }, { x: cx + 7.05, z: cz + 7.05 }, { x: cx - 7.05, z: cz + 7.05 }]);
      kerben.push([{ x: cx - 7.5, z: cz - 7.5 }, { x: cx + 7.5, z: cz - 7.5 }, { x: cx + 7.5, z: cz + 7.5 }, { x: cx - 7.5, z: cz + 7.5 }]);
    }
  }

  const zeichneBasis = () => {
    const rilleObenY = obenY - 1.5, waende = [];
    const addRing = (ring, y1, y2, schatten) => {
      for (let i = 0; i < ring.length; i++) {
        const p1 = ring[i], p2 = ring[(i + 1) % ring.length];
        const o1 = projiziere(p1.x, y1, p1.z), o2 = projiziere(p2.x, y1, p2.z);
        const u1 = projiziere(p1.x, y2, p1.z), u2 = projiziere(p2.x, y2, p2.z);
        waende.push({ pts: [o1, o2, u2, u1], z: (o1.z + o2.z + u1.z + u2.z) / 4, schatten });
      }
    };
    addRing(aussen, obenY, bodenY, 0.15);
const altLen = waende.length;
loecher.forEach(l => addRing(l, obenY, rilleObenY, 0.25));
kerben.forEach(k => addRing(k, rilleObenY, schachtUntenY, 0.35));
for (let i = altLen; i < waende.length; i++) waende[i].z += 1000;

          const f = parseFloat(oeseFaseRegler.value);
       const oeseUntenY = obenY - 4.0;
    const wandX = -breite / 2;
    const oAussen = geschwungeneOesePunkte(wandX, 7.5, 18, 24);
    const oAussenInnen = geschwungeneOesePunkte(wandX, Math.max(2, 7.5 - f), Math.max(8, 18 - f * 2), 24);
    const oLoch = rundeEckenPunkte(4.2, 4.2, 2.1).map(p => ({ x: p.x + wandX - 3.6, z: p.z }));
    if (mitOese) {
      addRing(oAussen, obenY - f, oeseUntenY + f, 0.15);
      addRing(oLoch, obenY - f, oeseUntenY + f, 0.3);
    }

    waende.sort((a, b) => b.z - a.z);
    waende.forEach(w => {
      ctx.fillStyle = basisFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(w.pts[0].x, w.pts[0].y);
      w.pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
      ctx.closePath(); ctx.fill(); ctx.fillStyle = `rgba(0,0,0,${w.schatten})`; ctx.fill(); if (!renderModus) { ctx.strokeStyle = basisFarbe; ctx.lineWidth = 0.8; } ctx.stroke();
    });
    if (drehX <= 0) {
   
      loecher.forEach(l => {
        ctx.beginPath();
        l.forEach((p, i) => { const pt = projiziere(p.x, rilleObenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); });
        ctx.closePath();
        ctx.fillStyle = basisFarbe; ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
      });
      ctx.fillStyle = basisFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      aussen.forEach((p, i) => { const pt = projiziere(p.x, obenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); }); ctx.closePath();
      loecher.forEach(l => { l.forEach((p, i) => { const pt = projiziere(p.x, obenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); }); ctx.closePath(); });
      ctx.fill('evenodd'); if (!renderModus) { ctx.strokeStyle = basisFarbe; ctx.lineWidth = 0.8; } ctx.stroke();
    } else {
      ctx.fillStyle = basisFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); aussen.forEach((p, i) => { const pt = projiziere(p.x, bodenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); });
      ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill(); if (!renderModus) { ctx.strokeStyle = basisFarbe; ctx.lineWidth = 0.8; } ctx.stroke();
    }

  
     if (mitOese) {
          if (f > 0) {
        const fasen = drehX <= 0
          ? [[oeseUntenY, oeseUntenY + f], [obenY, obenY - f]]
          : [[obenY, obenY - f], [oeseUntenY, oeseUntenY + f]];
        fasen.forEach(([yF1, yF2]) => {
          for (let i = 0; i < oAussen.length - 1; i++) {
            const p1 = projiziere(oAussenInnen[i].x, yF1, oAussenInnen[i].z);
            const p2 = projiziere(oAussenInnen[i + 1].x, yF1, oAussenInnen[i + 1].z);
            const p3 = projiziere(oAussen[i + 1].x, yF2, oAussen[i + 1].z);
            const p4 = projiziere(oAussen[i].x, yF2, oAussen[i].z);
            ctx.fillStyle = basisFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); if (!renderModus) { ctx.strokeStyle = basisFarbe; ctx.lineWidth = 0.8; } ctx.stroke();
          }
        });
      }

    const yDeckel = drehX <= 0 ? obenY : oeseUntenY;
      ctx.fillStyle = basisFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      oAussenInnen.forEach((p, i) => { const pt = projiziere(p.x, yDeckel, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); });
      ctx.closePath();
      oLoch.forEach((p, i) => { const pt = projiziere(p.x, yDeckel, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); });
      ctx.closePath();
      ctx.fill('evenodd');
      if (drehX > 0) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill('evenodd'); }
      if (!renderModus) { ctx.strokeStyle = basisFarbe; ctx.lineWidth = 0.8; } ctx.stroke();
    }
  };

  const zeichneKappen = () => {
     kappenHitboxen = [];
    const kappenSortiert = positionen.map((pos, idx) => ({ ...pos, idx, z: projiziere(pos.cx, obenY + 9, pos.cz).z })).sort((a, b) => b.z - a.z);
    kappenSortiert.forEach(({ cx, cz, idx }) => {
      const tiefe = klickTiefe || klickTiefen[idx] || 0;
      const kappeUntenY = obenY + 1.5 - tiefe, kappeObenY = kappeUntenY + 7.5;

 
      const uRing = rundeEckenPunkte(18, 18, 2.5).map(p => ({ x: p.x + cx, z: p.z + cz }));
      const oRing = rundeEckenPunkte(14, 14, 2.0).map(p => ({ x: p.x + cx, z: p.z + cz }));
      const kWaende = [];
      for (let i = 0; i < uRing.length; i++) {
        const j = (i + 1) % uRing.length;
        const o1 = projiziere(oRing[i].x, kappeObenY, oRing[i].z), o2 = projiziere(oRing[j].x, kappeObenY, oRing[j].z);
        const u1 = projiziere(uRing[i].x, kappeUntenY, uRing[i].z), u2 = projiziere(uRing[j].x, kappeUntenY, uRing[j].z);
        kWaende.push({ pts: [o1, o2, u2, u1], z: (o1.z + o2.z + u1.z + u2.z) / 4 });
      }
      kWaende.sort((a, b) => b.z - a.z);
      kWaende.forEach(w => {
        ctx.fillStyle = tastenFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(w.pts[0].x, w.pts[0].y); w.pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fill(); if (!renderModus) { ctx.strokeStyle = basisFarbe; ctx.lineWidth = 0.8; } ctx.stroke();
      });
          if (drehX <= 0) {
        kappenHitboxen.push({
          idx, pts: oRing.map(p => projiziere(p.x, kappeObenY, p.z))
        });
        ctx.fillStyle = tastenFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); oRing.forEach((p, i) => { const pt = projiziere(p.x, kappeObenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); });
        ctx.closePath(); ctx.fill();

        if (!renderModus) {
          const glanz = ctx.createLinearGradient(0, projiziere(cx, kappeObenY, cz - 7).y, 0, projiziere(cx, kappeObenY, cz + 7).y);
          glanz.addColorStop(0, 'rgba(255,255,255,0.45)');
          glanz.addColorStop(0.5, 'rgba(255,255,255,0.08)');
          glanz.addColorStop(1, 'rgba(0,0,0,0.12)');
          ctx.fillStyle = glanz;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        if (!renderModus) { ctx.strokeStyle = tastenFarbe; ctx.lineWidth = 0.8; } ctx.stroke();

            } else {
        const innenRing = rundeEckenPunkte(12, 12, 1.5).map(p => ({ x: p.x + cx, z: p.z + cz }));
        ctx.fillStyle = tastenFarbe; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); uRing.forEach((p, i) => { const pt = projiziere(p.x, kappeUntenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); });
        ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill(); if (!renderModus) { ctx.strokeStyle = tastenFarbe; ctx.lineWidth = 0.8; } ctx.stroke();
        ctx.beginPath(); innenRing.forEach((p, i) => { const pt = projiziere(p.x, kappeUntenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); });
        ctx.closePath(); ctx.fillStyle = tastenFarbe; ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
        const schaft = rundeEckenPunkte(5.6, 5.6, 2.8).map(p => ({ x: p.x + cx, z: p.z + cz }));
        const a = 2.05, b = 0.58;
        const kreuz = [{ x: cx - b, z: cz - a }, { x: cx + b, z: cz - a }, { x: cx + b, z: cz - b }, { x: cx + a, z: cz - b }, { x: cx + a, z: cz + b }, { x: cx + b, z: cz + b }, { x: cx + b, z: cz + a }, { x: cx - b, z: cz + a }, { x: cx - b, z: cz + b }, { x: cx - a, z: cz + b }, { x: cx - a, z: cz - b }, { x: cx - b, z: cz - b }];
        ctx.fillStyle = tastenFarbe;
        ctx.beginPath(); schaft.forEach((p, i) => { const pt = projiziere(p.x, kappeUntenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); }); ctx.closePath();
        kreuz.forEach((p, i) => { const pt = projiziere(p.x, kappeUntenY, p.z); i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y); }); ctx.closePath();
        ctx.fill('evenodd');
      }
    });
  };

  if (drehX <= 0) { if (zeigeBasis) zeichneBasis(); if (zeigeTasten) zeichneKappen(); }
  else { if (zeigeTasten) zeichneKappen(); if (zeigeBasis) zeichneBasis(); }
}
const oeseCheck = document.getElementById('oeseCheck');
const oeseFaseRegler = document.getElementById('oeseFaseRegler');
oeseCheck.addEventListener('change', () => {
  document.getElementById('oeseOptionen').style.display = oeseCheck.checked ? 'block' : 'none';
});
oeseFaseRegler.addEventListener('input', () => {
  document.getElementById('oeseFaseText').textContent = oeseFaseRegler.value;
});

[reihenRegler, spaltenRegler, eckenRegler, hoeheRegler, farbeBasis, farbeTasten, oeseCheck, oeseFaseRegler].forEach(r => r.addEventListener('input', zeichne3D));
window.addEventListener('resize', zeichne3D);
zeichne3D();
// --- STL-EXPORT FÜR DEN 3D-DRUCKER ---
function ladeStlHerunter(dateiname, dreiecke) {
  let stl = 'solid fidget_clicker\n';
  dreiecke.forEach(([a, b, c]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    stl += `  facet normal ${nx.toFixed(5)} ${ny.toFixed(5)} ${nz.toFixed(5)}\n    outer loop\n`;
    stl += `      vertex ${a[0].toFixed(4)} ${a[1].toFixed(4)} ${a[2].toFixed(4)}\n`;
    stl += `      vertex ${b[0].toFixed(4)} ${b[1].toFixed(4)} ${b[2].toFixed(4)}\n`;
    stl += `      vertex ${c[0].toFixed(4)} ${c[1].toFixed(4)} ${c[2].toFixed(4)}\n`;
    stl += '    endloop\n  endfacet\n';
  });
  stl += 'endsolid fidget_clicker\n';
  const blob = new Blob([stl], { type: 'application/sla' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = dateiname;
  link.click();
}

function addQuad(dreiecke, p1, p2, p3, p4) {
  dreiecke.push([p1, p2, p3], [p1, p3, p4]);
}

function addWand(dreiecke, ring, zUnten, zOben, nachInnen) {
  for (let i = 0; i < ring.length; i++) {
    const p1 = ring[i], p2 = ring[(i + 1) % ring.length];
    if (nachInnen) addQuad(dreiecke, [p1.x, p1.z, zOben], [p2.x, p2.z, zOben], [p2.x, p2.z, zUnten], [p1.x, p1.z, zUnten]);
    else addQuad(dreiecke, [p1.x, p1.z, zUnten], [p2.x, p2.z, zUnten], [p2.x, p2.z, zOben], [p1.x, p1.z, zOben]);
  }
}

function addRingFlaeche(dreiecke, aussenRing, innenBox, z, oben) {
  for (let i = 0; i < aussenRing.length; i++) {
    const p1 = aussenRing[i], p2 = aussenRing[(i + 1) % aussenRing.length];
    const schnitt = (p) => {
      const tx = p.x !== 0 ? Math.abs(innenBox[1].x / p.x) : 999;
      const tz = p.z !== 0 ? Math.abs(innenBox[2].z / p.z) : 999;
      const t = Math.min(1, tx, tz);
      return { x: p.x * t, z: p.z * t };
    };
    const i1 = schnitt(p1), i2 = schnitt(p2);
    if (oben) addQuad(dreiecke, [p1.x, p1.z, z], [p2.x, p2.z, z], [i2.x, i2.z, z], [i1.x, i1.z, z]);
    else addQuad(dreiecke, [i1.x, i1.z, z], [i2.x, i2.z, z], [p2.x, p2.z, z], [p1.x, p1.z, z]);
  }
}

document.getElementById('btnExportBasis').addEventListener('click', () => {
  const reihen = Number(reihenRegler.value), spalten = Number(spaltenRegler.value);
  const radius = Number(eckenRegler.value), hoehe = Math.max(12, Number(hoeheRegler.value));
  const abstand = 21, breite = spalten * abstand + 4, tiefe = reihen * abstand + 4;
  const zTop = hoehe, zRand = hoehe - 1.5, zSchacht = hoehe - 9.0;
  const aussen = rundeEckenPunkte(breite, tiefe, radius);
  const dreiecke = [];

  addWand(dreiecke, aussen, 0, zTop, false);

  for (let r = 0; r < reihen; r++) {
    for (let s = 0; s < spalten; s++) {
      const cx = (s - (spalten - 1) / 2) * abstand, cz = (r - (reihen - 1) / 2) * abstand;
      const x0 = cx - 10.5, x1 = cx + 10.5, z0 = cz - 10.5, z1 = cz + 10.5;
      const zelle = [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
      const loch = [{ x: cx - 7.05, z: cz - 7.05 }, { x: cx + 7.05, z: cz - 7.05 }, { x: cx + 7.05, z: cz + 7.05 }, { x: cx - 7.05, z: cz + 7.05 }];
      const hohl = [{ x: cx - 7.5, z: cz - 7.5 }, { x: cx + 7.5, z: cz - 7.5 }, { x: cx + 7.5, z: cz + 7.5 }, { x: cx - 7.5, z: cz + 7.5 }];

      addQuad(dreiecke, [x1, z0, 0], [x0, z0, 0], [x0, z1, 0], [x1, z1, 0]);
      addQuad(dreiecke, [cx - 7.5, cz - 7.5, zSchacht], [cx + 7.5, cz - 7.5, zSchacht], [cx + 7.5, cz + 7.5, zSchacht], [cx - 7.5, cz + 7.5, zSchacht]);

      addWand(dreiecke, loch, zRand, zTop, true);
      addWand(dreiecke, hohl, zSchacht, zRand, true);

      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        addQuad(dreiecke, [zelle[i].x, zelle[i].z, zTop], [zelle[j].x, zelle[j].z, zTop], [loch[j].x, loch[j].z, zTop], [loch[i].x, loch[i].z, zTop]);
        addQuad(dreiecke, [hohl[i].x, hohl[i].z, zRand], [hohl[j].x, hohl[j].z, zRand], [loch[j].x, loch[j].z, zRand], [loch[i].x, loch[i].z, zRand]);
      }
    }
  }

  const gx = spalten * 10.5, gz = reihen * 10.5;
  const gBox = [{ x: -gx, z: -gz }, { x: gx, z: -gz }, { x: gx, z: gz }, { x: -gx, z: gz }];
  addRingFlaeche(dreiecke, aussen, gBox, zTop, true);
  addRingFlaeche(dreiecke, aussen, gBox, 0, false);
     if (document.getElementById('oeseCheck').checked) {
    const f = parseFloat(oeseFaseRegler.value);
    const wandX = -breite / 2, zOeseUnten = zTop - 4.0;
    const oAussen = geschwungeneOesePunkte(wandX, 7.5, 18, 21);
    oAussen.push({ x: wandX + 2.0, z: 9.0 }, { x: wandX + 2.0, z: -9.0 });
    const oDeckel = geschwungeneOesePunkte(wandX, Math.max(2, 7.5 - f), Math.max(8, 18 - f * 2), 21);
    oDeckel.push({ x: wandX + 2.0, z: 9.0 - f }, { x: wandX + 2.0, z: -9.0 + f });
    const oLoch = rundeEckenPunkte(4.2, 4.2, 2.1).map(
      p => ({ x: p.x + wandX - 3.6, z: p.z })
    ).reverse();

    addWand(dreiecke, oAussen, zOeseUnten + f, zTop - f, true);
    addWand(dreiecke, oLoch, zOeseUnten, zTop, false);

    for (let i = 0; i < oAussen.length; i++) {
      const j = (i + 1) % oAussen.length;
      if (f > 0) {
        addQuad(dreiecke,
          [oDeckel[i].x, oDeckel[i].z, zTop],
          [oDeckel[j].x, oDeckel[j].z, zTop],
          [oAussen[j].x, oAussen[j].z, zTop - f],
          [oAussen[i].x, oAussen[i].z, zTop - f]
        );
        addQuad(dreiecke,
          [oAussen[i].x, oAussen[i].z, zOeseUnten + f],
          [oAussen[j].x, oAussen[j].z, zOeseUnten + f],
          [oDeckel[j].x, oDeckel[j].z, zOeseUnten],
          [oDeckel[i].x, oDeckel[i].z, zOeseUnten]
        );
      }
      addQuad(dreiecke,
        [oLoch[i].x, oLoch[i].z, zTop],
        [oLoch[j].x, oLoch[j].z, zTop],
        [oDeckel[j].x, oDeckel[j].z, zTop],
        [oDeckel[i].x, oDeckel[i].z, zTop]
      );
      addQuad(dreiecke,
        [oDeckel[i].x, oDeckel[i].z, zOeseUnten],
        [oDeckel[j].x, oDeckel[j].z, zOeseUnten],
        [oLoch[j].x, oLoch[j].z, zOeseUnten],
        [oLoch[i].x, oLoch[i].z, zOeseUnten]
      );
    }
  }

ladeStlHerunter(`fidget-basis-${reihen}x${spalten}.stl`, dreiecke);
});

document.getElementById('btnExportTasten').addEventListener('click', () => {
  const reihen = Number(reihenRegler.value), spalten = Number(spaltenRegler.value);
  const abstand = 21, dreiecke = [];

  for (let r = 0; r < reihen; r++) {
    for (let s = 0; s < spalten; s++) {
      const cx = (s - (spalten - 1) / 2) * abstand, cz = (r - (reihen - 1) / 2) * abstand;
      const oRing = rundeEckenPunkte(14, 14, 2.0).map(p => ({ x: p.x + cx, z: p.z + cz }));
      const uRing = rundeEckenPunkte(18, 18, 2.5).map(p => ({ x: p.x + cx, z: p.z + cz }));
      const iUnten = rundeEckenPunkte(13.2, 13.2, 1.8).map(p => ({ x: p.x + cx, z: p.z + cz }));
      const iOben = rundeEckenPunkte(16.2, 16.2, 2.1).map(p => ({ x: p.x + cx, z: p.z + cz }));

      for (let i = 0; i < uRing.length; i++) {
        const j = (i + 1) % uRing.length;
        addQuad(dreiecke, [oRing[i].x, oRing[i].z, 0], [oRing[j].x, oRing[j].z, 0], [uRing[j].x, uRing[j].z, 8.5], [uRing[i].x, uRing[i].z, 8.5]);
        addQuad(dreiecke, [oRing[i].x, oRing[i].z, 0], [cx, cz, 0], [cx, cz, 0], [oRing[j].x, oRing[j].z, 0]);
        addQuad(dreiecke, [iUnten[i].x, iUnten[i].z, 2.0], [iOben[i].x, iOben[i].z, 8.5], [iOben[j].x, iOben[j].z, 8.5], [iUnten[j].x, iUnten[j].z, 2.0]);
        addQuad(dreiecke, [uRing[i].x, uRing[i].z, 8.5], [uRing[j].x, uRing[j].z, 8.5], [iOben[j].x, iOben[j].z, 8.5], [iOben[i].x, iOben[i].z, 8.5]);
      }

      const schaft = rundeEckenPunkte(5.6, 5.6, 2.8).map(p => ({ x: p.x + cx, z: p.z + cz }));
      const a = 2.10, b = 0.64;
      const kreuz = [
        { x: cx - b, z: cz - a }, { x: cx + b, z: cz - a }, { x: cx + b, z: cz - b },
        { x: cx + a, z: cz - b }, { x: cx + a, z: cz + b }, { x: cx + b, z: cz + b },
        { x: cx + b, z: cz + a }, { x: cx - b, z: cz + a }, { x: cx - b, z: cz + b },
        { x: cx - a, z: cz + b }, { x: cx - a, z: cz - b }, { x: cx - b, z: cz - b }
      ];

      addWand(dreiecke, schaft, 2.0, 6.0, false);
      addWand(dreiecke, kreuz, 2.3, 6.0, true);

      for (let i = 0; i < kreuz.length; i++) {
        const j = (i + 1) % kreuz.length;
        addQuad(dreiecke, [kreuz[i].x, kreuz[i].z, 2.3], [cx, cz, 2.3], [cx, cz, 2.3], [kreuz[j].x, kreuz[j].z, 2.3]);
      }
      for (let i = 0; i < schaft.length; i++) {
        const j = (i + 1) % schaft.length;
        const k1 = kreuz.reduce((best, p) => Math.hypot(p.x - schaft[i].x, p.z - schaft[i].z) < Math.hypot(best.x - schaft[i].x, best.z - schaft[i].z) ? p : best);
        const k2 = kreuz.reduce((best, p) => Math.hypot(p.x - schaft[j].x, p.z - schaft[j].z) < Math.hypot(best.x - schaft[j].x, best.z - schaft[j].z) ? p : best);
        addQuad(dreiecke, [schaft[i].x, schaft[i].z, 6.0], [schaft[j].x, schaft[j].z, 6.0], [k2.x, k2.z, 6.0], [k1.x, k1.z, 6.0]);
      }
      for (let i = 0; i < iUnten.length; i++) {
        const j = (i + 1) % iUnten.length;
        addQuad(dreiecke, [iUnten[i].x, iUnten[i].z, 2.0], [iUnten[j].x, iUnten[j].z, 2.0], [cx, cz, 2.0], [cx, cz, 2.0]);
      }
    }
  }

  ladeStlHerunter(`fidget-tasten-${reihen}x${spalten}.stl`, dreiecke);
});

let aktuelleSprache = 'de';

const texte = {
  de: {
    spracheBtn: '🌐 EN',
    basisAn: 'Basis: AN',
    basisAus: 'Basis: AUS',
    tastenAn: 'Tasten: AN',
    tastenAus: 'Tasten: AUS',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    home: '⌂ Home',
    ansichtCad: 'Ansicht: CAD',
    ansichtRender: 'Ansicht: Render',
    druecken: 'Drücken',
    loslassen: 'Loslassen',
    dalleBadge: 'Entwickelt von <strong>DALLE.</strong>',
    inspiriert: 'Inspiriert von <strong>NANOHUMANO LABS</strong>',
    lizenz: 'Nur für den privaten 3D-Druck · Das Veröffentlichen oder Hochladen generierter Modelle ist nicht gestattet.',
    basisBtn: 'Basis (STL)',
    tastenBtn: 'Tasten (STL)',
    labels: {
      reihenRegler: 'Reihen:',
      spaltenRegler: 'Tasten pro Reihe:',
      rundungRegler: 'Abrundung:',
      hoeheRegler: 'Basis-Höhe:',
      schluesselbundCheck: 'Schlüsselanhänger-Öse',
      basisFarbe: 'Basis-Farbe:',
      tastenFarbe: 'Tasten-Farbe:'
    }
  },
  en: {
    spracheBtn: '🌐 DE',
    basisAn: 'Base: ON',
    basisAus: 'Base: OFF',
    tastenAn: 'Keys: ON',
    tastenAus: 'Keys: OFF',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    home: '⌂ Home',
    ansichtCad: 'View: CAD',
    ansichtRender: 'View: Render',
    druecken: 'Press',
    loslassen: 'Release',
    dalleBadge: 'Developed by <strong>DALLE.</strong>',
    inspiriert: 'Inspired by <strong>NANOHUMANO LABS</strong>',
    lizenz: 'For private 3D printing only · Publishing or uploading generated models is not permitted.',
    basisBtn: 'Base (STL)',
    tastenBtn: 'Keys (STL)',
    labels: {
      reihenRegler: 'Rows:',
      spaltenRegler: 'Keys per row:',
      rundungRegler: 'Corner radius:',
      hoeheRegler: 'Base height:',
      schluesselbundCheck: 'Keychain loop',
      basisFarbe: 'Base color:',
      tastenFarbe: 'Keycap color:'
    }
  }
};

let aktuelleSprache = 'de';

const texte = {
  de: {
    spracheBtn: '🌐 EN',
    basisAn: 'Basis: AN',
    basisAus: 'Basis: AUS',
    tastenAn: 'Tasten: AN',
    tastenAus: 'Tasten: AUS',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    home: '⌂ Home',
    ansichtCad: 'Ansicht: CAD',
    ansichtRender: 'Ansicht: Render',
    druecken: 'Drücken',
    loslassen: 'Loslassen',
    dalleBadge: 'Entwickelt von <strong>DALLE.</strong>',
    inspiriert: 'Inspiriert von <strong>NANOHUMANO LABS</strong>',
    lizenz: 'Nur für den privaten 3D-Druck · Das Veröffentlichen oder Hochladen generierter Modelle ist nicht gestattet.',
    basisBtn: 'Basis (STL)',
    tastenBtn: 'Tasten (STL)',
    woerter: {
      'Reihen': 'Reihen',
      'Rows': 'Reihen',
      'Tasten pro Reihe': 'Tasten pro Reihe',
      'Keys per row': 'Tasten pro Reihe',
      'Abrundung': 'Abrundung',
      'Corner radius': 'Abrundung',
      'Basis-Höhe': 'Basis-Höhe',
      'Base height': 'Basis-Höhe',
      'Schlüsselanhänger-Öse': 'Schlüsselanhänger-Öse',
      'Keychain loop': 'Schlüsselanhänger-Öse',
      'Basis-Farbe': 'Basis-Farbe',
      'Base color': 'Basis-Farbe',
      'Tasten-Farbe': 'Tasten-Farbe',
      'Keycap color': 'Tasten-Farbe'
    }
  },
  en: {
    spracheBtn: '🌐 DE',
    basisAn: 'Base: ON',
    basisAus: 'Base: OFF',
    tastenAn: 'Keys: ON',
    tastenAus: 'Keys: OFF',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    home: '⌂ Home',
    ansichtCad: 'View: CAD',
    ansichtRender: 'View: Render',
    druecken: 'Press',
    loslassen: 'Release',
    dalleBadge: 'Developed by <strong>DALLE.</strong>',
    inspiriert: 'Inspired by <strong>NANOHUMANO LABS</strong>',
    lizenz: 'For private 3D printing only · Publishing or uploading generated models is not permitted.',
    basisBtn: 'Base (STL)',
    tastenBtn: 'Keys (STL)',
    woerter: {
      'Reihen': 'Rows',
      'Rows': 'Rows',
      'Tasten pro Reihe': 'Keys per row',
      'Keys per row': 'Keys per row',
      'Abrundung': 'Corner radius',
      'Corner radius': 'Corner radius',
      'Basis-Höhe': 'Base height',
      'Base height': 'Base height',
      'Schlüsselanhänger-Öse': 'Keychain loop',
      'Keychain loop': 'Keychain loop',
      'Basis-Farbe': 'Base color',
      'Base color': 'Base color',
      'Tasten-Farbe': 'Keycap color',
      'Keycap color': 'Keycap color'
    }
  }
};

function wendeSpracheAn() {
  const t = texte[aktuelleSprache];
  document.documentElement.lang = aktuelleSprache;

  const btnSprache = document.getElementById('btnSprache');
  if (btnSprache) btnSprache.textContent = t.spracheBtn;

  const btnBasis = document.getElementById('btnBasis');
  if (btnBasis) btnBasis.textContent = btnBasis.classList.contains('aktiv') ? t.basisAn : t.basisAus;

  const btnTasten = document.getElementById('btnTasten');
  if (btnTasten) btnTasten.textContent = btnTasten.classList.contains('aktiv') ? t.tastenAn : t.tastenAus;

  const btnModus = document.getElementById('btnModus');
  if (btnModus) btnModus.textContent = document.body.classList.contains('hell') ? t.darkMode : t.lightMode;

  const btnHome = document.getElementById('btnHome');
  if (btnHome) btnHome.textContent = t.home;

  const btnRender = document.getElementById('btnRender');
  if (btnRender) {
    const istRender = btnRender.textContent.includes('Render');
    btnRender.textContent = istRender ? t.ansichtRender : t.ansichtCad;
  }

  const btnDruecken = document.getElementById('btnDruecken');
  if (btnDruecken) btnDruecken.textContent = t.druecken;

  const dalleSpan = document.querySelector('#dalleBadge span');
  if (dalleSpan) dalleSpan.innerHTML = t.dalleBadge;

  const inspSpan = document.querySelector('#inspiriertHinweis span');
  if (inspSpan) inspSpan.innerHTML = t.inspiriert;

  const lizenz = document.getElementById('lizenzHinweis');
  if (lizenz) lizenz.textContent = t.lizenz;

  const expBasis = document.getElementById('btnExportBasis');
  if (expBasis) expBasis.textContent = t.basisBtn;

  const expTasten = document.getElementById('btnExportTasten');
  if (expTasten) expTasten.textContent = t.tastenBtn;

  document.querySelectorAll('#menue label, #menue span, #menue h2, #menue h3, #menue p').forEach(el => {
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        let txt = node.textContent;
        for (const [alt, neu] of Object.entries(t.woerter)) {
          if (txt.includes(alt)) {
            txt = txt.replace(alt, neu);
            break;
          }
        }
        node.textContent = txt;
      }
    }
  });
}

document.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'btnSprache') {
    aktuelleSprache = aktuelleSprache === 'de' ? 'en' : 'de';
    wendeSpracheAn();
  } else if (e.target && ['btnBasis', 'btnTasten', 'btnModus', 'btnRender'].includes(e.target.id)) {
    setTimeout(wendeSpracheAn, 0);
  }
});
