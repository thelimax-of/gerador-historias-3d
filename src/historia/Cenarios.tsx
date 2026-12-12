// Cenários e objetos de cena, todos com formas simples e o mesmo traço cartoon.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { M, aleatorio } from './toon';

type V3 = [number, number, number];

// telhado de duas águas (prisma triangular)
const geoTelhado = (() => {
  const s = new THREE.Shape();
  s.moveTo(-1, 0); s.lineTo(0, 0.6); s.lineTo(1, 0); s.lineTo(-1, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
})();

export const Casa: React.FC<{ pos: V3; rot?: number; cor: string; telhado?: string; noite?: boolean; varanda?: boolean }> = ({ pos, rot = 0, cor, telhado = '#5a4a44', noite, varanda = true }) => {
  const W = 5, H = 3, D = 4;
  const vidro = noite ? '#ffd27a' : '#bfe3f2';
  const janela = (x: number, y: number) => (
    <group position={[x, y, D / 2 + 0.03]}>
      <M cor="#f4f1ea" contorno={3}><boxGeometry args={[1.0, 0.9, 0.08]} /></M>
      <M cor={vidro} pos={[0, 0, 0.05]} brilho={noite ? '#ffb347' : undefined} intensidade={0.9} contorno={false}><boxGeometry args={[0.8, 0.7, 0.02]} /></M>
      <M cor="#f4f1ea" pos={[0, 0, 0.07]} contorno={false}><boxGeometry args={[0.05, 0.7, 0.02]} /></M>
    </group>
  );
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <M cor={cor} pos={[0, H / 2, 0]}><boxGeometry args={[W, H, D]} /></M>
      <mesh geometry={geoTelhado} position={[0, H, 0]} scale={[W / 2 + 0.35, 2.2, D + 0.6]} castShadow>
        <meshToonMaterial color={telhado} />
      </mesh>
      <M cor="#3f6ea8" pos={[0, 0.95, D / 2 + 0.03]}><boxGeometry args={[0.95, 1.9, 0.08]} /></M>
      <M cor="#e3c35a" pos={[0.3, 0.95, D / 2 + 0.1]} contorno={false}><sphereGeometry args={[0.05, 8, 8]} /></M>
      {janela(-1.6, 1.6)}
      {janela(1.6, 1.6)}
      {varanda && (
        <>
          <M cor="#efe9de" pos={[0, 0.15, D / 2 + 0.9]}><boxGeometry args={[W - 0.4, 0.3, 1.8]} /></M>
          <M cor="#efe9de" pos={[0, 0.05, D / 2 + 2.0]}><boxGeometry args={[1.4, 0.1, 0.5]} /></M>
          {[-1, 1].map((l) => <M key={l} cor="#f4f1ea" pos={[(W / 2 - 0.4) * l, 1.4, D / 2 + 1.65]}><boxGeometry args={[0.14, 2.3, 0.14]} /></M>)}
          <M cor={telhado} pos={[0, 2.6, D / 2 + 0.9]}><boxGeometry args={[W - 0.1, 0.14, 2.0]} /></M>
        </>
      )}
    </group>
  );
};

export const Arvore: React.FC<{ pos: V3; esc?: number; cor?: string; t?: number }> = ({ pos, esc = 1, cor = '#4f9a45', t = 0 }) => {
  const vento = Math.sin(t * 1.3 + pos[0]) * 0.035 + Math.sin(t * 3.1 + pos[0] * 2) * 0.012;
  return (
    <group position={pos} scale={esc}>
      <M cor="#7a5232" pos={[0, 0.8, 0]}><cylinderGeometry args={[0.15, 0.2, 1.6, 8]} /></M>
      <group position={[0, 1.5, 0]} rotation={[vento * 0.4, 0, vento]}>
        <M cor={cor} pos={[0, 0.6, 0]} esc={1 + Math.sin(t * 2 + pos[0]) * 0.015}><sphereGeometry args={[0.95, 14, 12]} /></M>
        <M cor={cor} pos={[0.55, 0.3, 0.2]}><sphereGeometry args={[0.6, 12, 10]} /></M>
        <M cor={cor} pos={[-0.5, 0.25, -0.1]}><sphereGeometry args={[0.65, 12, 10]} /></M>
      </group>
    </group>
  );
};

