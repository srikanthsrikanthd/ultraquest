import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#f59e0b";
const ABI = [
  { name:"createQuest", type:"function", stateMutability:"payable", inputs:[{name:"title",type:"string"},{name:"description",type:"string"},{name:"maxWinners",type:"uint256"},{name:"duration",type:"uint256"}], outputs:[{type:"uint256"}] },
  { name:"approve", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"},{name:"user",type:"address"}], outputs:[] },
  { name:"claim", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"getQuest", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{components:[{name:"creator",type:"address"},{name:"title",type:"string"},{name:"description",type:"string"},{name:"rewardEach",type:"uint256"},{name:"maxWinners",type:"uint256"},{name:"winners",type:"uint256"},{name:"endsAt",type:"uint256"},{name:"active",type:"bool"}],type:"tuple"}] },
  { name:"totalQuests", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
  { name:"approved", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"},{name:"user",type:"address"}], outputs:[{type:"bool"}] },
  { name:"completed", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"},{name:"user",type:"address"}], outputs:[{type:"bool"}] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14},
};
function QuestCard({id,address:addr}:{id:bigint;address?:string}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"getQuest",args:[id]});
  const {data:isApproved}=useReadContract({address:ADDR,abi:ABI,functionName:"approved",args:[id,addr??("0x0" as `0x${string}`)]});
  const {data:isDone}=useReadContract({address:ADDR,abi:ABI,functionName:"completed",args:[id,addr??("0x0" as `0x${string}`)]});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  if(!data)return null;
  const q=data as {creator:string;title:string;description:string;rewardEach:bigint;maxWinners:bigint;winners:bigint;endsAt:bigint;active:boolean};
  const ended=Date.now()/1000>=Number(q.endsAt);
  const isCreator=q.creator.toLowerCase()===addr?.toLowerCase();
  return(<div style={s.card}>
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
      <span style={{fontWeight:700}}>⚔️ {q.title}</span>
      <span style={{fontSize:11,padding:"2px 8px",borderRadius:12,background:q.active&&!ended?ACCENT+"22":"#1e2533",color:q.active&&!ended?ACCENT:"#64748b"}}>{q.active&&!ended?"Active":"Ended"}</span>
    </div>
    <div style={{fontSize:12,color:"#94a3b8",marginBottom:8}}>{q.description}</div>
    <div style={{display:"flex",gap:16,fontSize:13,marginBottom:10}}>
      <span>Reward: <span style={{color:ACCENT,fontWeight:700}}>{formatEther(q.rewardEach)} ETH</span></span>
      <span>Winners: {q.winners.toString()}/{q.maxWinners.toString()}</span>
    </div>
    {isApproved&&!isDone&&<button style={{...s.btn,fontSize:12,padding:"6px 14px",opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"claim",args:[id]})}>Claim Reward</button>}
    {isDone&&<span style={{fontSize:12,color:"#4ade80"}}>✅ Completed!</span>}
    {isCreator&&q.active&&!ended&&<div style={{marginTop:8,fontSize:12,color:"#64748b"}}>You created this quest — use approve() to approve winners</div>}
  </div>);
}
export default function App(){
  const {isConnected,address}=useAccount();
  const [tab,setTab]=useState<"quests"|"create">("quests");
  const [form,setForm]=useState({title:"",desc:"",reward:"0.1",winners:"5",days:"7"});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalQuests"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  const allIds=total?Array.from({length:Number(total)},(_,i)=>BigInt(i)):[];
  return(<div style={s.page}>
    <div style={s.header}><div><div style={s.title}>⚔️ UltraQuest</div><div style={{fontSize:13,color:"#64748b"}}>On-chain quests • {total?.toString()??0} quests</div></div><ConnectButton/></div>
    {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to complete quests</div>:(
    <><div style={s.tabs}>
      <button style={s.tab(tab==="quests")} onClick={()=>setTab("quests")}>Quests</button>
      <button style={s.tab(tab==="create")} onClick={()=>setTab("create")}>Create Quest</button>
    </div>
    {tab==="quests"&&<div>{allIds.length?[...allIds].reverse().map(id=><QuestCard key={id.toString()} id={id} address={address}/>):<div style={{color:"#64748b",padding:20}}>No quests yet</div>}</div>}
    {tab==="create"&&<div style={s.card}>
      <div style={{fontWeight:700,marginBottom:16}}>Create Quest</div>
      <label style={s.label}>Title</label><input style={s.input} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Quest name..."/>
      <label style={s.label}>Description</label><input style={s.input} value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})} placeholder="What participants need to do..."/>
      <label style={s.label}>Total Reward (ETH)</label><input type="number" style={s.input} value={form.reward} onChange={e=>setForm({...form,reward:e.target.value})} step="0.01"/>
      <label style={s.label}>Max Winners</label><input type="number" style={s.input} value={form.winners} onChange={e=>setForm({...form,winners:e.target.value})} min="1"/>
      <label style={s.label}>Duration (days)</label><input type="number" style={s.input} value={form.days} onChange={e=>setForm({...form,days:e.target.value})} min="1"/>
      <button style={{...s.btn,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"createQuest",args:[form.title,form.desc,BigInt(form.winners),BigInt(Number(form.days)*86400)],value:parseEther(form.reward||"0")})}>
        {isPending||isLoading?"Creating...":"Create Quest ⚔️"}
      </button>
    </div>}
    </>)}
  </div>);
}