import io
import json

d = json.load(io.open('artifacts/B03/fill.json', encoding='utf-8'))
OLD = (
    '无主语告示后接账号主人的服务范围（`for commissions`/`for custom commissions`/'
    '`for custom illustration commissions`（修饰词不限个数）/`to new clients`/`while I …`）才是资料内容；'
    '带接口/协议名限定（`for API requests`、`for gRPC requests`）或后接去向/来源介词'
    '（`for requests to the API`、`for requests from this network`）的 `requests` 是站点接口告示'
)
for s in ('148', '156', '158'):
    r = d['rows'][s]
    print(s, 'loc', r['loc'].count(OLD), 'plan', r['plan'].count(OLD))
    print('  ev_tail:', r['ev'][-100:])
