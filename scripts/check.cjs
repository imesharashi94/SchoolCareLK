const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');let errors=[];
for(const dir of ['js','functions','netlify/functions','scripts','tests'])if(fs.existsSync(path.join(root,dir)))for(const file of fs.readdirSync(path.join(root,dir)).filter(f=>/\.(?:js|cjs|mjs)$/.test(f))){const r=cp.spawnSync(process.execPath,['--check',path.join(root,dir,file)],{encoding:'utf8'});if(r.status)errors.push(r.stderr);}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
if(new Set(ids).size!==ids.length)errors.push('Duplicate HTML IDs');
for(const [,ref]of html.matchAll(/(?:src|href)="([^"#]+)"/g))if(!/^(https?:|data:)/.test(ref)&&!fs.existsSync(path.join(root,ref)))errors.push('Missing asset '+ref);
const context=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(root,'js/translations.js'),'utf8')+fs.readFileSync(path.join(root,'js/translations-workspace.js'),'utf8')+fs.readFileSync(path.join(root,'js/translations-student.js'),'utf8')+fs.readFileSync(path.join(root,'js/health-topics.js'),'utf8')+';globalThis.dict=translations;globalThis.keys=[...workspaceText,...studentText].map(x=>x[0]).concat(SchoolCareTopics.keys.map(k=>"topic_"+k),["chooseTopic"]);',context);
vm.runInContext(fs.readFileSync(path.join(root,'js/voice-clips.js'),'utf8')+';globalThis.clips=schoolCareVoiceClips;globalThis.topics=SchoolCareTopics.keys;',context);
for(const language of ['si','en','ta']){
 const d=context.dict[language],prompts=[d.kidIntro,d.kidReviewHint,d.kidNoProblem,...d.questionWelcome,...context.topics.flatMap(k=>[d.categoryIntro[k],...d.catQs[k]])];
 for(const prompt of prompts){const file=context.clips[language]?.[prompt.replace(/\s+/g,' ').trim()];if(!file||!fs.existsSync(path.join(root,'assets/voice',file)))errors.push('Missing voice prompt in '+language+': '+prompt);}
}
if(context.dict.hi||context.clips.hi||html.includes('data-lang="hi"'))errors.push('Retired Hindi language is still available');
for(const lang of ['si','en','ta'])for(const key of context.keys)if(!context.dict[lang][key])errors.push('Missing translation '+lang+':'+key);
for(const file of fs.readdirSync(path.join(root,'js'))){const s=fs.readFileSync(path.join(root,'js',file),'utf8');if(/localStorage\.setItem/.test(s)&&!['translations.js','app.js'].includes(file))errors.push('Unexpected browser persistence in '+file);}

// This file is loaded as a classic browser script, not through an npm bundler.
const configSource=fs.readFileSync(path.join(root,'js/firebase-config.js'),'utf8');
if(/^import\s/m.test(configSource)||!configSource.includes('firebaseReadyPromise')||!configSource.includes('connectFirestoreEmulator'))errors.push('Keep the shared Firebase startup code; update only firebaseConfig values.');

if(errors.length){console.error(errors.join('\n'));process.exit(1);}console.log('JavaScript syntax, local assets, unique IDs and new Sinhala/English/Tamil translations passed.');
