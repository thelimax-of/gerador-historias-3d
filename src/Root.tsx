import React from 'react';
import { Composition, staticFile, type CalculateMetadataFunction } from 'remotion';
import { Documentario, duracaoEmFrames } from './Documentario';
import { Historia, duracaoHistoria } from './historia/Historia';
import { FPS } from './tema';
import type { Dados } from './tipos';

async function ler<T>(arq: string, padrao?: T): Promise<T> {
  const r = await fetch(staticFile(arq));
  if (!r.ok) {
    if (padrao !== undefined) return padrao;
    throw new Error(`Não achei public/${arq}. Rode antes: npm run sincronizar -- <slug>`);
  }
  return r.json();
}

const metadados = (duracao: (d: Dados) => number): CalculateMetadataFunction<Record<string, unknown>> => async ({ props }) => {
  const slug = String(props.slug);
  const base = `projetos/${slug}`;
  const d: Dados = {
    slug,
    roteiro: await ler(`${base}/roteiro.json`),
    tempos: await ler(`${base}/tempos.json`),
    midia: await ler(`${base}/midia.json`, {}),
  };
  const horizontal = d.roteiro.formato === 'horizontal';
  return { props: d as unknown as Record<string, unknown>, durationInFrames: duracao(d), width: horizontal ? 1920 : 1080, height: horizontal ? 1080 : 1920 };
};

export const Root: React.FC = () => (
  <>
    <Composition id="Historia" component={Historia as unknown as React.FC<Record<string, unknown>>} fps={FPS} width={1080} height={1920} durationInFrames={300}
      defaultProps={{ slug: 'parceiro-de-jogo' }} calculateMetadata={metadados(duracaoHistoria)} />
    <Composition id="Documentario" component={Documentario as unknown as React.FC<Record<string, unknown>>} fps={FPS} width={1080} height={1920} durationInFrames={300}
      defaultProps={{ slug: 'exemplo' }} calculateMetadata={metadados(duracaoEmFrames)} />
  </>
);
