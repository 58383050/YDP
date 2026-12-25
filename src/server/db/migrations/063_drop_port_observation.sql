-- 仪表盘精简后不再依赖 port_observation 流水表，统一改为内存态实时观测。
DROP INDEX IF EXISTS idx_observation_conflict;
DROP INDEX IF EXISTS idx_observation_exit;
DROP INDEX IF EXISTS idx_observation_node;
DROP INDEX IF EXISTS idx_observation_collection;
DROP INDEX IF EXISTS idx_port_observation_port_ts;
DROP TABLE IF EXISTS port_observation;
