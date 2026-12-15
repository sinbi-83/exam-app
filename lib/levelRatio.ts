import type { MaterialLevel } from '../config/learningLevels'
import type { CategoryCounts, MixedCandidate, MixedCategory } from './mixedTest'

export const proportions = {
  school: [7,3,0], academy: [3,5,2], advanced: [2,3,5]
} as const

// 총 문항 수를 보존한다. 남는 문항은 나머지가 큰 순으로, 동률이면 주력 난이도 우선.
export function targets(level: MaterialLevel, total: number) {
  if (!Number.isInteger(total) || total < 0 || total > 150) throw Error('문항 수를 확인하세요.')
  const weights = proportions[level]
  const result = weights.map(n => Math.floor(total * n / 10))
  const order = [0,1,2].sort((a,b) => total*weights[b]%10 - total*weights[a]%10 || weights[b]-weights[a])
  for (const i of order.slice(0,total-result.reduce((a,b)=>a+b,0))) result[i]++
  return result
}

// 유형과 난이도의 수를 동시에 맞춘다. 이미 선택한 문항도 다른 자리로 옮길 수 있어야 한다.
export function ratioPick<C extends MixedCandidate>(pool: C[], counts: CategoryCounts, level: MaterialLevel, random = Math.random) {
  const kinds: MixedCategory[] = ['mc','subjective','grammar']
  const goal = targets(level, kinds.reduce((n,k)=>n+counts[k],0))
  const bins = kinds.map(k => goal.map((_,i) => pool.filter(q=>q.category === k && q.difficulty === i+1)))
  // 시작 -> 유형 3개 -> 난이도 3개 -> 끝
  const cap = Array.from({length:8},()=>Array<number>(8).fill(0))
  kinds.forEach((k,i)=>{
    cap[0][1+i]=counts[k]
    cap[4+i][7]=goal[i]
    bins[i].forEach((bin,j)=>{cap[1+i][4+j]=bin.length})
  })
  for (;;) {
    const prev = Array(8).fill(-1)
    prev[0]=0
    const queue=[0]
    for (const u of queue) cap[u].forEach((n,v)=>{
      if(n>0 && prev[v]<0){prev[v]=u;queue.push(v)}
    })
    if(prev[7]===-1) break
    for(let v=7;v!==0;v=prev[v]) {cap[prev[v]][v]--;cap[v][prev[v]]++}
  }
  const items:C[]=[]
  bins.forEach((row,i)=>row.forEach((bin,j)=>{
    for(let x=bin.length-1;x>0;x--){
      const y=Math.floor(random()*(x+1))
      ;[bin[x],bin[y]]=[bin[y],bin[x]]
    }
    items.push(...bin.slice(0,cap[4+j][1+i]))
  }))
  const shortages = kinds.flatMap((category,i)=>cap[0][i+1] ? [{category,requested:counts[category],picked:counts[category]-cap[0][i+1]}] : [])
  return {items,shortages,offLevel:0, missing:goal.map((_,i)=>cap[i+4][7])}
}