// nuvens fofas que atravessam o céu devagar
const Nuvem: React.FC<{ pos: V3; esc: number }> = ({ pos, esc }) => (
  <group position={pos} scale={esc}>
    {[[0, 0, 0, 1.4], [1.3, -0.2, 0.2, 1.0], [-1.3, -0.25, 0, 1.05], [0.5, 0.6, -0.2, 0.95], [-0.6, 0.45, 0.1, 0.85]].map(([x, y, z, r], i) => (
      <M key={i} cor="#ffffff" pos={[x, y, z]} contorno={3} sombra={false}><sphereGeometry args={[r, 14, 12]} /></M>
    ))}
  </group>
);

// passarinho batendo as asas
const Passaro: React.FC<{ pos: V3; t: number }> = ({ pos, t }) => {
  const asa = Math.sin(t * 14) * 0.7;
  return (
    <group position={pos}>
      <M cor="#3b3b4a" contorno={false} sombra={false}><sphereGeometry args={[0.12, 8, 8]} /></M>
      {[-1, 1].map((l) => (
        <group key={l} rotation={[0, 0, asa * l]}>
          <M cor="#3b3b4a" pos={[0.22 * l, 0, 0]} contorno={false} sombra={false}><boxGeometry args={[0.38, 0.03, 0.16]} /></M>
        </group>
      ))}
    </group>
  );
};

export const Pinheiro: React.FC<{ pos: V3; esc?: number }> = ({ pos, esc = 1 }) => (
  <group position={pos} scale={esc}>
    <M cor="#6b4a2e" pos={[0, 0.4, 0]}><cylinderGeometry args={[0.12, 0.15, 0.8, 6]} /></M>
    {[0, 1, 2].map((i) => <M key={i} cor="#2f6b3c" pos={[0, 1.2 + i * 0.75, 0]}><coneGeometry args={[1.1 - i * 0.28, 1.4, 8]} /></M>)}
  </group>
);

export const Cerca: React.FC<{ pos: V3; largura: number; rot?: number }> = ({ pos, largura, rot = 0 }) => {
  const n = Math.floor(largura / 0.35);
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <M cor="#f6f3ee" pos={[0, 0.55, 0]} contorno={2.5}><boxGeometry args={[largura, 0.08, 0.05]} /></M>
      <M cor="#f6f3ee" pos={[0, 0.25, 0]} contorno={2.5}><boxGeometry args={[largura, 0.08, 0.05]} /></M>
      {Array.from({ length: n }, (_, i) => (
        <M key={i} cor="#f6f3ee" pos={[-largura / 2 + 0.17 + i * 0.35, 0.42, 0.04]} contorno={2.5}><boxGeometry args={[0.12, 0.85, 0.04]} /></M>
      ))}
    </group>
  );
};

export const Poste: React.FC<{ pos: V3; aceso?: boolean }> = ({ pos, aceso }) => (
  <group position={pos}>
    <M cor="#3d4a3a" pos={[0, 1.8, 0]}><cylinderGeometry args={[0.07, 0.1, 3.6, 8]} /></M>
    <M cor={aceso ? '#ffe9a8' : '#f2ecd8'} pos={[0, 3.75, 0]} brilho={aceso ? '#ffd36b' : undefined} intensidade={1.5}><sphereGeometry args={[0.28, 12, 12]} /></M>
    {aceso && <pointLight position={[0, 3.5, 0]} intensity={6} distance={7} color="#ffcf7a" />}
  </group>
);

