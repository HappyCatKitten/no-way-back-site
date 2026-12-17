import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const board='outputs/storyboard-ai-edit/'
const json=p=>JSON.parse(fs.readFileSync(p))
const w={}
for(const path of [board+'data.js','site-assets/studio/data.js'])runInNewContext(fs.readFileSync(path,'utf8'),{window:w})
const d=json(board+'shots.json'), p=json(board+'revisions/r68/plan.json')
const old=JSON.parse(execFileSync('git',['show',p.source+':'+board+'shots.json'],{maxBuffer:10e6}))
assert.equal(JSON.stringify(w.STORYBOARD),JSON.stringify(d))
const ids=x=>x.shots.map(s=>[s.id,s.start,s.end,s.image])
assert.deepEqual(ids(old),ids(d))
assert.equal(d.shots.length,138)
assert.equal(d.lyrics.length,46)
assert.equal(w.NWB_STUDIO.lyrics.length,46)
assert.equal(p.guides.length,8)
assert.deepEqual(p.sequences.flatMap(g=>g.ids),d.shots.map(s=>s.id))
const covered=new Set()
for(const [i,s] of d.shots.entries()){
 const t=w.NWB_STUDIO.shots[i], q=p.shots[i]
 assert.equal(q.id,s.id)
 assert.equal(t.id,s.id)
 assert.equal(t.videoPrompt,q.prompt)
 assert.equal(s.production['9_generation'].videoPrompt,q.prompt)
 assert.ok(fs.readFileSync('site-assets/studio/recipes/'+s.id+'.txt','utf8').includes(q.prompt))
 assert.ok(q.firstFrame && q.exitPose)
 for(const r of t.references)assert(fs.existsSync(r.path),r.path)
 for(const l of d.lyrics)if(l.start<s.end&&l.end>s.start){
  assert(q.prompt.includes(l.text),s.id+' lost lyric '+l.cue)
  covered.add(l.cue)
 }
 if(q.guide)assert.equal(q.prompt,p.guides.find(g=>g.take===q.guide).prompt)
 if(i)assert.equal(q.review.frameIn,p.shots[i-1].review.frameOut+1)
}
assert.equal(covered.size,46)
assert.equal(p.shots.at(-1).review.frameOut,6558)
const prompt=id=>p.shots.find(s=>s.id===id).prompt
assert.equal(prompt('S091'),prompt('S092'))
assert(prompt('S092').includes("I'm not coming back"))
for(const id of ['S051C','S052','S053','S054'])assert(prompt(id).includes('diagonal aisle') && prompt(id).includes('fingertip height'))
for(const id of ['S051','S051B','S051C','S052','S053','S054']){
 const shot=p.shots.find(s=>s.id===id)
 assert(shot.prompt.includes('one standard cabinet width'))
 assert(shot.references.includes('revisions/r68/approach.png'))
 assert.equal(shot.inputImages[0],'revisions/r68/approach.png')
 assert(!shot.inputImages.includes(d.shots.find(x=>x.id==='S051C').image))
 if(id==='S051C'||id==='S052'){
  assert.equal(shot.inputImages[1],'revisions/r68/arcade.png')
  assert(shot.camera.includes('both marquees absolutely fixed'))
 }
}
for(const q of p.shots.filter(s=>s.start>=168.95)){
 const stage=!!q.guide||['S095','S095B'].includes(q.id)
 assert(q.review.sheet.endsWith(stage?'03-popstar-dress-v2.png':'02-blue-dress-v3.png'),q.id)
 assert(q.inputImages.includes(q.review.sheet))
 for(const path of q.inputImages)assert(fs.existsSync(board+path)&&q.references.includes(path),path)
 if(q.start>=198&&q.end-q.start>2.2){
  assert(q.inputImages.some(p=>p.endsWith('01-heroine-face.png')),q.id)
  assert(q.inputImages.some(p=>p.endsWith('02-heroine-profile-hair.png')),q.id)
  assert(q.prompt.includes('character sheet'),q.id)
 }
}
assert(prompt('S022').includes('work side of the bench'))
assert(prompt('S023').includes('open corner'))
assert.equal(p.shots.filter(s=>s.review.study).length,4)
assert(prompt('S038').includes('fan blades'))
assert(prompt('S043').includes('eyes open'))
const manifest=json('site-manifest.json')
for(const f of manifest.files){
 const bytes=fs.readFileSync(f.path)
 assert.equal(bytes.length,f.bytes)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,f.path)
}
console.log('Verified all original times, artwork paths, 138 prompts and studio exports, 46 lyric cues, frame coverage and',manifest.files.length,'file checksums.')
