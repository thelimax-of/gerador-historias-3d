// Material "desenho animado": sombreamento em 3 faixas (toon) + contorno escuro.
import React from 'react';
import * as THREE from 'three';
import { Outlines } from '@react-three/drei';

const grad = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = THREE.NearestFilter;
grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;

export const CONTORNO = '#241a14';
type V3 = [number, number, number];

// Uma peça: geometria (filho) + cor. Ex.: <M cor="#f00" pos={[0,1,0]}><boxGeometry args={[1,1,1]} /></M>
export const M: React.FC<{
  cor: string;
  pos?: V3;
  rot?: V3;
  esc?: V3 | number;
  contorno?: number | false; // espessura do contorno em pixels (padrão 4.5)
  brilho?: string; // cor emissiva (janelas acesas, telas)
  intensidade?: number;
  sombra?: boolean;
  children: React.ReactNode;
}> = ({ cor, pos, rot, esc, contorno = 4.5, brilho, intensidade = 1, sombra = true, children }) => (
  <mesh position={pos} rotation={rot} scale={esc} castShadow={sombra} receiveShadow>
    {children}
    <meshToonMaterial color={cor} gradientMap={grad} emissive={brilho ?? '#000000'} emissiveIntensity={brilho ? intensidade : 0} />
    {contorno !== false && <Outlines thickness={contorno} color={CONTORNO} />}
  </mesh>
);

// cópia de um vetor com variação, para espalhar objetos sem repetição exata
export const aleatorio = (semente: number) => {
  let s = semente * 9301 + 49297;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
};
