import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/index.mjs'
import {training,empty} from './training.mjs'

test('partial sessions preserve exact load and cannot be saved twice',()=>{
  const state=empty()
  const post=(path,body)=>training(state,'POST',path,body)
  const w=post('workouts',{name:'Plan'})
  const d=post('workouts/'+w.id+'/days',{name:'A'})
  post('days/'+d.id+'/exercises',{name:'Curl',sets:2,setData:[
    {reps:3,weight:12.5,completed:true},{reps:4,weight:15,completed:false}]})
  const path='workouts/'+w.id+'/days/'+d.id+'/complete'
  assert.equal(post(path).totalVolume,37.5)
  assert.equal(state.logs[0].sets,1)
  assert.throws(()=>post(path),/Complete a set/)
  assert.equal(state.sessions.length,1)
})
test('same origin account flow and persisted workout',async t=>{
  process.env.SUPABASE_URL='https://example.invalid'
  process.env.SUPABASE_PUBLISHABLE_KEY='test'
  const user={id:'a',email:'a@example.invalid',created_at:new Date().toISOString()}
  let stored=[]
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    const route=new URL(url).pathname
    if(route==='/auth/v1/signup') return Response.json(user)
    if(route==='/auth/v1/token') return Response.json({user,access_token:'test',refresh_token:'refresh',expires_in:3600})
    assert.equal(init.headers.Authorization,'Bearer test')
    if(route==='/auth/v1/user') return Response.json(user)
    if(route==='/auth/v1/logout') return new Response(null,{status:204})
    assert.equal(route,'/rest/v1/training')
    if(init.method==='POST') stored=[{revision:1,...JSON.parse(init.body)}]
    return Response.json(stored)
  })
  const host='demo.invalid',cookies={}
  async function call(method,path,body,origin='https://'+host){
    const res={code:200,status(code){this.code=code;return this},json(data){return {...this,data}},end(){return this},
      setHeader(key,values){if(key==='Set-Cookie') for(const value of values){
        assert.match(value,/Secure; HttpOnly/)
        const [k,v]=value.split(';')[0].split('=')
        cookies[k]=v
      }}}
    return handler({url:'/api?route='+path,method,body,cookies,headers:{host,origin}},res)
  }
  const input={email:user.email,password:'synthetic'}
  assert.equal((await call('POST','auth/register',input)).code,202)
  assert.equal((await call('GET','workouts')).code,401)
  assert.equal((await call('POST','auth/login',input)).data.user.id,'a')
  assert.equal((await call('GET','auth/me')).data.user.id,'a')
  assert.equal((await call('POST','workouts',{name:'A'})).data.id,1)
  assert.equal((await call('GET','workouts')).data[0].name,'A')
  assert.equal((await call('DELETE','data/reset',{},'https://other.invalid')).code,403)
  assert.equal((await call('POST','auth/logout')).code,204)
  assert.equal((await call('GET','workouts')).code,401)
})
