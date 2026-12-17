import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {beats,sequences,rules,cameras,vocals} from './continuity.mjs'
process.chdir(fileURLToPath(new URL('../outputs/storyboard-ai-edit/',import.meta.url)))
const base='8603b63dca774390a0b431dd8065a0ae7749e6c7'
const raw=execFileSync('git',['show',base+':outputs/storyboard-ai-edit/shots.json'],{maxBuffer:10e6})
const d=JSON.parse(raw),shots=d.shots
const w={}
runInNewContext(execFileSync('git',['show',base+':site-assets/studio/data.js'],{maxBuffer:10e6,encoding:'utf8'}),{window:w})
const studio=w.NWB_STUDIO
studio.cast=JSON.parse(fs.readFileSync('../../site-assets/studio/provenance.json')).cast
const save=(path,x)=>fs.writeFileSync(path,typeof x==='string'?x:JSON.stringify(x,null,2)+'\n')
const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(3).padStart(6,'0')
const time=str=>Number(str.split(':').reduce((n,t)=>n*60+Number(t),0).toFixed(3))
const lyrics=fs.readFileSync('../../media/no-way-back.en.vtt','utf8').trim().split(/\r?\n\r?\n/).slice(2).map(block=>{
 const [n,range,s]=block.split(/\r?\n/),[start,end]=range.split(' --> ').map(time)
 return {cue:Number(n),start,end,text:s.replaceAll('♪','').replaceAll('&#x27;',"'").trim()}
})
assert.equal(lyrics.length,46)
studio.lyrics=lyrics.map(l=>{
 const old=studio.lyrics.find(m=>Math.abs(m.start-l.start)<.01)
 if(!old)assert.equal(l.text,'Ooh')
 l.words=old?.words||[{word:l.text,start:l.start,end:l.end,flags:['line_requires_review']}]
 return {id:l.cue,section:old?.section||'Sustained stage note',...l}
})
const ids=shots.map(s=>s.id.slice(1)),get=id=>shots[ids.indexOf(id)]
const cueText=l=>fmt(l.start)+'–'+fmt(l.end)+' “'+l.text+'”'
const cues=(a,b)=>lyrics.filter(l=>l.start<b && l.end>a)
const status='R68 proposal · awaiting review · no generation'
const face=rules[2]
const blocks=sequences.map(([id,title,decision,observed,direction,check],i)=>{
 const members=ids.slice(ids.indexOf(id),sequences[i+1]?ids.indexOf(sequences[i+1][0]):ids.length)
 return {title,decision,observed,direction,check,ids:members.map(x=>'S'+x),start:get(id).start,end:get(members.at(-1)).end}
})
const studies={'022':'market','023':'corner','051C':'approach','052':'arcade'}
const clothes='Plum striped tee, belted dark metallic teal pleated skirt and black pouch. Keep the weighted hem at mid-thigh or just below, with the same coverage on the stairs, in the racer and at the game. Dark socks and platform Mary Janes.'
const layout='Preserve the diagonal aisle. Red-lit racer behind left, purple directory beyond, narrow orange-trimmed Street Fighter II ahead right between neighbouring cabinets. Only their edges appear. Keep the established camera side and one shared deck.'
const stall='The taller man stays on the work side of the bench, right of frame. She approaches the open end from the aisle at left. Preserve his glasses, beanie, dark hoodie, greying beard, amber task light, scope and parts drawers.'
const world='Navy slip dress, bare feet, left anklet on the near stone bank. The silver dress and black stand microphone belong only to the empty theatre. Keep the same adult heroine in both worlds.'
const stage='One adult vocalist in a silver sequin dress and gold hoops at a fixed black stand microphone. Empty theatre with amber arches. Mic below her visible lips.'
const style='Fluid hand-drawn 2D motion. Match the reference linework and indigo shadows. No captions, text overlays or new voices.'
const prep=shots.map(s=>({id:s.id,action:beats[s.id.slice(1)]||s.production['1_story'].narrativeAdvance,camera:cameras[s.id.slice(1)]||s.movement.replace(/([A-Za-z])(\d+)(mm|cm)/g,'$1 $2 $3').replace('Intimate85','Intimate 85').replace('framing from 10.', 'framing from S015B.')}))
const plans=vocals.map(([keys,start,duration,numbers,direction])=>{
 const lines=numbers.map(n=>lyrics[n-1])
 const refs=keys.map(k=>get(k).image).concat(['references/locked-characters/01-heroine-face.png','references/locked-characters/02-heroine-profile-hair.png'])
 const guard='Use the unchanged original recording as guide. Retain the breath before the first onset. Silence any neighbouring lyric in the guide handles only. Preserve the full master in the edit.'
 const text=lines.map(l=>'+'+(l.start-start).toFixed(3)+'–'+(l.end-start).toFixed(3)+' s   “'+l.text+'”').join('\n')
 const prompt=[stage,'Sing every word in this order, in exact sync with the guide audio. No omitted or added syllables.',text,direction,...keys.map(k=>prep[ids.indexOf(k)].action+' '+prep[ids.indexOf(k)].camera),face,style].join('\n')
 return {take:keys.map(k=>'S'+k).join('+'),ids:keys.map(k=>'S'+k),start,duration,lines,guard,direction,refs,prompt}
})
const packs=[]
for(const [i,s] of shots.entries()){
 const key=ids[i],v=plans.find(p=>p.ids.includes(s.id)),group=blocks.find(b=>b.ids.includes(s.id))
 const {action,camera}=prep[i],prev=prep[i-1],next=prep[i+1],p=s.production
 const lines=cues(s.start,s.end),song=lines.map(cueText).join('\n')||'Instrumental or breath'
 const first=prev?'From '+prev.id+' · '+prev.action:'Open on the city.'
 const out=next?'Into '+next.id+' · '+next.action:'End aloft at 04:33.285. No title or added fade.'
 const audio=v?v.guard+' Guide '+fmt(v.start)+' for '+v.duration+' s. '+v.direction:'Soundtrack only. No lip sync. '+song
 const isWorld=s.start>=168.95, isBreak=['095','095B'].includes(key)
 const persistence=key==='044'?'He is alone with his own bag. The Cortex remains with her behind the closed doors.':s.start>=75.5&&s.start<113.35?'Case in her right hand, entirely unpowered. Fan stationary.':s.start>=114.3&&s.start<123.75?clothes+' Alone.':s.start>=123.75&&s.start<141.2?clothes+' Friend in black palm top, denim shorts and white sneakers.':isBreak?stage:isWorld?world:'Match the approved clothing, props and room layout.'
 const acting=['037','039'].includes(key)?'Only an indistinct conversational mouth movement. No audible dialogue, no miming the lyric.':'No on-camera singing. Keep mouth movements natural.'
 const fixed=s.start>=130.77&&s.start<141.2?layout:s.start>=55.1&&s.start<64.92?stall:key==='044A'?'Correct the old still. Handle on the right.':s.start>=80.64&&s.start<111.3?'Former partners with separate personal space. She is self-assured and has moved on.':s.start>=198.287&&s.start<224?'Preserve her facial proportions and muted skin tone through the turn. Keep the colour in the environment.':s.start>=255.88?'Continuous body motion independent of the camera and ribbons. No rigid layer.':''
 const prompt=v?v.prompt:[style,persistence,action,camera,fixed,acting,'Off-camera song cue only · '+song,...(s.start>=13.3?[face]:[])].join('\n')
 const study=studies[key]?'revisions/r68/'+studies[key]+'.png':null
 const pack=[...new Map(p['9_generation'].referencePack.map(r=>[r.path,r])).values()]
 if(key==='044A')pack[0].role='Room and clothes only. Reboard with the case in her right hand before generation.'
 if(study)pack.push({path:study,role:({'022':'End of wave behind his bench.','023':'Entry at the open corner before contact.','051C':'Use for path and skirt length.','052':'Entry only. Cut to the approved controls.'})[key]+' Proposed study.'})
 const addRef=(path,role)=>{if(!pack.some(r=>r.path===path))pack.push({path,role})}
 if(s.start>=114.3&&s.start<141.2)addRef('revisions/r17/arcade-outfit-reference.png','Costume reference. Keep covered mid-thigh hem and pouch.')
 if(key==='022'||key==='023')addRef(get('023A').image,'Same open end of the bench. Preserve height and eyeline.')
 if(key==='023')addRef('revisions/r68/market.png','Preceding position behind the bench.')
 if(['051C','052'].includes(key))pack.push({path:'revisions/r68/'+(key==='051C'?'arcade':'approach')+'.png',role:'Adjacent pose. Match spacing, shoulder contact and lighting. Keep original S052 controls.'})
 if(v)for(const path of v.refs)if(!pack.some(r=>r.path===path))pack.push({path,role:'Same vocal take and identity.'})
 for(const ref of pack)assert(fs.existsSync(ref.path),ref.path)
 const display={sequence:group.title,decision:group.decision,observed:group.observed,check:group.check,study,guide:v?.take||null,frameIn:Math.round(s.start*24),frameOut:Math.round(s.end*24)-1}
 const exit=action.split(/(?<=\.)\s+/).at(-1)
 if(s.motion!=='none')s.motion=action
 s.description=action;s.purpose=group.direction;s.transition=out;s.movement=camera
 s.storyBeat=action;s.continuity=persistence;s.lyricCues=lines;s.lyricContext=song;s.revisionStatus=status
 s.contentRevision='r68';s.review=display;s.subshotNotes=group.check
 if(key==='061B')s.lens=get('061').lens
 if(key==='016')s.angle='Ground-level lateral detail'
 if(key==='092')s.angle='Same low angle as S091, easing out only after the first words'
 if(key==='022')s.angle='Through the gap at his workbench'
 if(key==='051C')s.angle='Diagonal rear follow to the right of the aisle'
 if(key==='052')s.angle='Oblique shoulder view into the original control insert'
 if(key==='053')s.angle='Original tight two-shot from the game'
 if(key==='054')s.angle='Same oblique CRT detail as the end of S052'
 for(const ref of pack){
  if(ref.path===get('051C').image)ref.role='Original aisle perspective. Follow the outfit sheet for the hem.'
  if(ref.path===get('052').image)ref.role='Original layout of the control deck, match and screen.'
 }
 p['1_story']={scene:group.title,shotPurpose:group.direction,narrativeAdvance:action}
 p['2_changes']={decision:group.decision,firstCut:group.observed,preserve:'Original shot ID, edit window and source image. R68 directions take precedence over the original pose.'}
 p['3_timing']={start:s.start,end:s.end,editDuration:s.duration,music:song,note:'Caption estimates. Check onsets against the master before animation.',sourceGuide:v?.take||'Story action'}
 p['4_continuity']={previous:prev?.id||'Start',next:next?.id||'End',geography:group.direction,costumeProps:persistence,identity:face,performanceArc:action}
 p['5_still']={representativeImage:s.image,composition:s.angle,perspective:s.lens,keyframeRule:rules[5],proposedStudy:study,artworkDimensions:p['5_still'].artworkDimensions}
 p['6_performance']={emotionalProgression:group.direction,bodyGazeBreathHands:action,entry:first,exit}
 p['7_motion']={camera,oneActionArc:action,endingState:exit}
 p['8_editing']={incomingState:first,outgoingCut:out,acceptance:group.check}
 p['9_generation']={status,referencePack:pack,firstFramePrompt:'Open '+s.id+' in the approved design. '+persistence+' '+action.split(/(?<=\.)\s+/)[0]+' '+camera,endFrameRecommended:group.decision!=='Retain',endFramePrompt:action+' Preserve the same face, costume and scale through the last frame. '+camera,videoPrompt:prompt,audio,specialHandling:rules[5]}
 p['10_review']={status,checks:[group.check],sourceShot:s.id,revision:'r68',savedPersonalNotes:s.notes,artworkApproval:'R67 art retained. R68 staging studies under review.'}
 s.editorBrief=[s.id+'    '+fmt(s.start)+' – '+fmt(s.end)+'    '+group.title,group.observed,action,camera,out,'CHECK    '+group.check,'AUDIO    '+audio,'PROMPT\n'+prompt,'REFERENCES\n'+pack.map(r=>r.path+'    '+r.role).join('\n')].join('\n\n')
 packs.push({id:s.id,start:s.start,end:s.end,action,camera,review:display,lyrics:lines,guide:v?.take||null,prompt,firstFrame:p['9_generation'].firstFramePrompt,exitPose:p['9_generation'].endFramePrompt,references:pack.map(r=>r.path)})
 for(const line of lines)assert(prompt.includes(line.text),s.id+' missing '+line.text)
}
for(const [i,scene] of d.scenePlans.entries()){
 const members=shots.filter(s=>Number(s.section.slice(0,2))===i+1),f=members[0],l=members.at(-1),gs=blocks.filter(g=>g.end>f.start&&g.start<l.end)
 Object.assign(scene,{first:f.id,last:l.id,story:gs.map(g=>g.title).join(' → '),music:cues(f.start,l.end).map(cueText).join('\n')||'Instrumental',changes:gs.map(g=>g.observed).join(' '),rhythm:fmt(f.start)+' – '+fmt(l.end),continuity:gs.map(g=>g.direction).join(' '),look:face,acting:members.map(s=>s.id+' '+s.description).join('\n'),camera:'See the current shot instructions.',editing:rules[0],production:status,review:gs.map(g=>g.check).join(' ')})
}
const review={version:'continuity-r68',status,source:base,notes:rules,sequences:blocks,guides:plans}
Object.assign(d,{version:review.version,review,lyrics,storyNotes:d.scenePlans.map(s=>s.continuity),editorialStatus:status,worldRules:world,endingEditorHandoff:'production-handoff.txt'})
save('shots.json',d);save('data.js','window.STORYBOARD='+JSON.stringify(d,null,2)+';\n')
save('revisions/r68/plan.json',{...review,shots:packs})
const outline=['NO WAY BACK    /    R68    /    DIRECTOR REVIEW',status,...rules,...blocks.map(g=>[fmt(g.start)+' – '+fmt(g.end)+'     '+g.title+'     '+g.decision,g.ids.join('   '),g.observed,g.direction,'Check   '+g.check].join('\n'))].join('\n\n')
save('CURRENT-DIRECTION.txt',outline)
save('scene-review.txt',outline+'\n\n'+d.scenePlans.map(s=>s.acting).join('\n\n'))
save('production-handoff.txt',outline+'\n\n'+shots.map(s=>s.editorBrief).join('\n\n────────────────────────\n\n'))
const csv=rows=>rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\n')+'\n'
save('shot-list.csv',csv([['id','start','end','duration','scene','image','action','camera','next','lyrics','decision','check','guide','prompt'],...shots.map(s=>[s.id,fmt(s.start),fmt(s.end),s.duration,s.section,s.image,s.description,s.movement,s.transition,s.lyricContext,s.review.decision,s.review.check,s.review.guide||'',s.production['9_generation'].videoPrompt])]))
console.log(shots.length,lyrics.length,plans.length,blocks.length)
studio.version=d.version
for(const [i,t] of studio.shots.entries()){
 const s=shots[i],p=s.production['9_generation']
 assert.equal(t.id,s.id)
 Object.assign(t,{description:s.description,body:s.description,angle:s.angle,lens:s.lens,movement:s.movement,emotion:s.purpose,costume:s.continuity,geography:s.purpose,cut:s.transition,generationStatus:status,firstFramePrompt:p.firstFramePrompt,videoPrompt:p.videoPrompt,references:p.referencePack.map(r=>({...r,path:'outputs/storyboard-ai-edit/'+r.path}))})
 save('../../site-assets/studio/recipes/'+t.id+'.txt',s.editorBrief+'\n\nOPENING\n'+p.firstFramePrompt+'\n\nEXIT\n'+p.endFramePrompt+'\n\nORIGINAL ART RECORD\n'+(t.artPrompt||'').trimEnd()+'\n')
}
save('../../site-assets/studio/data.js','window.NWB_STUDIO='+JSON.stringify(studio)+';\n')
process.chdir('../..')
const manifest=JSON.parse(fs.readFileSync('site-manifest.json'))
manifest.storyboardVersion=d.version
const paths=new Set([...manifest.files.map(x=>x.path),...['review.html','revisions/r68/Market-contact-sheet.jpg','revisions/r68/Arcade-contact-sheet.jpg','revisions/r68/plan.json','revisions/r68/market.png','revisions/r68/corner.png','revisions/r68/arcade.png','revisions/r68/approach.png','revisions/r68/studies.txt'].map(n=>'outputs/storyboard-ai-edit/'+n)])
manifest.files=[...paths].sort().map(path=>{
 const bytes=fs.readFileSync(path)
 return {path,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length}
})
save('site-manifest.json',manifest)
