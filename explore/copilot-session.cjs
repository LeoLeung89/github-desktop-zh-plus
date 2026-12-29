'use strict'
const path=require('path'),{pathToFileURL}=require('url')
async function run(){
 const dir=path.resolve(__dirname,'../copilot')
 const {CopilotClient,RuntimeConnection}=await import(pathToFileURL(path.join(dir,'copilot-sdk/index.js')))
 const client=new CopilotClient({connection:RuntimeConnection.forStdio({path:path.join(dir,'prebuilds',process.platform+'-'+process.arch,'copilot-runtime')}),mode:'empty',baseDirectory:process.cwd(),workingDirectory:process.cwd(),useLoggedInUser:true,logLevel:'none'})
 try{
  let prompt='';process.stdin.setEncoding('utf8')
  for await(const data of process.stdin)prompt+=data
  const request=JSON.parse(prompt)
  await client.start()
  const status=await client.getAuthStatus()
  if(!status.isAuthenticated)return {error:'Copilot 未登录，请先检查 GitHub CLI 或 Copilot 登录。'}
  const session=await client.createSession({availableTools:[],onPermissionRequest:async()=>({kind:'reject'}),workingDirectory:process.cwd()})
  const response=await session.sendAndWait(request,100000)
  return {result:response?.data?.content}
 }finally{await client.stop()}
}
run().catch(e=>({error:/quota|billing|limit/i.test(e.message)?'Copilot 额度或请求次数受限，请检查账号方案。':/auth|403|401/i.test(e.message)?'Copilot 授权失败，请检查 GitHub 登录及 Copilot 权限。':'Copilot SDK 未能返回结果，请检查客户端版本与网络。'})).then(v=>console.log(JSON.stringify(v)))