// rua de subúrbio: casas ao fundo, cercas, calçada, asfalto (eixo x = ao longo da rua; a câmera olha para -z)
export const Rua: React.FC<{ noite?: boolean; semente?: number; t?: number }> = ({ noite, semente = 3, t = 0 }) => {
  const r = aleatorio(semente);
  const cores = ['#e9c46a', '#8ecae6', '#f4a261', '#b5c99a', '#e5989b', '#cdb4db'];
  return (
    <group>
      <M cor={noite ? '#2f5a37' : '#7dbb5b'} pos={[0, -0.05, -6]} contorno={false}><boxGeometry args={[80, 0.1, 24]} /></M>
      <M cor={noite ? '#8d877e' : '#dcd5c8'} pos={[0, 0.02, 3]} contorno={false}><boxGeometry args={[80, 0.08, 2.4]} /></M>
      <M cor={noite ? '#2c2c33' : '#4b4c55'} pos={[0, 0, 8]} contorno={false}><boxGeometry args={[80, 0.06, 7.5]} /></M>
      {Array.from({ length: 20 }, (_, i) => <M key={i} cor="#f2c94c" pos={[-38 + i * 4, 0.04, 8]} contorno={false}><boxGeometry args={[1.6, 0.02, 0.18]} /></M>)}
      {[-18, -9, 0, 9, 18].map((x, i) => (
        <group key={x}>
          <Casa pos={[x, 0, -5]} cor={cores[(i + semente) % cores.length]} noite={noite} />
          <Cerca pos={[x - 2.6, 0, 1.6]} largura={3.4} />
          <Cerca pos={[x + 2.6, 0, 1.6]} largura={3.4} />
          <M cor="#cfc6b6" pos={[x, 0.03, 0.6]} contorno={false}><boxGeometry args={[1.4, 0.06, 2.4]} /></M>
          {r() > 0.3 && <Arvore pos={[x + 4.5, 0, -1.5]} esc={0.9 + r() * 0.4} t={t} />}
          {r() > 0.5 && <Pinheiro pos={[x - 4.4, 0, -3.5]} esc={1 + r() * 0.4} />}
        </group>
      ))}
      {!noite && [[-30, 16, -45, 2.2], [-8, 19, -50, 2.8], [14, 15, -42, 2], [34, 18, -48, 2.5], [-50, 17, -46, 2.4]].map(([x, y, z, e], i) => (
        <Nuvem key={i} pos={[((x + t * (0.5 + i * 0.12) + 60) % 120) - 60, y, z]} esc={e} />
      ))}
      {!noite && [0, 1, 2].map((i) => (
        <Passaro key={i} pos={[((t * 2.2 + i * 1.6 + 20) % 60) - 30 + i * 0.8, 9 + i * 0.6 + Math.sin(t * 1.5 + i) * 0.4, -12 - i]} t={t + i * 0.3} />
      ))}
      {noite && Array.from({ length: 60 }, (_, i) => {
        const h = (n: number) => { const x = Math.sin(i * 77.7 + n * 31.1) * 43758.5; return x - Math.floor(x); };
        const brilho = 0.6 + 0.4 * Math.sin(t * (1 + h(4) * 3) + i);
        return <M key={i} cor="#fff7d6" pos={[h(1) * 120 - 60, 10 + h(2) * 25, -45 - h(3) * 10]} esc={0.5 + brilho * 0.6} brilho="#fff7d6" intensidade={brilho} contorno={false} sombra={false}><sphereGeometry args={[0.12, 6, 6]} /></M>;
      })}
      <Poste pos={[-4.5, 0, 2.2]} aceso={noite} />
      <Poste pos={[13.5, 0, 2.2]} aceso={noite} />
    </group>
  );
};

export const Mesa: React.FC<{ pos: V3; cor?: string }> = ({ pos, cor = '#c89a68' }) => (
  <group position={pos}>
    <M cor={cor} pos={[0, 0.75, 0]}><boxGeometry args={[1.8, 0.08, 0.9]} /></M>
    {[[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]].map(([x, z], i) => (
      <M key={i} cor={cor} pos={[x, 0.37, z]}><boxGeometry args={[0.07, 0.75, 0.07]} /></M>
    ))}
  </group>
);

export const Console: React.FC<{ pos?: V3; rot?: V3; esc?: number }> = ({ pos, rot, esc = 1 }) => (
  <group position={pos} rotation={rot} scale={esc}>
    <M cor="#2a2a2e"><boxGeometry args={[0.5, 0.12, 0.34]} /></M>
    <M cor="#8a5a34" pos={[0, -0.02, 0.172]} contorno={false}><boxGeometry args={[0.5, 0.06, 0.01]} /></M>
    <M cor="#111" pos={[0.08, 0.065, -0.04]} contorno={false}><boxGeometry args={[0.18, 0.02, 0.08]} /></M>
    <M cor="#d14b3c" pos={[-0.16, 0.07, 0.08]} contorno={false}><cylinderGeometry args={[0.025, 0.025, 0.03, 10]} /></M>
  </group>
);

export const Caixa: React.FC<{ pos: V3; cor?: string; esc?: V3 }> = ({ pos, cor = '#c9a074', esc = [0.5, 0.35, 0.4] }) => (
  <M cor={cor} pos={pos}><boxGeometry args={esc} /></M>
);

