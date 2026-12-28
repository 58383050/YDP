use super::*;

// @state-holder Account display contains no grants. Only the login module owns a session.
#[derive(Default)]
pub(super) struct Accounts {
    data: Value,
    platform: Option<String>,
    remove: Option<(String, String, String)>,
}

impl Accounts {
    pub(super) fn cancel_remove(&mut self) -> bool {
        self.remove.take().is_some()
    }
    pub(super) fn open(&mut self, site: Option<&str>) {
        self.platform = site.map(str::to_owned);
        self.remove = None;
        self.data = Value::Null;
    }
    pub(super) fn loaded(&mut self, data: Value) {
        self.data = data;
    }
}

pub(super) fn read(writer: &storage::Writer, action: &[String]) -> Result<Value> {
    let mut pixiv = Vec::new();
    let verified = if let [op, site, uid, id] = action
        && op == "revoke"
    {
        let (site, uid, id) = (site.clone(), uid.clone(), id.parse::<i64>()?);
        writer.submit(true, move |db| {
            let n = db.execute(
                "UPDATE platform_account SET status='disabled'
                 WHERE id=? AND upper(platform)=? AND account_uid=? AND status='active'
                 AND NOT EXISTS(SELECT 1 FROM gallery_account_health WHERE account_id=platform_account.id)",
                (id, site, uid),
            )?;
            if n != 1 {
                return Err("账号已变更，请刷新后重试".into());
            }
            db.execute("DELETE FROM port_account WHERE saved_account_id=?", [id])?;
            db.execute("DELETE FROM platform_credential WHERE account_id=?", [id])?;
            Ok(())
        })?.recv()??;
        None
    } else if let [op, site, uid] = action
        && matches!(op.as_str(), "enable" | "disable")
    {
        let (site, uid) = (site.clone(), uid.clone());
        let status = if op == "enable" { "active" } else { "disabled" };
        writer
            .submit(true, move |db| {
                let n = db.execute(
                    "UPDATE platform_account SET status=? WHERE upper(platform)=? AND account_uid=?
                AND id IN (SELECT account_id FROM gallery_account_health)",
                    (status, site, uid),
                )?;
                if n != 1 {
                    return Err("账号已变更，请刷新后重试".into());
                }
                Ok(())
            })?
            .recv()??;
        None
    } else if let [op, id] = action && op == "pixiv" {
        pixiv = storage::verify_pixiv(writer, id.parse()?)?;
        None
    } else if let [op, id] = action && op == "probe" {
        storage::verify_gallery(writer, id.parse()?)?;
        None
    } else if action.is_empty() {
        None
    } else {
        r275_lab::login::execute(action)?
    };
    let db = crate::sample::reader()?;
    let mut q = db.prepare(
        "SELECT upper(a.platform),account_uid,platform_username,a.status,
            CASE WHEN h.login_state='valid' AND h.checked_at<unixepoch('now','-30 minutes')
            THEN 'unknown' ELSE h.login_state END,a.id
        FROM platform_account a LEFT JOIN gallery_account_health h ON h.account_id=a.id
        UNION ALL SELECT 'Y',account_uid,username,'active',NULL,NULL FROM port_account
            WHERE saved_account_id IS NULL AND account_uid IS NOT NULL
        ORDER BY 1,2",
    )?;
    let mut rows=q.query_map([],|r|Ok(json!({
        "site":r.get::<_,String>(0)?,"uid":r.get::<_,String>(1)?,"name":r.get::<_,String>(2)?,
        "id":r.get::<_,Option<i64>>(5)?,"status":r.get::<_,String>(3)?,"health":r.get::<_,Option<String>>(4)?
    })))?.collect::<rusqlite::Result<Vec<_>>>()?;
    for (id,revision) in r275_lab::login::bindings()? {
        let uid = id.to_string();
        rows.push(json!({"site":"BILIBILI","uid":uid,"revision":revision,"native":true,"verified":verified==Some(id)}));
    }
    Ok(json!({"accounts":rows,"pixiv":pixiv,"removed":action.first().is_some_and(|v|v=="forget" || v=="revoke")}))
}

