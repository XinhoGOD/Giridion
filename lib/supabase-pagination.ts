/** PostgREST defaults to a 1,000-row response limit. Keep bulk jobs complete. */
export async function fetchAllRows<T = any>(
  supabase: any,
  table: string,
  columns: string,
  configure?: (query: any) => any,
): Promise<T[]> {
  const pageSize = 1000;
  const rows: T[] = [];

  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from(table).select(columns);
    if (configure) query = configure(query);
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < pageSize) return rows;
  }
}
