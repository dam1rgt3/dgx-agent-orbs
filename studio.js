"use strict";

(() => {
  const names = {idle:"Idle",searching:"Searching",drafting:"Drafting","awaiting-approval":"Awaiting approval",sending:"Sending",complete:"Complete",error:"Error"};
  const sequence=["searching","drafting","awaiting-approval","sending","complete"];
  const steps=["Find a sponsor","Draft an introduction","Get campaign approval","Deliver the campaign"];
  const $=s=>document.querySelector(s);
  const hero=$("#hero-orb"), run=$("#run");
  let timer=0, stage=-1, current="searching";
  const options=$("#state-options");
  for (const [value,label] of Object.entries(names)) {
    const button=document.createElement("button");
    button.className="state-option"; button.type="button"; button.dataset.state=value;
    button.innerHTML='<dgx-orb state="'+value+'" paused aria-hidden="true"></dgx-orb><span>'+label+'</span>';
    options.append(button);
  }
  function display(value) {
    current=value; hero.state=value;
    $("#state-title").textContent=names[value]; $("#state-code").textContent=value;
    for (const button of options.children) button.setAttribute("aria-pressed",String(button.dataset.state===value));
    $("#embed-code").textContent='<script src="./dgx-orb.js" defer></script>\n<dgx-orb state="'+value+'"></dgx-orb>';
    $("#copy-status").textContent="";
  }
  function renderWorkflow() {
    $("#steps").replaceChildren(...steps.map((text,i)=>{
      const li=document.createElement("li"), marker=document.createElement("i");
      marker.setAttribute("aria-hidden","true");
      if (i<stage) {li.className="done"; marker.textContent="✓";}
      if (i===stage) {li.className="current"; li.setAttribute("aria-current","step");}
      li.append(marker,document.createTextNode(text)); return li;
    }));
    const handoff=$("#handoff");
    handoff.hidden=stage<1;
    if (stage>=1) {
      $("#example-subject").textContent=stage===1?"Drafting for Northwind Flight Club":stage===4?"Campaign simulation complete":"A school visit with Northwind Flight Club";
      $("#example-body").textContent=stage===1?"Preparing a first-contact email for this fictional prospect.":stage===4?"You approved the introduction. The demo delivery has finished.":"Would your pilots be open to showing a local school group around the hangar?";
    }
    run.disabled=[0,1,3].includes(stage);
    const buttonLabels=["Finding a sponsor…","Writing the email…","Approve campaign","Simulating delivery…","Run again"];
    run.textContent=stage<0?"Run sponsor demo":buttonLabels[stage];
    const arrow=document.createElement("span"); arrow.setAttribute("aria-hidden","true"); arrow.textContent=stage===2?"✓":"→"; run.append(arrow);
    const feedback=["Searching the sample sponsor list.","A sample prospect matched. Preparing the introduction.","Waiting for your approval. The demo will stay here.","Approved. Simulating the handoff.","Finished. No email was sent."];
    $("#run-status").textContent=stage<0?"Simulated outreach. No email is sent.":feedback[stage];
  }
  function enter(index) {
    clearTimeout(timer); stage=index; display(sequence[index]); renderWorkflow();
    if (index===0 || index===1 || index===3) timer=setTimeout(()=>enter(index+1),index===0?1900:1500);
  }
  run.addEventListener("click",()=>{
    if (stage===2) enter(3);
    else if (stage<0 || stage===4) enter(0);
  });
  options.addEventListener("click",event=>{
    const choice=event.target.closest("[data-state]");
    if (!choice) return;
    clearTimeout(timer); stage=-1; display(choice.dataset.state); renderWorkflow();
  });
  $("#freeze").addEventListener("click",event=>{
    hero.paused=!hero.paused;
    event.currentTarget.setAttribute("aria-pressed",String(hero.paused));
    event.currentTarget.textContent=hero.paused?"Resume motion":"Pause motion";
  });
  $("#copy").addEventListener("click",async()=>{
    try {
      await navigator.clipboard.writeText($("#embed-code").textContent);
      $("#copy-status").textContent="Embed code copied.";
    } catch {
      const range=document.createRange(); range.selectNodeContents($("#embed-code"));
      const selection=window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      $("#copy-status").textContent="Code selected. Use your browser’s Copy command.";
    }
  });
  display(current); renderWorkflow();
})();