// joguinho rodando na TV: chão rolando, bonequinho pulando obstáculos
const JogoNaTela: React.FC<{ t: number }> = ({ t }) => {
  const px = (x: number, y: number, w: number, h: number, cor: string, k: string | number) => (
    <M key={k} cor={cor} pos={[x, 1.35 + y, 0.085]} brilho={cor} intensidade={0.9} contorno={false} sombra={false}><boxGeometry args={[w, h, 0.005]} /></M>
  );
  const fase = (t * 0.55) % 1;
  const pulo = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (fase - 0.35) / 0.3)))) * 0.28;
  return (
    <>
      {px(0, -0.4, 1.74, 0.16, '#3e8e41', 'chao')}
      {Array.from({ length: 6 }, (_, i) => px(((i * 0.35 - t * 0.6) % 1.75 + 1.75) % 1.75 - 0.86, -0.35, 0.12, 0.04, '#58b05c', 'g' + i))}
      {px(((0.9 - t * 0.2) % 2 + 2) % 2 - 0.9, 0.3, 0.3, 0.1, '#ffffff', 'nuvem')}
      {px(-0.45, -0.22 + pulo, 0.12, 0.16, '#ff5a4e', 'heroi')}
      {px(-0.43, -0.17 + pulo, 0.04, 0.04, '#ffffff', 'olho')}
      {px(0.8 - fase * 1.9, -0.25, 0.1, 0.13, '#6b3fa0', 'inimigo')}
      {Array.from({ length: 3 }, (_, i) => px(0.2 + i * 0.12, 0.05 + Math.sin(t * 4 + i) * 0.02, 0.05, 0.05, '#ffd23f', 'm' + i))}
    </>
  );
};

