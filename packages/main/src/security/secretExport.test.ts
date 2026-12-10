import { describe, expect, it } from 'vitest';
import type { Site } from '@vela-ftp/shared';
import { accessText, buildSecretExport, exportFormatOf, type SiteWithSecrets } from './secretExport';

function entry(over: Partial<Site>, password: string | null, passphrase: string | null = null): SiteWithSecrets {
  const site = {
    id: 'x',
    name: 'Producción',
    protocol: 'sftp',
    host: 'ejemplo.com',
    port: 22,
    username: 'deploy',
    keyPath: null,
    ...over,
  } as Site;
  return { site, password, passphrase };
}

describe('secretExport', () => {
  it('elige el formato por la extensión', () => {
    expect(exportFormatOf('C:\\x\\a.JSON')).toBe('json');
    expect(exportFormatOf('/tmp/a.csv')).toBe('csv');
    expect(exportFormatOf('/tmp/sin-extension')).toBe('csv');
  });

  it('el texto de acceso lleva servidor, usuario y contraseña', () => {
    expect(accessText(entry({}, 'p@ss'))).toBe('Sitio: Producción\nProtocolo: sftp\nServidor: ejemplo.com:22\nUsuario: deploy\nContraseña: p@ss');
  });

  it('CSV solo contraseñas: nombre y secretos, con comillas escapadas', () => {
    const csv = buildSecretExport([entry({ name: 'Uno, "dos"' }, 'a,b"c'), entry({ name: 'Con clave' }, null, 'frase')], 'passwords', 'csv');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.slice(1)).toBe('name,password,passphrase\r\n"Uno, ""dos""","a,b""c",\r\nCon clave,,frase\r\n');
  });

  it('CSV completo incluye los datos de acceso', () => {
    const csv = buildSecretExport([entry({ keyPath: '/k/id_rsa' }, 'pw', 'frase')], 'full', 'csv');
    expect(csv.slice(1)).toBe('name,protocol,host,port,username,password,keyPath,passphrase\r\nProducción,sftp,ejemplo.com,22,deploy,pw,/k/id_rsa,frase\r\n');
  });

  it('JSON solo contraseñas no cuela datos de acceso', () => {
    const rows = JSON.parse(buildSecretExport([entry({}, 'pw')], 'passwords', 'json')) as Array<Record<string, unknown>>;
    expect(rows).toEqual([{ name: 'Producción', password: 'pw', passphrase: null }]);
  });

  it('una exportación vacía sigue teniendo cabecera', () => {
    expect(buildSecretExport([], 'passwords', 'csv').slice(1)).toBe('name,password,passphrase\r\n');
  });
});
