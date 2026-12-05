import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Chapa, Ferragem, Fita, Rascunho } from '../types';
import { CATALOGO_CHAPAS, CATALOGO_FERRAGENS, CATALOGO_FITAS } from '../data/catalogo';

// Serviço do IndexedDB (100% local, sem servidor).
// Versão 2: acrescenta a tabela "ferragens". Quem já usa o app mantém os preços de chapas e fitas.

interface Esquema extends DBSchema {
  chapas: { key: string; value: Chapa };
  fitas: { key: string; value: Fita };
  ferragens: { key: string; value: Ferragem };
  estado: { key: string; value: Rascunho };
}

let promessa: Promise<IDBPDatabase<Esquema>> | null = null;

function banco(): Promise<IDBPDatabase<Esquema>> {
  if (!promessa) {
    promessa = openDB<Esquema>('marcenaria-db', 2, {
      upgrade(d) {
        if (!d.objectStoreNames.contains('chapas')) d.createObjectStore('chapas', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('fitas')) d.createObjectStore('fitas', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('ferragens')) d.createObjectStore('ferragens', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('estado')) d.createObjectStore('estado');
      },
    });
  }
  return promessa;
}

function ordenar<T extends { id: string }>(lista: T[], base: { id: string }[]): T[] {
  const pos = new Map(base.map((b, i) => [b.id, i] as const));
  return [...lista].sort((a, b) => (pos.get(a.id) ?? 999) - (pos.get(b.id) ?? 999));
}

/** Cria o catálogo padrão na primeira abertura (não mexe no que já existir). */
export async function inicializarCatalogo(): Promise<void> {
  const d = await banco();
  if ((await d.count('chapas')) === 0) {
    const tx = d.transaction('chapas', 'readwrite');
    await Promise.all([...CATALOGO_CHAPAS.map((c) => tx.store.put(c)), tx.done]);
  }
  if ((await d.count('fitas')) === 0) {
    const tx = d.transaction('fitas', 'readwrite');
    await Promise.all([...CATALOGO_FITAS.map((f) => tx.store.put(f)), tx.done]);
  }
  if ((await d.count('ferragens')) === 0) {
    const tx = d.transaction('ferragens', 'readwrite');
    await Promise.all([...CATALOGO_FERRAGENS.map((f) => tx.store.put(f)), tx.done]);
  }
}

export async function listarChapas(): Promise<Chapa[]> {
  return ordenar(await (await banco()).getAll('chapas'), CATALOGO_CHAPAS);
}

export async function listarFitas(): Promise<Fita[]> {
  return ordenar(await (await banco()).getAll('fitas'), CATALOGO_FITAS);
}

export async function listarFerragens(): Promise<Ferragem[]> {
  return ordenar(await (await banco()).getAll('ferragens'), CATALOGO_FERRAGENS);
}

export async function salvarChapa(c: Chapa): Promise<void> {
  await (await banco()).put('chapas', c);
}

export async function salvarFita(f: Fita): Promise<void> {
  await (await banco()).put('fitas', f);
}

export async function salvarFerragem(f: Ferragem): Promise<void> {
  await (await banco()).put('ferragens', f);
}

/** Volta todos os preços para os valores do catálogo inicial. */
export async function restaurarPadrao(): Promise<void> {
  const d = await banco();
  const tx = d.transaction(['chapas', 'fitas', 'ferragens'], 'readwrite');
  await tx.objectStore('chapas').clear();
  await tx.objectStore('fitas').clear();
  await tx.objectStore('ferragens').clear();
  await Promise.all([
    ...CATALOGO_CHAPAS.map((c) => tx.objectStore('chapas').put(c)),
    ...CATALOGO_FITAS.map((f) => tx.objectStore('fitas').put(f)),
    ...CATALOGO_FERRAGENS.map((f) => tx.objectStore('ferragens').put(f)),
    tx.done,
  ]);
}

export async function salvarRascunho(r: Rascunho): Promise<void> {
  await (await banco()).put('estado', r, 'rascunho');
}

export async function carregarRascunho(): Promise<Rascunho | undefined> {
  return (await banco()).get('estado', 'rascunho');
}

export async function limparRascunho(): Promise<void> {
  await (await banco()).delete('estado', 'rascunho');
}