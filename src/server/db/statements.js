export function createStatements(db) {
  const statements = new Map();
  function statement(sql) {
    let prepared = statements.get(sql);
    if (!prepared) {
      prepared = db.prepare(sql);
      if (statements.size === 128) statements.delete(statements.keys().next().value);
      statements.set(sql, prepared);
    }
    return prepared;
  }
  return {
    one: (sql, ...args) => statement(sql).get(...args),
    all: (sql, ...args) => statement(sql).all(...args),
    run: (sql, ...args) => statement(sql).run(...args),
  };
}
