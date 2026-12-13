import { empty, training } from '../shared/training.mjs'

const safe = ({id,email,created_at}) => ({user:{id,email,createdAt:created_at}})
const site = 'https://app.drdfitness.co.uk'
const cookie = (name,value,ttl) =>
  `__Host-drd-${name}=${encodeURIComponent(value)}; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=${ttl}`

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  const error = (status,message) => res.status(status).json({message})
  const base = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if(!base || !key) return error(503,'Account service is not configured')
  const {method,headers,body={}} = req
  if(method!=='GET' && headers.origin!=='https://'+headers.host) return error(403,'Invalid origin')
  const url = new URL(req.url,site)
  const path = url.searchParams.get('route') ?? url.pathname.replace(/^\/api\//,'')
  const call = (route,method,body,token) => fetch(base+route,{
    method, signal:AbortSignal.timeout(9000),
    headers:{apikey:key,'Content-Type':'application/json',Prefer:'return=representation',
      ...(token?{Authorization:'Bearer '+token}:{})},
    body:body===undefined?undefined:JSON.stringify(body)
  })
  const auth = (action,body,token,verb='POST') => call('/auth/v1/'+action,verb,body,token)
  function setSession(session){
    res.setHeader('Set-Cookie',[
      cookie('access',session?.access_token??'',session?.expires_in??0),
      cookie('refresh',session?.refresh_token??'',session?2592000:0)
    ])
  }
  try {
    let token=req.cookies?.['__Host-drd-access']
    const refresh=req.cookies?.['__Host-drd-refresh']
    if(method==='POST' && path==='auth/logout'){
      setSession(null)
      if(token) await auth('logout?scope=local',undefined,token)
      return res.status(204).end()
    }
    if(method==='POST' && (path==='auth/register'||path==='auth/login')){
      const signup=path==='auth/register'
      const {email,password}=body
      if(typeof email!=='string'||typeof password!=='string'||password.length<8)
        return error(400,'Enter your email and a password of at least eight characters.')
      const response=await auth(signup?'signup?redirect_to='+encodeURIComponent(site+'/login'):'token?grant_type=password',{email,password})
      const session=await response.json()
      if(!response.ok) return error(response.status,session.msg||session.error_description||'Account request failed')
      if(!session.access_token) return res.status(202).json({confirmation:true})
      setSession(session)
      return res.json(safe(session.user))
    }
    if(method==='POST'&&path==='auth/forgot-password'){
      const result=await auth('recover?redirect_to='+encodeURIComponent(site+'/reset-password'),{email:body.email})
      if(!result.ok) return error(400,'Could not request a reset. Please try again later.')
      return res.json({message:'Check your email for a reset link.'})
    }
    if(method==='POST'&&path==='auth/reset-password'){
      if(!body.token||typeof body.newPassword!=='string'||body.newPassword.length<8) return error(400,'Invalid reset details')
      const result=await auth('user',{password:body.newPassword},body.token,'PUT')
      if(!result.ok) return error(400,'Request a new reset link and try again.')
      setSession(null)
      return res.json({message:'Password updated. Please sign in.'})
    }
    if(!token&&refresh){
      const result=await auth('token?grant_type=refresh_token',{refresh_token:refresh})
      if(!result.ok) {
        if(result.status===400||result.status===401) setSession(null)
        return error(result.status===400?401:result.status,'Unable to refresh session')
      }
      const session=await result.json()
      token=session.access_token
      setSession(session)
    }
    if(!token) return error(401,'Sign in to continue')
    if(path==='auth/me'&&method==='GET'){
      const user=await auth('user',undefined,token,'GET')
      if(!user.ok) return error(user.status===403?401:user.status,'Session unavailable')
      return res.json(safe(await user.json()))
    }

    // RLS limits the query to the caller. Never accept a user ID from the browser.
    const table='/rest/v1/training'
    for(let attempt=0;attempt<4;attempt++){
      const read=await call(table+'?select=revision,state','GET',undefined,token)
      if(!read.ok) return error(read.status,'Cannot load training data')
      const [row]=await read.json()
      const state=row?.state??empty()
      let result
      try { result=training(state,method,path,body,url.searchParams.get('q')??'') }
      catch(e){return error(e.message==='Missing record'?404:400,e.message==='Complete a set first'?e.message:'Invalid training request')}
      if(method==='GET') return res.json(result)
      const write=row
        ?await call(table+'?revision=eq.'+row.revision+'&select=revision','PATCH',{revision:row.revision+1,state},token)
        :await call(table+'?select=revision','POST',{state},token)
      if(write.status===409&&!row) continue
      if(!write.ok) return error(write.status,'Unable to save training data')
      if(!(await write.json()).length) continue
      return result===undefined?res.status(204).end():res.json(result)
    }
    return error(409,'Workout changed. Refresh and retry.')
  } catch {
    return error(503,'Unable to reach the account service. Please try again.')
  }
}
