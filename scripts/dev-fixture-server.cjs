// Local-only fake Auth/PostgREST for browser verification; never reads production credentials.
const http=require('node:http'),{randomUUID}=require('node:crypto');
const uid='11111111-1111-4111-8111-111111111111',sid='22222222-2222-4222-8222-222222222222',sid2='33333333-3333-4333-8333-333333333333',eid='44444444-4444-4444-8444-444444444444';
let user={id:uid,aud:'authenticated',role:'authenticated',email:'demo-teacher@example.invalid',email_confirmed_at:'2026-01-01',created_at:'2026-01-01',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
const students=[{id:sid,user_id:uid,name:'가상학생 가',grade:'중2',pin:'0000',school_name:'가상중학교',student_phone:'',parent_phone:'',notes:'시연을 위한 가상 자료',enrolled_at:null,created_at:today},{id:sid2,user_id:uid,name:'가상학생 나',grade:'중1',pin:'0000',school_name:'가상중학교',student_phone:'',parent_phone:'',notes:'시연을 위한 가상 자료',enrolled_at:null,created_at:today}];
const tables={students,academy_settings:[{user_id:uid,academy_name:'보스턴S영어',logo_url:null,signature_url:null}],schedule_events:[{id:randomUUID(),user_id:uid,title:'중2 영어 · 문장 만들기',event_date:today,start_time:'16:00',end_time:'17:00',event_type:'class'}],homework:[{id:randomUUID(),user_id:uid,student_id:sid,title:'간접의문문 복습',due_date:today,status:'assigned',note:null,students:students[0]}],tuition_records:[],reports:[],level_test_results:[],exam_assignments:[{id:randomUUID(),user_id:uid,exam_id:eid,student_id:sid,absent:false,students:students[0]}],exams:[{id:eid,user_id:uid,title:'중2 문장 확인평가',exam_date:today,total_questions:4,max_score:20,exam_type:'problem'}],exam_results:[{id:randomUUID(),user_id:uid,exam_id:eid,student_id:sid,exam_title:'중2 문장 확인평가',score:15,max_score:20,exam_date:today,students:students[0]}],exam_questions:[],wrong_answer_records:[],notifications:[],questions:[],question_sets:[],passages:[],school_profiles:[],api_usage_logs:[]};
const payload=()=>({access_token:[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub:uid,exp:Math.floor(Date.now()/1000)+86400,role:'authenticated',aud:'authenticated',iat:Math.floor(Date.now()/1000)})).toString('base64url'),'local-test-only'].join('.'),token_type:'bearer',expires_in:86400,expires_at:Math.floor(Date.now()/1000)+86400,refresh_token:'local-test-refresh',user});
const initialTables=JSON.parse(JSON.stringify(tables));
http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:4500');res.setHeader('Access-Control-Allow-Origin','http://127.0.0.1:4501');res.setHeader('Access-Control-Allow-Headers','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS');res.setHeader('Access-Control-Expose-Headers','Content-Range');res.setHeader('Content-Type','application/json');
 if(req.method==='OPTIONS'){res.end();return}
 let raw='';for await(const chunk of req)raw+=chunk;let body={};try{body=JSON.parse(raw||'{}')}catch{}
 const send=(data,status=200)=>{res.statusCode=status;res.end(req.method==='HEAD'?undefined:JSON.stringify(data))};
 if(url.pathname==='/test/session'){send(payload());return}
 if(url.pathname==='/test/reset'){for(const key of Object.keys(tables))delete tables[key];Object.assign(tables,structuredClone(initialTables));user.user_metadata={};send({reset:true});return}
 if(url.pathname.startsWith('/auth/v1/')){if(url.pathname.includes('/token'))send(payload());else if(url.pathname.endsWith('/user')){if(req.method==='PUT')user={...user,user_metadata:{...user.user_metadata,...body.data}};send(user)}else send({});return}
 if(url.pathname.startsWith('/storage/v1/')){send([]);return}
 const table=url.pathname.split('/')[3],source=tables[table]||[];
 const matches=row=>[...url.searchParams].every(([key,v])=>{
  if(['select','order','offset','limit','or','on_conflict'].includes(key))return true;const dot=v.indexOf('.'),op=v.slice(0,dot),value=v.slice(dot+1),rv=row[key];
  if(op==='eq')return String(rv)===value;if(op==='is')return value==='null'?rv==null:String(rv)===value;if(op==='not')return value==='is.null'?rv!=null:true;
  if(op==='lt')return rv!=null&&String(rv)<value;if(op==='lte')return rv!=null&&String(rv)<=value;if(op==='gte')return rv!=null&&String(rv)>=value;if(op==='in')return value.slice(1,-1).split(',').includes(String(rv));return true;
 });
 let rows=source.filter(matches);
 if(req.method==='POST'){const added=(Array.isArray(body)?body:[body]).map(r=>({id:randomUUID(),created_at:new Date().toISOString(),...r}));tables[table]=[...source,...added];rows=added}
 if(req.method==='PATCH'){rows=rows.map(r=>Object.assign(r,body))}
 if(req.method==='DELETE'){tables[table]=source.filter(r=>!matches(r));rows=[]}
 const total=rows.length;res.setHeader('Content-Range',`0-${Math.max(0,total-1)}/${total}`);
 const offset=Number(url.searchParams.get('offset')||0),limit=Number(url.searchParams.get('limit')||1000);rows=rows.slice(offset,offset+limit);
 const object=String(req.headers.accept).includes('vnd.pgrst.object');send(object?(rows[0]??null):rows);
}).listen(4500,'127.0.0.1',()=>process.stdout.write('Local synthetic backend ready on 127.0.0.1:4500\n'));
