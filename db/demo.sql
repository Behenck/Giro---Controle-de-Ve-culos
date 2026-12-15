-- Dados de demonstração (os do protótipo). Use só em banco de teste: APAGA todos os veículos.
--   psql "$DATABASE_URL" -f db/demo.sql
begin;
truncate veiculo restart identity cascade;
insert into veiculo (nome, tipo, ano, odometro) values ('Onix 1.0 Turbo', 'carro', 2023, 36000), ('CB 300F', 'moto', 2024, 9000);
insert into abastecimento (veiculo_id, data, odometro, litros, preco, combustivel) values
 (1,'2026-01-05',38150,37.0,5.69,'Gasolina'),(1,'2026-01-20',38600,36.6,5.69,'Gasolina'),(1,'2026-02-05',39050,37.1,5.72,'Gasolina'),
 (1,'2026-02-20',39510,37.4,5.74,'Gasolina'),(1,'2026-03-12',39960,36.8,5.79,'Gasolina'),(1,'2026-03-30',40420,37.6,5.79,'Gasolina'),
 (1,'2026-04-15',40880,37.5,5.82,'Gasolina'),(1,'2026-04-30',41350,38.2,5.85,'Gasolina'),(1,'2026-05-16',41800,36.7,5.85,'Gasolina'),
 (1,'2026-06-01',42260,37.5,3.99,'Etanol'),(1,'2026-06-15',42590,38.0,5.84,'Gasolina'),(1,'2026-06-30',43060,38.1,5.79,'Gasolina'),
 (1,'2026-07-12',43560,40.3,5.77,'Gasolina'),(1,'2026-07-25',44060,40.6,5.75,'Gasolina'),
 (1,'2026-08-08',44508,38.0,5.75,'Gasolina'),(1,'2026-08-22',44966,38.2,5.77,'Gasolina'),(1,'2026-09-05',45425,37.0,5.79,'Gasolina'),
 (1,'2026-09-19',45876,37.9,5.79,'Gasolina'),(1,'2026-10-03',46341,38.1,5.80,'Gasolina'),(1,'2026-10-17',46830,38.8,5.81,'Gasolina'),
 (1,'2026-10-31',47280,37.2,5.79,'Gasolina'),(1,'2026-11-14',47768,39.7,5.92,'Gasolina'),(1,'2026-11-28',48233,36.9,5.85,'Gasolina'),
 (1,'2026-12-12',48732,38.4,5.89,'Gasolina'),
 (2,'2026-10-08',11582,7.0,5.99,'Aditivada'),(2,'2026-10-28',11805,7.1,5.99,'Aditivada'),(2,'2026-11-16',12028,7.1,5.85,'Gasolina'),
 (2,'2026-12-05',12254,7.2,5.89,'Gasolina'),(2,'2026-12-14',12480,7.2,5.89,'Gasolina');
insert into lembrete (veiculo_id, nome, categoria, intervalo_km, intervalo_meses, ultimo_km, ultima_data) values
 (1,'Troca de óleo e filtro','Óleo',10000,null,30000,'2025-03-01'),(1,'Rodízio de pneus','Pneus',10000,null,31500,'2025-04-01'),
 (1,'Pastilhas de freio','Mecânica',20000,null,16900,'2024-01-10'),(1,'Filtro do ar-condicionado','Mecânica',null,12,37000,'2025-11-27'),
 (2,'Troca de óleo','Óleo',6000,6,9000,'2026-08-02'),(2,'Kit relação','Mecânica',20000,null,0,'2024-05-10');
insert into servico (veiculo_id, lembrete_id, data, descricao, categoria, odometro, local, valor) values
 (1,null,'2026-10-02','Troca dos 2 pneus dianteiros','Pneus',46102,'Borracharia',1040),
 (1,null,'2026-07-18','Bateria 60 Ah','Elétrica',43870,'Auto elétrica',620),
 (1,2,'2026-05-05','Rodízio, alinhamento e balanceamento','Pneus',41500,'Borracharia',180),
 (1,1,'2026-03-14','Troca de óleo 5W-30 e filtro','Óleo',40000,'Oficina',389),
 (1,null,'2026-01-09','Reparo do para-choque traseiro','Reparos',38240,'Funilaria',750),
 (1,3,'2025-11-21','Pastilhas de freio dianteiras','Mecânica',36900,'Oficina',340);
commit;
