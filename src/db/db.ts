import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Chapa, Fita, Rascunho } from '../types';
import { CATALOGO_CHAPAS, CATALOGO_FITAS } from '../data/catalogo';

// Serviço do IndexedDB (100% local, sem servidor).

interface Esquema extends DBSchema {
  chapas: { key: string; value: Chapa };
  fitas: { key: string; value: Fita };
  estado: { key: string; value: Rascunho };
}

let promessa: Promise<IDBPDatabase<Esquema>> | null = null;

function banco(): Promise<IDBPDatabase<Esquema>> {
  if (!promessa) {
    promessa = openDB<Esquema>('marcenaria-db', 1, {
      upgrade(d) {
        d.createObjectStore('chapas', { keyPath: 'id' });
        d.createObjectStore('fitas', { keyPath: 'id' });
        d.createObjectStore('estado');
      },
    });
  }
  return promessa;
}

function ordenar<T extends { id: string }>(lista: T[], base: { id: string }[]): T[] {
  const pos = new Map(base.map((b, i) => [b.id, i] as const));
  return [...lista].sort((a, b) => (pos.get(a.id) ?? 999) - (pos.get(b.id) ?? 999));
}

/** Cria o catálogo padrão na primeira abertura (não mexe se já existir). */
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
}

export async function listarChapas(): Promise<Chapa[]> {
  return ordenar(await (await banco()).getAll('chapas'), CATALOGO_CHAPAS);
}

export async function listarFitas(): Promise<Fita[]> {
  return ordenar(await (await banco()).getAll('fitas'), CATALOGO_FITAS);
}

export async function salvarChapa(c: Chapa): Promise<void> {
  await (await banco()).put('chapas', c);
}

export async function salvarFita(f: Fita): Promise<void> {
  await (await banco()).put('fitas', f);
}

/** Volta todos os preços para os valores do catálogo inicial. */
export async function restaurarPadrao(): Promise<void> {
  const d = await banco();
  const tx = d.transaction(['chapas', 'fitas'], 'readwrite');
  await tx.objectStore('chapas').clear();
  await tx.objectStore('fitas').clear();
  await Promise.all([
    ...CATALOGO_CHAPAS.map((c) => tx.objectStore('chapas').put(c)),
    ...CATALOGO_FITAS.map((f) => tx.objectStore('fitas').put(f)),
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
