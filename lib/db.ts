import pg from 'pg'

pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number)
pg.types.setTypeParser(pg.types.builtins.DATE, String) // mantém 'AAAA-MM-DD', sem fuso

const g = globalThis as { pool?: pg.Pool }
export const pool = (g.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 }).on('error', console.error))

export const sql = async <T extends pg.QueryResultRow>(texto: string, valores?: unknown[]) =>
  (await pool.query<T>(texto, valores)).rows

// Cada item roda uma única vez, na ordem. Para mudar o banco, acrescente um item; nunca edite os antigos.
const MIGRACOES = [
  `
  create table veiculo (
    id int generated always as identity primary key,
    nome text not null,
    tipo text not null check (tipo in ('carro', 'moto')),
    placa text,
    ano int,
    odometro int not null default 0 check (odometro >= 0)
  );
  create table abastecimento (
    id int generated always as identity primary key,
    veiculo_id int not null references veiculo on delete cascade,
    data date not null,
    odometro int not null check (odometro > 0),
    litros numeric(7,3) not null check (litros > 0),
    preco numeric(6,3) not null check (preco > 0),
    total numeric(10,2) not null generated always as (round(litros * preco, 2)) stored,
    combustivel text not null,
    tanque_cheio boolean not null default true
  );
  create index on abastecimento (veiculo_id, data);
  create table lembrete (
    id int generated always as identity primary key,
    veiculo_id int not null references veiculo on delete cascade,
    nome text not null,
    categoria text not null,
    intervalo_km int check (intervalo_km > 0),
    intervalo_meses int check (intervalo_meses > 0),
    ultimo_km int not null,
    ultima_data date not null,
    check (intervalo_km is not null or intervalo_meses is not null)
  );
  create index on lembrete (veiculo_id);
  create table servico (
    id int generated always as identity primary key,
    veiculo_id int not null references veiculo on delete cascade,
    lembrete_id int references lembrete on delete set null,
    data date not null,
    descricao text not null,
    categoria text not null,
    odometro int check (odometro > 0),
    local text,
    valor numeric(10,2) not null check (valor >= 0)
  );
  create index on servico (veiculo_id, data);
  create index on servico (lembrete_id);
  create table config (
    id boolean primary key default true check (id),
    segredo text not null default gen_random_uuid()::text || gen_random_uuid()::text,
    token text not null default 'veiculos_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    ferramentas_off text[] not null default '{}'
  );
  insert into config default values;
  `,
]

export async function migrar() {
  const c = await pool.connect()
  try {
    await c.query('begin')
    await c.query('select pg_advisory_xact_lock(7267)') // dois contêineres subindo juntos no deploy
    await c.query('create table if not exists migracao (n int primary key, em timestamptz not null default now())')
    const { rows } = await c.query('select coalesce(max(n), 0) as n from migracao')
    for (let n = rows[0].n; n < MIGRACOES.length; n++) {
      await c.query(MIGRACOES[n])
      await c.query('insert into migracao (n) values ($1)', [n + 1])
    }
    await c.query('commit')
  } catch (e) {
    await c.query('rollback').catch(() => {})
    throw e
  } finally {
    c.release()
  }
}
