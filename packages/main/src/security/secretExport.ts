import type { SecretExportScope, Site } from '@vela-ftp/shared';

/** Un sitio con sus secretos ya descifrados. Solo vive el tiempo de la operación. */
export interface SiteWithSecrets {
  site: Site;
  password: string | null;
  passphrase: string | null;
}

export type ExportFormat = 'csv' | 'json';

/** El formato lo decide la extensión que el usuario eligió en el diálogo de guardar. */
export function exportFormatOf(filePath: string): ExportFormat {
  return filePath.toLowerCase().endsWith('.json') ? 'json' : 'csv';
}

/** Texto para el portapapeles con todo lo necesario para entrar a mano. */
export function accessText({ site, password, passphrase }: SiteWithSecrets): string {
  const lines = [
    `Sitio: ${site.name}`,
    `Protocolo: ${site.protocol}`,
    `Servidor: ${site.host}:${site.port}`,
    `Usuario: ${site.username}`,
  ];
  if (password !== null) lines.push(`Contraseña: ${password}`);
  if (site.keyPath) lines.push(`Clave privada: ${site.keyPath}`);
  if (passphrase !== null) lines.push(`Passphrase: ${passphrase}`);
  return lines.join('\n');
}

function csvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

interface Row {
  [column: string]: string | number | null;
}

function rowOf(entry: SiteWithSecrets, scope: SecretExportScope): Row {
  const { site, password, passphrase } = entry;
  if (scope === 'passwords') {
    return { name: site.name, password, passphrase };
  }
  return {
    name: site.name,
    protocol: site.protocol,
    host: site.host,
    port: site.port,
    username: site.username,
    password,
    keyPath: site.keyPath,
    passphrase,
  };
}

/**
 * Serializa los sitios con secretos. En `passwords` solo salen el nombre (para
 * saber de cuál es cada una) y los secretos; en `full`, los datos de acceso.
 * El CSV lleva BOM para que Excel respete las tildes.
 */
export function buildSecretExport(entries: SiteWithSecrets[], scope: SecretExportScope, format: ExportFormat): string {
  const rows = entries.map((e) => rowOf(e, scope));
  if (format === 'json') return `${JSON.stringify(rows, null, 2)}\n`;
  const columns = COLUMNS[scope];
  const lines = [columns.join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c] ?? null)).join(','))];
  return `﻿${lines.join('\r\n')}\r\n`;
}

const COLUMNS: Record<SecretExportScope, string[]> = {
  passwords: ['name', 'password', 'passphrase'],
  full: ['name', 'protocol', 'host', 'port', 'username', 'password', 'keyPath', 'passphrase'],
};
