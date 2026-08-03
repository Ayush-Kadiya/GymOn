import { useCallback, useEffect, useState } from 'react';
import { getJSON, sendJSON } from './api';

export type CrudConfig = {
  listPath: string;
  createPath: string;
  updatePath: string;
  deletePath: string;
};

export function useCrud<T extends { id: number }>(cfg: CrudConfig) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true); setError('');
    getJSON<T[]>(cfg.listPath).then(setRows).catch((e) => setError((e as Error).message)).finally(() => setLoading(false));
  }, [cfg.listPath]);
  useEffect(() => { load(); }, [load]);

  const create = async (data: Record<string, unknown>) => sendJSON(cfg.createPath, 'POST', data);
  const update = async (id: number, data: Record<string, unknown>) => sendJSON(cfg.updatePath, 'PUT', { id, ...data });
  const remove = async (id: number) => sendJSON(cfg.deletePath, 'DELETE', { id });

  return { rows, loading, error, reload: load, create, update, remove };
}