pub(super) fn show(g: &mut Gallery, ui: &mut egui::Ui) {
    let m = &mut g.management;
    let state = &mut m.accounts;
    let mut request = None;
    if ui.button("刷新账号状态").clicked() {
        request = Some(vec!["accounts".into()]);
    }
    if state.data["pixiv"].as_array().is_some_and(|ports| !ports.is_empty()) {
        ui.label(format!("Pixiv 已校验 {}", state.data["pixiv"]));
    }
    if state.data["removed"] == true {
        ui.label("已移除本机授权，远端账号未变更");
    }
    for row in r275_lab::SITES.lines() {
        let fields = row.split('\t').collect::<Vec<_>>();
        let site = fields[0];
        if fields[1] == "Unavailable" {
            continue;
        }
        ui.separator();
        let title = ui.horizontal_wrapped(|ui| {
            ui.strong(site);
            if site == "BILIBILI" {
                if ui.button("登录 Bilibili").clicked() {
                    request = Some(vec!["accounts".into(), site.into()]);
                }
            } else {
                ui.weak(match fields[4] {
                    "port-only" => "账号按出口绑定，原生授权尚未接通",
                    "manual-key" => "尚无自动授权的 API 密钥交付通道",
                    "request-token-required" | "registered-client-required" => {
                        "缺少已登记的 OAuth 客户端"
                    }
                    _ => "尚未接通原生隔离授权",
                });
            }
        });
        if state.platform.as_deref() == Some(site) {
            title.response.scroll_to_me(Some(egui::Align::Min));
            state.platform = None;
        }
        for (position, account) in state.data["accounts"]
            .as_array()
            .into_iter()
            .flatten()
            .filter(|a| a["site"] == site)
            .enumerate()
        {
            let uid = account["uid"].as_str().unwrap_or_default();
            let name = account["name"].as_str().unwrap_or_default();
            let native = account["native"] == true;
            let revoke = matches!(site, "P" | "D")
                && account["id"].is_number()
                && account["health"].is_null()
                && account["status"] == "active";
            let revision = if native {
                account["revision"].as_str().unwrap().to_owned()
            } else {
                account["id"].to_string()
            };
            let identity = (site.to_owned(), uid.to_owned(), revision);
            let status = if native {
                if account["verified"] == true && m.error.is_empty() {
                    "已验证"
                } else {
                    "已保存 · 待校验"
                }
            } else if account["status"] == "disabled" {
                "已停用"
            } else {
                match account["health"].as_str() {
                    Some("valid") => "上次校验有效",
                    Some("lapsed") => "登录已失效",
                    _ => "状态未知",
                }
            };
            ui.push_id((site, uid, position), |ui| {
                ui.horizontal_wrapped(|ui| {
                    ui.label(format!("{uid}  {name}"));
                    if native {
                        ui.weak("本机授权");
                    }
                    ui.weak(status);
                    if native {
                        if ui.button("校验").clicked() {
                            request = Some(vec![
                                "accounts".into(),
                                "check".into(),
                                site.into(),
                                uid.into(),
                            ]);
                        }
                        if ui.button("重新登录").clicked() {
                            request = Some(vec!["accounts".into(), site.into(), uid.into()]);
                        }
                    } else if site == "P" && revoke {
                        if ui.button("校验").clicked() {
                            request = Some(vec!["accounts".into(), "pixiv".into(), account["id"].to_string()]);
                        }
                    } else if account["health"].is_string() {
                        let disabled = account["status"] == "disabled";
                        if !disabled && matches!(site, "WEIBO" | "DEVIANTART" | "SKEB")
                            && ui.button("校验").clicked()
                        {
                            request = Some(vec!["accounts".into(), "probe".into(), account["id"].to_string()]);
                        }
                        if ui.button(if disabled { "启用" } else { "停用" }).clicked() {
                            request = Some(vec![
                                "accounts".into(),
                                if disabled { "enable" } else { "disable" }.into(),
                                site.into(),
                                uid.into(),
                            ]);
                        }
                    }
                    if (native || revoke) && ui.button("移除授权").clicked() {
                        state.remove = Some(identity.clone());
                    }
                });
                if state.remove.as_ref() == Some(&identity) {
                    ui.label(format!("移除本机 {site} 账号 {uid} 的授权？"));
                    ui.horizontal(|ui| {
                        if ui.button("取消").clicked() {
                            state.remove = None;
                        }
                        if ui.button("确认移除").clicked() {
                            request = Some(vec![
                                "accounts".into(),
                                if native { "forget" } else { "revoke" }.into(),
                                site.into(),
                                uid.into(),
                                identity.2.clone(),
                            ]);
                            state.remove = None;
                        }
                    });
                }
            });
        }
    }
    if let Some(args) = request {
        m.run(&g.runtime, args);
    }
}
