use napi::{
    bindgen_prelude::{Either3, Null, Uint8Array},
    Env, Error, JsObject, Result,
};
use napi_derive::napi;
use rusqlite::{
    params_from_iter,
    types::{Value, ValueRef},
    Connection, OpenFlags,
};

fn sql_error(error: rusqlite::Error) -> Error {
    Error::from_reason(error.to_string())
}

// @state-holder One WAL snapshot connection per foreground reader isolate.
// The writer owns schema migrations and journal mode. Never create a missing database.
#[napi]
pub struct Reader {
    connection: Option<Connection>,
}

impl Reader {
    fn db(&self) -> Result<&Connection> {
        self.connection
            .as_ref()
            .ok_or_else(|| Error::from_reason("database is not open"))
    }
}

#[napi]
impl Reader {
    #[napi(constructor)]
    pub fn open(file: String, settings: String) -> Result<Self> {
        let db = Connection::open_with_flags(file, OpenFlags::SQLITE_OPEN_READ_ONLY)
            .map_err(sql_error)?;
        db.execute_batch(&settings).map_err(sql_error)?;
        db.set_prepared_statement_cache_capacity(128);
        Ok(Self {
            connection: Some(db),
        })
    }

    #[napi]
    pub fn close(&mut self) {
        self.connection.take();
    }

    #[napi]
    pub fn exec(&self, sql: String) -> Result<()> {
        self.db()?.execute_batch(&sql).map_err(sql_error)
    }

    #[napi(getter)]
    pub fn is_transaction(&self) -> Result<bool> {
        Ok(!self.db()?.is_autocommit())
    }

    #[napi]
    pub fn location(&self) -> Result<String> {
        Ok(self.db()?.path().unwrap_or_default().to_owned())
    }

    #[napi]
    pub fn query(
        &self,
        env: Env,
        sql: String,
        args: Vec<Either3<f64, String, Null>>,
        first: bool,
    ) -> Result<Vec<JsObject>> {
        let mut stmt = self.db()?.prepare_cached(&sql).map_err(sql_error)?;
        let params = args.into_iter().map(|arg| match arg {
            Either3::A(n) => Value::Real(n),
            Either3::B(s) => Value::Text(s),
            Either3::C(_) => Value::Null,
        });
        let mut rows = stmt.query(params_from_iter(params)).map_err(sql_error)?;
        let mut result = Vec::new();
        while let Some(row) = rows.next().map_err(sql_error)? {
            let mut obj = env.create_object()?;
            for i in 0..row.as_ref().column_count() {
                let name = row.as_ref().column_name(i).map_err(sql_error)?;
                match row.get_ref(i).map_err(sql_error)? {
                    ValueRef::Null => obj.set_named_property(name, Null)?,
                    ValueRef::Real(n) => obj.set_named_property(name, n)?,
                    ValueRef::Integer(n) if n.unsigned_abs() < 1 << 53 => {
                        obj.set_named_property(name, n as f64)?
                    }
                    ValueRef::Integer(_) => {
                        return Err(Error::from_reason("Integer exceeds JavaScript safe range"))
                    }
                    ValueRef::Text(bytes) => obj.set_named_property(
                        name,
                        env.create_string(&String::from_utf8_lossy(bytes))?,
                    )?,
                    ValueRef::Blob(bytes) => {
                        obj.set_named_property(name, Uint8Array::new(bytes.to_vec()))?
                    }
                }
            }
            result.push(obj);
            if first {
                break;
            }
        }
        Ok(result)
    }
}