// texto sendo digitado na tela da TV (mensagens, nomes, avisos)
const TelaComTexto: React.FC<TextoTela & { t: number }> = ({ texto, n, cor, fundo, fonte, t }) => {
  const { canvas, tex } = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 1400; cv.height = 800;
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    return { canvas: cv, tex: tx };
  }, []);
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width, H = canvas.height;
  const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.7);
  g.addColorStop(0, fundo); g.addColorStop(1, '#000000');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const linhas = texto.split('\n');
  const maior = Math.max(...linhas.map((l) => l.length));
  const tam = Math.min(170, Math.floor((W * 0.86) / (maior * 0.66)), Math.floor((H * 0.7) / linhas.length / 1.15));
  ctx.font = `900 ${tam}px ${fonte}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = cor; ctx.shadowBlur = 28;
  ctx.fillStyle = cor;
  let resta = n;
  const y0 = H / 2 - ((linhas.length - 1) * tam * 1.15) / 2;
  linhas.forEach((l, i) => {
    const vis = l.slice(0, Math.max(0, resta));
    resta -= l.length;
    const largura = ctx.measureText(l).width;
    ctx.textAlign = 'left';
    ctx.fillText(vis, W / 2 - largura / 2, y0 + i * tam * 1.15);
    if (resta < 0 && resta > -l.length - 1 && Math.floor(t * 3) % 2 === 0) {
      ctx.fillRect(W / 2 - largura / 2 + ctx.measureText(vis).width + 8, y0 + i * tam * 1.15 - tam * 0.4, tam * 0.45, tam * 0.8);
    }
  });
  if (n >= texto.length && Math.floor(t * 2.5) % 2 === 0) {
    ctx.fillRect(W / 2 + ctx.measureText(linhas.at(-1)!).width / 2 + 10, y0 + (linhas.length - 1) * tam * 1.15 - tam * 0.4, tam * 0.45, tam * 0.8);
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  tex.needsUpdate = true;
  return (
    <mesh position={[0, 1.35, 0.081]}>
      <planeGeometry args={[1.75, 1.0]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

// poeirinha flutuando na luz
const Poeira: React.FC<{ t: number; cor: string }> = ({ t, cor }) => (
  <>
    {Array.from({ length: 26 }, (_, i) => {
      const h = (n: number) => { const x = Math.sin(i * 51.3 + n * 17.9) * 43758.5; return x - Math.floor(x); };
      const y = 0.4 + ((h(2) * 3 + t * (0.05 + h(5) * 0.08)) % 3);
      return <M key={i} cor={cor} pos={[h(1) * 6 - 2.5 + Math.sin(t * 0.5 + i) * 0.2, y, h(3) * 5 - 3]} brilho={cor} intensidade={0.8} contorno={false} sombra={false}><sphereGeometry args={[0.009, 6, 6]} /></M>;
    })}
  </>
);

// cômodo: piso, duas paredes, janela; mobília "quarto" (cama) ou "sala" (sofá); TV com brilho
export type TextoTela = { texto: string; n: number; cor: string; fundo: string; fonte: string };
export const Comodo: React.FC<{ noite?: boolean; mobilia?: 'quarto' | 'sala'; tv?: string; t: number; telaTexto?: TextoTela }> = ({ noite, mobilia = 'quarto', tv, t, telaTexto }) => {
  const parede = noite ? '#46507e' : '#e9d8b8';
  const tela = telaTexto?.fundo ?? tv ?? (noite ? '#9fd8ff' : '#2a2f3a');
  const pisca = tv ? 0.8 + 0.25 * Math.sin(t * 7) * Math.sin(t * 2.3) : 0;
  return (
    <group>
      <M cor={noite ? '#7b5a42' : '#b98559'} pos={[0, -0.05, 0]} contorno={false}><boxGeometry args={[12, 0.1, 10]} /></M>
      {/* luz de teto */}
      <pointLight position={[0, 3.6, 0.5]} intensity={noite ? 4 : 22} distance={14} color={noite ? '#8fa0ff' : '#fff1d6'} />
      <M cor={parede} pos={[0, 2, -5]} contorno={false} sombra={false}><boxGeometry args={[12, 4, 0.2]} /></M>
      <M cor={parede} pos={[-6, 2, 0]} contorno={false} sombra={false}><boxGeometry args={[0.2, 4, 10]} /></M>
      <M cor={parede} pos={[6, 2, 0]} contorno={false} sombra={false}><boxGeometry args={[0.2, 4, 10]} /></M>
      <M cor={parede} pos={[0, 2, 5]} contorno={false} sombra={false}><boxGeometry args={[12, 4, 0.2]} /></M>
      <M cor={noite ? '#3a3f5c' : '#f3ead9'} pos={[0, 4, 0]} contorno={false} sombra={false}><boxGeometry args={[12, 0.1, 10]} /></M>
      {/* porta e estante na parede de trás (aparecem quando a câmera olha para o sofá) */}
      <M cor="#8a5a3a" pos={[-3.5, 1.05, 4.88]}><boxGeometry args={[1.0, 2.1, 0.08]} /></M>
      <group position={[3, 0, 4.7]}>
        <M cor="#7a5236" pos={[0, 1.1, 0]}><boxGeometry args={[1.6, 2.2, 0.4]} /></M>
        {[0.5, 1.2, 1.9].map((y, i) => <M key={y} cor={['#d1605b', '#4e9ad1', '#f2c14e'][i]} pos={[-0.3 + i * 0.25, y, -0.22]}><boxGeometry args={[0.18, 0.45, 0.06]} /></M>)}
      </group>
      {/* janela no fundo */}
      <group position={[-3, 2.3, -4.88]}>
        <M cor="#f4f1ea"><boxGeometry args={[1.8, 1.5, 0.1]} /></M>
        <M cor={noite ? '#1d2550' : '#a9dcf5'} pos={[0, 0, 0.06]} contorno={false}><boxGeometry args={[1.55, 1.25, 0.02]} /></M>
        {noite && <M cor="#fff6cf" pos={[0.4, 0.3, 0.08]} brilho="#fff2b3" intensidade={1.2} contorno={false}><circleGeometry args={[0.16, 20]} /></M>}
        <M cor="#f4f1ea" pos={[0, 0, 0.08]} contorno={false}><boxGeometry args={[0.06, 1.25, 0.02]} /></M>
      </group>
      {/* tapete e quadros */}
      <M cor={noite ? '#8e3f4a' : '#d1605b'} pos={[0.5, 0.02, 0.8]} esc={[1.5, 1, 1]} contorno={false}><cylinderGeometry args={[1.8, 1.8, 0.03, 32]} /></M>
      <M cor="#f2c14e" pos={[2.4, 2.6, -4.88]}><boxGeometry args={[0.9, 1.2, 0.06]} /></M>
      <M cor="#4e9ad1" pos={[-5.88, 2.4, 1.5]}><boxGeometry args={[0.06, 1.0, 1.4]} /></M>
      {noite && <Poeira t={t} cor="#bfe3ff" />}
      {/* rack + TV + videogame */}
      <group position={[0.5, 0, -3.9]}>
        <M cor="#6e4b32" pos={[0, 0.35, 0]}><boxGeometry args={[2.4, 0.7, 0.8]} /></M>
        <M cor="#1c1c20" pos={[0, 1.35, 0]}><boxGeometry args={[1.9, 1.15, 0.12]} /></M>
        <M cor={tela} pos={[0, 1.35, 0.07]} brilho={tv ? tela : undefined} intensidade={pisca} contorno={false}><boxGeometry args={[1.75, 1.0, 0.01]} /></M>
        <Console pos={[0.6, 0.77, 0.1]} esc={1.2} />
        {tv && <pointLight position={[0, 1.3, 1.2]} color={tela} intensity={18 * pisca} distance={9} />}
        {tv && !telaTexto && <JogoNaTela t={t} />}
        {telaTexto && <TelaComTexto {...telaTexto} t={t} />}
      </group>
      {mobilia === 'quarto' ? (
        <group position={[-3.6, 0, 1.2]}>
          <M cor="#8a6242" pos={[0, 0.3, 0]}><boxGeometry args={[2.0, 0.6, 3.2]} /></M>
          <M cor="#4a7fc1" pos={[0, 0.66, 0.35]}><boxGeometry args={[2.04, 0.16, 2.4]} /></M>
          <M cor="#f5f1e6" pos={[0, 0.72, -1.15]}><boxGeometry args={[1.4, 0.2, 0.6]} /></M>
        </group>
      ) : (
        <group position={[0.5, 0, 1.9]}>
          <M cor="#c4553f" pos={[0, 0.3, 0]}><boxGeometry args={[2.8, 0.6, 1.0]} /></M>
          <M cor="#b04a36" pos={[0, 0.85, 0.42]}><boxGeometry args={[2.8, 0.9, 0.25]} /></M>
          {[-1, 1].map((l) => <M key={l} cor="#b04a36" pos={[1.45 * l, 0.6, 0]}><boxGeometry args={[0.25, 0.7, 1.0]} /></M>)}
        </group>
      )}
    </group>
  );
};

// presente embrulhado com laço
export const Presente: React.FC<{ pos?: V3; rot?: V3; esc?: number; cor?: string; laco?: string }> = ({ pos, rot, esc = 1, cor = '#e04f5f', laco = '#ffd23f' }) => (
  <group position={pos} rotation={rot} scale={esc}>
    <M cor={cor}><boxGeometry args={[0.46, 0.34, 0.38]} /></M>
    <M cor={laco} contorno={false}><boxGeometry args={[0.08, 0.345, 0.385]} /></M>
    <M cor={laco} contorno={false}><boxGeometry args={[0.465, 0.345, 0.08]} /></M>
    {[-1, 1].map((l) => <M key={l} cor={laco} pos={[0.07 * l, 0.2, 0]} rot={[0, 0, 0.6 * l]} esc={[1.3, 0.7, 0.7]}><sphereGeometry args={[0.06, 10, 10]} /></M>)}
  </group>
);

// caminhão de mudança (frente para +x); "rodando" gira as rodas pela distância percorrida
export const Caminhao: React.FC<{ pos: V3; rot?: number; cor?: string; rodando?: number }> = ({ pos, rot = 0, cor = '#3f7fbf', rodando = 0 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    <M cor="#f4f1ea" pos={[-0.9, 1.75, 0]}><boxGeometry args={[3.6, 2.4, 2.1]} /></M>
    <M cor={cor} pos={[-0.9, 1.75, 1.06]} contorno={false}><boxGeometry args={[3.0, 0.35, 0.02]} /></M>
    <M cor={cor} pos={[1.65, 1.25, 0]}><boxGeometry args={[1.5, 1.5, 2.0]} /></M>
    <M cor="#bfe3f2" pos={[2.0, 1.55, 0]} contorno={2.5}><boxGeometry args={[0.85, 0.6, 1.9]} /></M>
    <M cor="#2b2b2b" pos={[2.42, 0.72, 0]}><boxGeometry args={[0.12, 0.3, 1.9]} /></M>
    <M cor="#ffe9a8" pos={[2.45, 0.95, 0.75]} brilho="#ffe9a8" intensidade={0.6} contorno={false}><boxGeometry args={[0.04, 0.18, 0.3]} /></M>
    {[[-2.0, 1], [-2.0, -1], [0.3, 1], [0.3, -1], [1.75, 1], [1.75, -1]].map(([x, l], i) => (
      <group key={i} position={[x, 0.42, 0.95 * l]} rotation={[Math.PI / 2, 0, -rodando / 0.42]}>
        <M cor="#222"><cylinderGeometry args={[0.42, 0.42, 0.3, 16]} /></M>
        <M cor="#9a9a9a" pos={[0, 0.16 * l, 0]} contorno={false}><cylinderGeometry args={[0.18, 0.18, 0.02, 6]} /></M>
      </group>
    ))}
  </group>
);
