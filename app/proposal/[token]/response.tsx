"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
export default function ClientResponse({token}:{token:string}){const [message,setMessage]=useState("");const router=useRouter();async function respond(action:"accept"|"decline"){const r=await fetch("/api/proposal/"+token,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});const d=await r.json();setMessage(r.ok?(action==="accept"?"Proposal accepted.":"Response recorded."):(d.error||"Unable to record response."));if(r.ok&&action==="accept")router.refresh();}return <div className="proposal-actions"><button className="button button-dark" onClick={()=>respond("accept")}>Accept proposal</button><button className="button button-outline" onClick={()=>respond("decline")}>Decline</button><p role="status">{message}</p></div>}

