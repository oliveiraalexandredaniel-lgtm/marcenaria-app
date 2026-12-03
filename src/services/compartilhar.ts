// Ações do navegador: copiar, baixar e compartilhar.

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Alternativa para navegadores sem permissão da área de transferência
    try {
      const area = document.createElement('textarea');
      area.value = texto;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

export function baixarTxt(nomeArquivo: string, texto: string): void {
  // BOM no começo para o Windows abrir com acentos corretos
  const blob = new Blob(['﻿', texto], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export type ResultadoCompartilhar = 'compartilhado' | 'whatsapp' | 'cancelado';

/** Web Share API; sem ela, abre o WhatsApp pelo link wa.me. */
export async function compartilharWhatsApp(texto: string): Promise<ResultadoCompartilhar> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text: texto });
      return 'compartilhado';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelado';
      // qualquer outro erro: cai no link do WhatsApp
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank');
  return 'whatsapp';
}
