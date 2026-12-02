// seq 946⑤ 夹具：在真实 main.js 子进程内接管唯一出网通道（undici 全局 dispatcher），
// 使默认生产配置的 https://www.pixiv.net 请求落到本地假响应，并记录实际请求路径。
// 只服务测试；不在产品路径上，产品代码不知道本文件存在。
import fs from 'node:fs';
import { MockAgent, setGlobalDispatcher } from 'undici';

const agent = new MockAgent();
agent.enableNetConnect();

const observe = process.env.R275_TEST_OBSERVE_FILE;
const userPath = `/ajax/user/18026?full=1`;
const profileHtml = '<!DOCTYPE html><html><head>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026","name":"\\u753b\\u5e08\\u7532"}}}\'>'
  + '</head><body></body></html>';
const pool = agent.get('https://www.pixiv.net');
pool
  .intercept({ path: '/users/18026' })
  .reply(
    200,
    () => {
      if (observe) {
        fs.appendFileSync(observe, `${JSON.stringify({ host: 'www.pixiv.net', path: '/users/18026' })}\n`);
      }
      return profileHtml;
    },
    {
      headers: {
        'content-type': 'text/html',
      },
    },
  )
  .persist();
pool
  .intercept({ path: userPath })
  .reply(200, () => ({ error: false, body: { userId: 18026, name: '\u753b\u5e08\u7532' } }), {
    headers: { 'content-type': 'application/json' },
  })
  .persist();

setGlobalDispatcher(agent);
