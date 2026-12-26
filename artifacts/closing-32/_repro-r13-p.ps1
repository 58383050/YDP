@'
import assert from 'node:assert/strict';
import {classifyObservation} from './src/server/account-health/probe-verdict.js';
const origin='https://www.pixiv.net';
const accountUid='18026';
const json=JSON.stringify({user:{18026:{userId:accountUid}}});
const regular=json.replaceAll('"','&quot;');
const cases=[
 ['literalWithSvg',json,'<svg viewBox="0 0 1 1"/>','success'],
 ['standardUppercaseQuote',json.replaceAll('"','&QUOT;'),'','success'],
 ['nonEntityMixedQuote',json.replaceAll('"','&QuOt;'),'','uncertain'],
 ['attributeLegacyBeforeColon',regular.replace('&quot;user&quot;:','&quot;user&quot:'),'','success'],
 ['attributeLegacyBeforeLetter',regular.replace('&quot;user','&quotuser'),'','uncertain'],
 ['attributeLegacyBeforeEquals',regular.replace('&quot;user','&quot=user'),'','uncertain'],
 ['doubleEncodedQuote',json.replaceAll('"','&amp;QUOT;'),'','uncertain'],
 ['unclosedSvg',json,'<svg>','uncertain'],
];
for (const [name,content,svg,expected] of cases) {
 const paths=[];
 const result=await classifyObservation({
  status:200,finalUrl:origin+'/users/'+accountUid,headers:{contentType:'text/html'},
  body:'<html><body>'+svg+'<meta name="preload-data" content=\''+content+'\'></body></html>',
 },{
  platform:'P',accountUid,baseUrl:origin,isHomepage:true,
  fetchGet(url){
   paths.push(new URL(url).pathname+new URL(url).search);
   return {ok:true,status:200,body:{error:false,body:{userId:18026}}};
  },
 });
 console.log(name,result.verdict,result.reason,JSON.stringify(paths));
 assert.equal(result.verdict,expected);
 assert.deepEqual(paths,expected==='success'?['/ajax/user/18026?full=1']:[]);
}
'@ | node --input-type=module -
